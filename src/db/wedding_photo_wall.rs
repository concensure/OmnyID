//! Atomic, rebuildable operational quota state for AFP-backed Photo Walls.

use std::fmt;

use sqlx::{Postgres, Row, Transaction};

use super::{Db, tenant_attachments_table, tenant_messages_table};

pub const PREVIEW_WALL_BYTES: i64 = 1_000_000;
pub const UPGRADED_WALL_BYTES: i64 = 1_000_000_000;
pub const MAX_WALL_PHOTOS: i64 = 100;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PhotoWallReservationRequest {
    pub reservation_id: String,
    pub owner_user_id: String,
    pub wall_id: String,
    pub operation_id: String,
    pub requested_bytes: i64,
    pub requested_slots: i64,
    pub wall_allowance_bytes: i64,
    pub account_quota_bytes: i64,
    pub ttl_seconds: i64,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PhotoWallReservation {
    pub reservation_id: String,
    pub reserved_bytes: i64,
    pub reserved_slots: i64,
    pub wall_remaining_bytes: i64,
    pub account_remaining_bytes: i64,
    pub remaining_slots: i64,
    pub replayed: bool,
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct PhotoWallUsage {
    pub photo_count: i64,
    pub charged_bytes: i64,
    pub active_reserved_bytes: i64,
    pub active_reserved_slots: i64,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct PhotoWallCapacity {
    wall_remaining_bytes: i64,
    account_remaining_bytes: i64,
    remaining_slots: i64,
}

#[derive(Debug)]
pub enum PhotoWallReservationError {
    Sql(sqlx::Error),
    InvalidRequest,
    Capacity,
    Conflict,
}
impl fmt::Display for PhotoWallReservationError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Sql(error) => write!(f, "{error}"),
            Self::InvalidRequest => f.write_str("invalid Photo Wall reservation"),
            Self::Capacity => f.write_str("Photo Wall capacity is unavailable"),
            Self::Conflict => {
                f.write_str("Photo Wall reservation conflicts with a prior operation")
            }
        }
    }
}
impl std::error::Error for PhotoWallReservationError {}
impl From<sqlx::Error> for PhotoWallReservationError {
    fn from(value: sqlx::Error) -> Self {
        Self::Sql(value)
    }
}

fn valid_id(value: &str, minimum: usize) -> bool {
    let value = value.trim();
    value.len() >= minimum && value.len() <= 200
}
fn valid_request(request: &PhotoWallReservationRequest) -> bool {
    valid_id(&request.reservation_id, 1)
        && valid_id(&request.owner_user_id, 1)
        && valid_id(&request.wall_id, 1)
        && valid_id(&request.operation_id, 16)
        && request.requested_bytes > 0
        && request.requested_slots >= 0
        && request.requested_slots <= MAX_WALL_PHOTOS
        && matches!(
            request.wall_allowance_bytes,
            PREVIEW_WALL_BYTES | UPGRADED_WALL_BYTES
        )
        && request.account_quota_bytes >= request.wall_allowance_bytes
        && (30..=3_600).contains(&request.ttl_seconds)
}

/// Produces non-negative capacity figures even if an operational row is stale
/// or otherwise exceeds its current allowance. Admission callers must use this
/// snapshot rather than subtracting unchecked counters inline.
fn available_capacity(
    usage: &PhotoWallUsage,
    wall_allowance_bytes: i64,
    account_remaining_bytes: i64,
) -> PhotoWallCapacity {
    PhotoWallCapacity {
        wall_remaining_bytes: wall_allowance_bytes
            .saturating_sub(usage.charged_bytes)
            .saturating_sub(usage.active_reserved_bytes),
        account_remaining_bytes: account_remaining_bytes.max(0),
        remaining_slots: MAX_WALL_PHOTOS
            .saturating_sub(usage.photo_count)
            .saturating_sub(usage.active_reserved_slots),
    }
}

fn capacity_allows(
    capacity: PhotoWallCapacity,
    requested_bytes: i64,
    requested_slots: i64,
) -> bool {
    requested_bytes > 0
        && requested_slots >= 0
        && requested_bytes <= capacity.wall_remaining_bytes
        && requested_bytes <= capacity.account_remaining_bytes
        && requested_slots <= capacity.remaining_slots
}

async fn usage_locked(
    tx: &mut Transaction<'_, Postgres>,
    owner: &str,
    wall: &str,
) -> Result<PhotoWallUsage, sqlx::Error> {
    let row = sqlx::query("SELECT photo_count,charged_bytes FROM wedding_photo_wall_usage WHERE owner_user_id=$1 AND wall_id=$2 FOR UPDATE")
        .bind(owner).bind(wall).fetch_one(&mut **tx).await?;
    let reservations = sqlx::query("SELECT COALESCE(SUM(reserved_bytes),0)::BIGINT AS bytes,COALESCE(SUM(reserved_slots),0)::BIGINT AS slots FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND wall_id=$2 AND state='active' AND expires_at>NOW()")
        .bind(owner).bind(wall).fetch_one(&mut **tx).await?;
    Ok(PhotoWallUsage {
        photo_count: row.get("photo_count"),
        charged_bytes: row.get("charged_bytes"),
        active_reserved_bytes: reservations.get("bytes"),
        active_reserved_slots: reservations.get("slots"),
    })
}

async fn account_remaining(
    tx: &mut Transaction<'_, Postgres>,
    owner: &str,
    quota: i64,
) -> Result<i64, sqlx::Error> {
    let table = tenant_attachments_table(owner);
    let messages = tenant_messages_table(owner);
    let attachments: i64 = sqlx::query_scalar(&format!(
        "SELECT COALESCE(SUM(a.size_bytes),0)::BIGINT FROM {table} a JOIN {messages} m ON m.id=a.message_id WHERE COALESCE(m.metadata->>'upload_purpose','') NOT IN ('wedding_photo_wall_preview','wedding_photo_wall_zoom')"
    ))
    .fetch_one(&mut **tx)
    .await?;
    let committed: i64 = sqlx::query_scalar("SELECT COALESCE(SUM(charged_bytes),0)::BIGINT FROM wedding_photo_wall_usage WHERE owner_user_id=$1").bind(owner).fetch_one(&mut **tx).await?;
    let reserved: i64 = sqlx::query_scalar("SELECT COALESCE(SUM(reserved_bytes),0)::BIGINT FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND state='active' AND expires_at>NOW()").bind(owner).fetch_one(&mut **tx).await?;
    Ok((quota - attachments.max(0) - committed.max(0) - reserved.max(0)).max(0))
}

impl Db {
    /// Returns the durable lifecycle state for a known reservation. Callers use
    /// this to complete the narrow crash window after AFP persistence but
    /// before quota finalisation.
    pub async fn wedding_photo_wall_reservation_state(
        &self,
        owner: &str,
        reservation_id: &str,
    ) -> Result<Option<String>, PhotoWallReservationError> {
        if !valid_id(owner, 1) || !valid_id(reservation_id, 1) {
            return Err(PhotoWallReservationError::InvalidRequest);
        }
        Ok(sqlx::query_scalar(
            "SELECT state FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND reservation_id=$2",
        )
        .bind(owner)
        .bind(reservation_id)
        .fetch_optional(&self.pool)
        .await?)
    }

    pub async fn wedding_photo_wall_usage(
        &self,
        owner: &str,
        wall: &str,
    ) -> Result<PhotoWallUsage, PhotoWallReservationError> {
        if !valid_id(owner, 1) || !valid_id(wall, 1) {
            return Err(PhotoWallReservationError::InvalidRequest);
        }
        let row = sqlx::query("SELECT photo_count,charged_bytes FROM wedding_photo_wall_usage WHERE owner_user_id=$1 AND wall_id=$2").bind(owner).bind(wall).fetch_optional(&self.pool).await?;
        let reservations = sqlx::query("SELECT COALESCE(SUM(reserved_bytes),0)::BIGINT AS bytes,COALESCE(SUM(reserved_slots),0)::BIGINT AS slots FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND wall_id=$2 AND state='active' AND expires_at>NOW()").bind(owner).bind(wall).fetch_one(&self.pool).await?;
        Ok(PhotoWallUsage {
            photo_count: row.as_ref().map(|r| r.get("photo_count")).unwrap_or(0),
            charged_bytes: row.as_ref().map(|r| r.get("charged_bytes")).unwrap_or(0),
            active_reserved_bytes: reservations.get("bytes"),
            active_reserved_slots: reservations.get("slots"),
        })
    }

    /// Locks the account, not only a wall, so partner imports cannot oversubscribe
    /// the shared account allowance through different devices or walls.
    pub async fn reserve_wedding_photo_wall_capacity(
        &self,
        request: &PhotoWallReservationRequest,
    ) -> Result<PhotoWallReservation, PhotoWallReservationError> {
        if !valid_request(request) {
            return Err(PhotoWallReservationError::InvalidRequest);
        }
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
            .bind(&request.owner_user_id)
            .execute(&mut *tx)
            .await?;
        if let Some(row) = sqlx::query("SELECT reservation_id,wall_id,reserved_bytes,reserved_slots,state FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND operation_id=$2 FOR UPDATE").bind(&request.owner_user_id).bind(&request.operation_id).fetch_optional(&mut *tx).await? {
            if row.get::<String, _>("reservation_id") != request.reservation_id || row.get::<String, _>("wall_id") != request.wall_id || row.get::<String, _>("state") != "active" { return Err(PhotoWallReservationError::Conflict); }
            let usage = usage_locked(&mut tx, &request.owner_user_id, &request.wall_id).await?;
            let account = account_remaining(&mut tx, &request.owner_user_id, request.account_quota_bytes).await?;
            tx.commit().await?;
            let capacity = available_capacity(&usage, request.wall_allowance_bytes, account);
            return Ok(PhotoWallReservation { reservation_id: request.reservation_id.clone(), reserved_bytes: row.get("reserved_bytes"), reserved_slots: row.get("reserved_slots"), wall_remaining_bytes: capacity.wall_remaining_bytes, account_remaining_bytes: capacity.account_remaining_bytes, remaining_slots: capacity.remaining_slots, replayed: true });
        }
        sqlx::query("INSERT INTO wedding_photo_wall_usage (owner_user_id,wall_id) VALUES ($1,$2) ON CONFLICT DO NOTHING").bind(&request.owner_user_id).bind(&request.wall_id).execute(&mut *tx).await?;
        let usage = usage_locked(&mut tx, &request.owner_user_id, &request.wall_id).await?;
        let account =
            account_remaining(&mut tx, &request.owner_user_id, request.account_quota_bytes).await?;
        let capacity = available_capacity(&usage, request.wall_allowance_bytes, account);
        if !capacity_allows(capacity, request.requested_bytes, request.requested_slots) {
            return Err(PhotoWallReservationError::Capacity);
        }
        sqlx::query("INSERT INTO wedding_photo_wall_reservations (reservation_id,owner_user_id,wall_id,operation_id,reserved_bytes,reserved_slots,expires_at) VALUES ($1,$2,$3,$4,$5,$6,NOW()+($7 * INTERVAL '1 second'))").bind(&request.reservation_id).bind(&request.owner_user_id).bind(&request.wall_id).bind(&request.operation_id).bind(request.requested_bytes).bind(request.requested_slots).bind(request.ttl_seconds).execute(&mut *tx).await?;
        tx.commit().await?;
        Ok(PhotoWallReservation {
            reservation_id: request.reservation_id.clone(),
            reserved_bytes: request.requested_bytes,
            reserved_slots: request.requested_slots,
            wall_remaining_bytes: capacity.wall_remaining_bytes - request.requested_bytes,
            account_remaining_bytes: capacity.account_remaining_bytes - request.requested_bytes,
            remaining_slots: capacity.remaining_slots - request.requested_slots,
            replayed: false,
        })
    }

    /// Finalisation uses verified bytes and releases unused reservation headroom.
    pub async fn commit_wedding_photo_wall_reservation(
        &self,
        owner: &str,
        reservation_id: &str,
        bytes: i64,
        slots: i64,
    ) -> Result<(), PhotoWallReservationError> {
        if !valid_id(owner, 1) || !valid_id(reservation_id, 1) || bytes <= 0 || slots < 0 {
            return Err(PhotoWallReservationError::InvalidRequest);
        }
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
            .bind(owner)
            .execute(&mut *tx)
            .await?;
        let row = sqlx::query("SELECT wall_id,reserved_bytes,reserved_slots,state,expires_at<=NOW() AS expired FROM wedding_photo_wall_reservations WHERE reservation_id=$1 AND owner_user_id=$2 FOR UPDATE").bind(reservation_id).bind(owner).fetch_optional(&mut *tx).await?.ok_or(PhotoWallReservationError::Conflict)?;
        if row.get::<String, _>("state") == "committed" {
            tx.commit().await?;
            return Ok(());
        }
        if row.get::<String, _>("state") != "active"
            || row.get::<bool, _>("expired")
            || bytes > row.get::<i64, _>("reserved_bytes")
            || slots > row.get::<i64, _>("reserved_slots")
        {
            return Err(PhotoWallReservationError::Conflict);
        }
        let wall: String = row.get("wall_id");
        sqlx::query("UPDATE wedding_photo_wall_usage SET photo_count=photo_count+$3,charged_bytes=charged_bytes+$4,revision=revision+1,updated_at=NOW() WHERE owner_user_id=$1 AND wall_id=$2").bind(owner).bind(&wall).bind(slots).bind(bytes).execute(&mut *tx).await?;
        sqlx::query("UPDATE wedding_photo_wall_reservations SET state='committed',committed_bytes=$3,committed_slots=$4,finalised_at=NOW() WHERE reservation_id=$1 AND owner_user_id=$2").bind(reservation_id).bind(owner).bind(bytes).bind(slots).execute(&mut *tx).await?;
        tx.commit().await?;
        Ok(())
    }

    /// Applies one completed preview deletion after its object bytes and
    /// attachment record have both gone away. The idempotency journal makes an
    /// AFP-before-cleanup interruption safe to retry without double-releasing
    /// quota.
    pub async fn settle_wedding_photo_wall_preview_removal(
        &self,
        owner: &str,
        wall: &str,
        operation_id: &str,
        removed_bytes: i64,
    ) -> Result<(), PhotoWallReservationError> {
        if !valid_id(owner, 1)
            || !valid_id(wall, 1)
            || !valid_id(operation_id, 1)
            || removed_bytes <= 0
        {
            return Err(PhotoWallReservationError::InvalidRequest);
        }
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
            .bind(owner)
            .execute(&mut *tx)
            .await?;
        if sqlx::query_scalar::<_, i64>("SELECT 1 FROM wedding_photo_wall_removal_settlements WHERE owner_user_id=$1 AND operation_id=$2")
            .bind(owner).bind(operation_id).fetch_optional(&mut *tx).await?.is_some()
        {
            tx.commit().await?;
            return Ok(());
        }
        let usage = usage_locked(&mut tx, owner, wall).await?;
        if usage.photo_count < 1 || usage.charged_bytes < removed_bytes {
            return Err(PhotoWallReservationError::Conflict);
        }
        sqlx::query("UPDATE wedding_photo_wall_usage SET photo_count=photo_count-1,charged_bytes=charged_bytes-$3,revision=revision+1,updated_at=NOW() WHERE owner_user_id=$1 AND wall_id=$2")
            .bind(owner).bind(wall).bind(removed_bytes).execute(&mut *tx).await?;
        sqlx::query("INSERT INTO wedding_photo_wall_removal_settlements (owner_user_id,wall_id,operation_id,removed_bytes,removed_slots) VALUES ($1,$2,$3,$4,1)")
            .bind(owner).bind(wall).bind(operation_id).bind(removed_bytes).execute(&mut *tx).await?;
        tx.commit().await?;
        Ok(())
    }

    /// Releases only the byte reduction from a replacement once its retired
    /// preview object and attachment record have been removed. Slots are stable
    /// across a replacement, and the journal makes AFP-before-cleanup retries
    /// safe without releasing the same reduction twice.
    pub async fn settle_wedding_photo_wall_preview_replacement_reduction(
        &self,
        owner: &str,
        wall: &str,
        operation_id: &str,
        released_bytes: i64,
    ) -> Result<(), PhotoWallReservationError> {
        if !valid_id(owner, 1)
            || !valid_id(wall, 1)
            || !valid_id(operation_id, 1)
            || released_bytes <= 0
        {
            return Err(PhotoWallReservationError::InvalidRequest);
        }
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext($1))")
            .bind(owner)
            .execute(&mut *tx)
            .await?;
        if sqlx::query_scalar::<_, i64>("SELECT 1 FROM wedding_photo_wall_replacement_settlements WHERE owner_user_id=$1 AND operation_id=$2")
            .bind(owner).bind(operation_id).fetch_optional(&mut *tx).await?.is_some()
        {
            tx.commit().await?;
            return Ok(());
        }
        let usage = usage_locked(&mut tx, owner, wall).await?;
        if usage.charged_bytes < released_bytes {
            return Err(PhotoWallReservationError::Conflict);
        }
        sqlx::query("UPDATE wedding_photo_wall_usage SET charged_bytes=charged_bytes-$3,revision=revision+1,updated_at=NOW() WHERE owner_user_id=$1 AND wall_id=$2")
            .bind(owner).bind(wall).bind(released_bytes).execute(&mut *tx).await?;
        sqlx::query("INSERT INTO wedding_photo_wall_replacement_settlements (owner_user_id,wall_id,operation_id,released_bytes) VALUES ($1,$2,$3,$4)")
            .bind(owner).bind(wall).bind(operation_id).bind(released_bytes).execute(&mut *tx).await?;
        tx.commit().await?;
        Ok(())
    }

    pub async fn release_expired_wedding_photo_wall_reservations(
        &self,
    ) -> Result<u64, sqlx::Error> {
        Ok(sqlx::query("UPDATE wedding_photo_wall_reservations SET state='expired',finalised_at=NOW() WHERE state='active' AND expires_at<=NOW()").execute(&self.pool).await?.rows_affected())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn reservations_require_real_entitlement_and_bounded_operation() {
        let request = PhotoWallReservationRequest {
            reservation_id: "reservation".into(),
            owner_user_id: "owner".into(),
            wall_id: "wall".into(),
            operation_id: "1234567890123456".into(),
            requested_bytes: 1,
            requested_slots: 1,
            wall_allowance_bytes: PREVIEW_WALL_BYTES,
            account_quota_bytes: PREVIEW_WALL_BYTES,
            ttl_seconds: 300,
        };
        assert!(valid_request(&request));
        assert!(valid_request(&PhotoWallReservationRequest {
            requested_slots: 0,
            ..request.clone()
        }));
        assert!(!valid_request(&PhotoWallReservationRequest {
            account_quota_bytes: 999_999,
            ..request
        }));
    }

    #[test]
    fn capacity_math_is_exact_at_boundaries_and_fail_closed_for_stale_counters() {
        let empty = PhotoWallUsage::default();
        let exact = available_capacity(&empty, PREVIEW_WALL_BYTES, PREVIEW_WALL_BYTES);
        assert_eq!(
            exact,
            PhotoWallCapacity {
                wall_remaining_bytes: PREVIEW_WALL_BYTES,
                account_remaining_bytes: PREVIEW_WALL_BYTES,
                remaining_slots: MAX_WALL_PHOTOS,
            }
        );
        assert!(capacity_allows(exact, PREVIEW_WALL_BYTES, MAX_WALL_PHOTOS));
        assert!(!capacity_allows(
            exact,
            PREVIEW_WALL_BYTES + 1,
            MAX_WALL_PHOTOS
        ));
        assert!(!capacity_allows(
            exact,
            PREVIEW_WALL_BYTES,
            MAX_WALL_PHOTOS + 1
        ));

        let reserved = available_capacity(
            &PhotoWallUsage {
                photo_count: 99,
                charged_bytes: 900_000,
                active_reserved_bytes: 99_999,
                active_reserved_slots: 1,
            },
            PREVIEW_WALL_BYTES,
            50,
        );
        assert_eq!(reserved.wall_remaining_bytes, 1);
        assert_eq!(reserved.remaining_slots, 0);
        assert!(capacity_allows(reserved, 1, 0));
        assert!(!capacity_allows(reserved, 51, 0));

        let stale = available_capacity(
            &PhotoWallUsage {
                photo_count: MAX_WALL_PHOTOS + 1,
                charged_bytes: i64::MAX,
                active_reserved_bytes: 1,
                active_reserved_slots: 1,
            },
            PREVIEW_WALL_BYTES,
            -1,
        );
        assert_eq!(
            stale,
            PhotoWallCapacity {
                wall_remaining_bytes: 0,
                account_remaining_bytes: 0,
                remaining_slots: 0,
            }
        );
        assert!(!capacity_allows(stale, 1, 0));
    }
}
