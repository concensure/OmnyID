//! Atomic, rebuildable operational quota state for AFP-backed Photo Walls.

use std::fmt;

use crate::afp::Message as ProtoMessage;
use serde_json::Value;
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

/// The small stream rows protect ordering/idempotency only. The AFP message is
/// still the canonical Photo Wall event and payload.
#[derive(Debug)]
pub enum PhotoWallEventAppendError {
    Sql(sqlx::Error),
    InvalidRequest,
    Conflict,
}
impl fmt::Display for PhotoWallEventAppendError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Sql(error) => write!(f, "{error}"),
            Self::InvalidRequest => f.write_str("invalid Photo Wall event append"),
            Self::Conflict => f.write_str("Photo Wall event conflicts with the current stream"),
        }
    }
}
impl std::error::Error for PhotoWallEventAppendError {}
impl From<sqlx::Error> for PhotoWallEventAppendError {
    fn from(value: sqlx::Error) -> Self {
        Self::Sql(value)
    }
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
    // Operational counters use INTEGER where their domain is at most 100,
    // while capacity maths uses i64. Cast every direct counter read at the
    // database boundary so Row::get never panics in a request task on INT4.
    let row = sqlx::query("SELECT photo_count::BIGINT AS photo_count,charged_bytes FROM wedding_photo_wall_usage WHERE owner_user_id=$1 AND wall_id=$2 FOR UPDATE")
        .bind(owner).bind(wall).fetch_one(&mut **tx).await?;
    let reservations = sqlx::query("SELECT COALESCE(SUM(reserved_bytes),0)::BIGINT AS bytes,COALESCE(SUM(reserved_slots),0)::BIGINT AS slots FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND wall_id=$2 AND state='active'")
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
    let reserved: i64 = sqlx::query_scalar("SELECT COALESCE(SUM(reserved_bytes),0)::BIGINT FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND state='active'").bind(owner).fetch_one(&mut **tx).await?;
    Ok((quota - attachments.max(0) - committed.max(0) - reserved.max(0)).max(0))
}

impl Db {
    /// Reads the complete AFP event stream for exactly one Wedding scope. This
    /// intentionally has no arbitrary page limit: the replay needs its WallCreated
    /// event as well as later edits, and the caller already resolves authority.
    pub async fn list_wedding_photo_wall_events(
        &self,
        owner: &str,
        wedding_plan_id: &str,
        response_workspace_id: &str,
    ) -> Result<Vec<ProtoMessage>, sqlx::Error> {
        if !valid_id(owner, 1)
            || !valid_id(wedding_plan_id, 1)
            || !valid_id(response_workspace_id, 1)
        {
            return Ok(vec![]);
        }
        let messages = tenant_messages_table(owner);
        let rows = sqlx::query(&format!(
            r#"
            SELECT
                id, thread_id, parent_id, from_agent, to_agents,
                timestamp::text AS timestamp, type, kind, supertags, content,
                signature, encryption, views, "references", attachments,
                store_in_relational, subtype, metadata
            FROM {messages}
            WHERE kind = 'wedding_photo_wall_event'
              AND supertags @> ARRAY['wedding_photo_wall']::text[]
              AND metadata->>'weddingPlanId' = $1
              AND metadata->>'responseWorkspaceId' = $2
            ORDER BY timestamp ASC, id ASC
            "#,
        ))
        .bind(wedding_plan_id)
        .bind(response_workspace_id)
        .fetch_all(&self.pool)
        .await?;
        rows.into_iter()
            .map(super::proto_message_from_row)
            .collect()
    }

    /// Appends an AFP event and advances its operational stream guard in one
    /// transaction. The guard carries only sequence/revision/idempotency facts;
    /// it neither duplicates the AFP payload nor becomes another wall authority.
    pub async fn append_wedding_photo_wall_event(
        &self,
        owner: &str,
        wedding_plan_id: &str,
        response_workspace_id: &str,
        expected_revision: u64,
        sequence: u64,
        idempotency_key: &str,
        message: &ProtoMessage,
        content_json: Value,
    ) -> Result<bool, PhotoWallEventAppendError> {
        if !valid_id(owner, 1)
            || !valid_id(wedding_plan_id, 1)
            || !valid_id(response_workspace_id, 1)
            || !valid_id(idempotency_key, 1)
            || !valid_id(&message.id, 1)
            || sequence == 0
        {
            return Err(PhotoWallEventAppendError::InvalidRequest);
        }
        let expected_revision = i64::try_from(expected_revision)
            .map_err(|_| PhotoWallEventAppendError::InvalidRequest)?;
        let sequence =
            i64::try_from(sequence).map_err(|_| PhotoWallEventAppendError::InvalidRequest)?;
        let mut tx = self.pool.begin().await?;
        sqlx::query(
            "INSERT INTO wedding_photo_wall_event_streams (owner_user_id,wedding_plan_id,response_workspace_id,current_revision,next_sequence) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
        )
        .bind(owner)
        .bind(wedding_plan_id)
        .bind(response_workspace_id)
        .bind(expected_revision)
        .bind(sequence)
        .execute(&mut *tx)
        .await?;
        let stream = sqlx::query(
            "SELECT current_revision,next_sequence FROM wedding_photo_wall_event_streams WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 FOR UPDATE",
        )
        .bind(owner)
        .bind(wedding_plan_id)
        .bind(response_workspace_id)
        .fetch_one(&mut *tx)
        .await?;
        let replayed = sqlx::query_scalar::<_, i64>(
            "SELECT 1 FROM wedding_photo_wall_event_receipts WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3 AND idempotency_key=$4",
        )
        .bind(owner)
        .bind(wedding_plan_id)
        .bind(response_workspace_id)
        .bind(idempotency_key)
        .fetch_optional(&mut *tx)
        .await?
        .is_some();
        if replayed {
            tx.commit().await?;
            return Ok(false);
        }
        if stream.get::<i64, _>("current_revision") != expected_revision
            || stream.get::<i64, _>("next_sequence") != sequence
        {
            return Err(PhotoWallEventAppendError::Conflict);
        }

        let views_json = super::parse_json_array_string(&message.views);
        let references_json = super::parse_json_array_string(&message.references);
        let attachments_json = super::parse_json_array_string(&message.attachments);
        if !attachments_json.as_array().is_some_and(Vec::is_empty) {
            return Err(PhotoWallEventAppendError::InvalidRequest);
        }
        let encryption_json = super::parse_json_object_string(&message.encryption);
        let metadata_json = super::parse_json_optional_object_string(&message.metadata);
        let reference_facets = super::reference_facets_for_storage(
            message,
            &content_json,
            metadata_json.as_ref(),
            &references_json,
        );
        let storage_mode = super::effective_storage_mode(message, &content_json, &encryption_json);
        let persisted_content =
            super::persisted_content_for_mode(&storage_mode, &content_json, &encryption_json);
        let persisted_views =
            super::persisted_views_for_mode(&storage_mode, &views_json, &encryption_json);
        let (summary, embedding) =
            super::summary_and_embedding_for_mode(&storage_mode, &content_json);
        let messages = tenant_messages_table(owner);
        let inserted = sqlx::query(&format!(
            r#"
            INSERT INTO {messages} (
                id, thread_id, parent_id, from_agent, to_agents, timestamp, type, kind, content,
                views, summary, embedding, signature, encryption, "references", attachments,
                store_in_relational, subtype, metadata, supertags, reference_targets,
                reference_types, link_types, metadata_keys, metadata_values, metadata_terms
            ) VALUES (
                $1, $2, $3, $4, $5, $6::timestamptz, $7, $8, $9,
                $10, $11, $12, $13, $14, $15, $16,
                $17, $18, $19, $20, $21, $22, $23, $24, $25, $26
            ) ON CONFLICT (id) DO NOTHING
            "#,
        ))
        .bind(&message.id)
        .bind(&message.thread_id)
        .bind(super::nullable_string(&message.parent_id))
        .bind(&message.from)
        .bind(serde_json::json!(message.to))
        .bind(&message.timestamp)
        .bind(&message.r#type)
        .bind(message.kind.as_deref())
        .bind(persisted_content)
        .bind(persisted_views)
        .bind(summary)
        .bind(embedding.as_deref())
        .bind(&message.signature)
        .bind(encryption_json)
        .bind(references_json)
        .bind(attachments_json)
        .bind(message.store_in_relational)
        .bind(super::nullable_string(&message.subtype))
        .bind(metadata_json)
        .bind(&message.supertags)
        .bind(&reference_facets.reference_targets)
        .bind(&reference_facets.reference_types)
        .bind(&reference_facets.link_types)
        .bind(&reference_facets.metadata_keys)
        .bind(&reference_facets.metadata_values)
        .bind(&reference_facets.metadata_terms)
        .execute(&mut *tx)
        .await?
        .rows_affected()
            == 1;
        if !inserted {
            return Err(PhotoWallEventAppendError::Conflict);
        }
        sqlx::query(
            "INSERT INTO wedding_photo_wall_event_receipts (owner_user_id,wedding_plan_id,response_workspace_id,sequence,idempotency_key,afp_message_id) VALUES ($1,$2,$3,$4,$5,$6)",
        )
        .bind(owner)
        .bind(wedding_plan_id)
        .bind(response_workspace_id)
        .bind(sequence)
        .bind(idempotency_key)
        .bind(&message.id)
        .execute(&mut *tx)
        .await?;
        sqlx::query(
            "UPDATE wedding_photo_wall_event_streams SET current_revision=current_revision+1,next_sequence=next_sequence+1,updated_at=NOW() WHERE owner_user_id=$1 AND wedding_plan_id=$2 AND response_workspace_id=$3",
        )
        .bind(owner)
        .bind(wedding_plan_id)
        .bind(response_workspace_id)
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(true)
    }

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
        let row = sqlx::query("SELECT photo_count::BIGINT AS photo_count,charged_bytes FROM wedding_photo_wall_usage WHERE owner_user_id=$1 AND wall_id=$2").bind(owner).bind(wall).fetch_optional(&self.pool).await?;
        let reservations = sqlx::query("SELECT COALESCE(SUM(reserved_bytes),0)::BIGINT AS bytes,COALESCE(SUM(reserved_slots),0)::BIGINT AS slots FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND wall_id=$2 AND state='active'").bind(owner).bind(wall).fetch_one(&self.pool).await?;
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
        if let Some(row) = sqlx::query("SELECT reservation_id,wall_id,reserved_bytes,reserved_slots::BIGINT AS reserved_slots,state FROM wedding_photo_wall_reservations WHERE owner_user_id=$1 AND operation_id=$2 FOR UPDATE").bind(&request.owner_user_id).bind(&request.operation_id).fetch_optional(&mut *tx).await? {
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
        let row = sqlx::query("SELECT wall_id,reserved_bytes,reserved_slots::BIGINT AS reserved_slots,state FROM wedding_photo_wall_reservations WHERE reservation_id=$1 AND owner_user_id=$2 FOR UPDATE").bind(reservation_id).bind(owner).fetch_optional(&mut *tx).await?.ok_or(PhotoWallReservationError::Conflict)?;
        if row.get::<String, _>("state") == "committed" {
            tx.commit().await?;
            return Ok(());
        }
        if row.get::<String, _>("state") != "active"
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
    use crate::{db::UserRecord, message::AFPMessage};
    use chrono::Utc;
    use serde_json::json;
    use ulid::Ulid;

    fn test_database_url() -> Option<String> {
        std::env::var("TEST_DATABASE_URL")
            .ok()
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty())
            .inspect(|value| {
                assert!(
                    value.contains("@127.0.0.1:") && value.ends_with("/omnyid_test"),
                    "Photo Wall database tests require disposable local omnyid_test"
                );
            })
    }

    async fn test_owner(db: &Db) -> String {
        let owner = Ulid::new().to_string();
        db.create_user(&UserRecord {
            id: owner.clone(),
            email: format!("photo-wall-{owner}@omnyid.test"),
            password_hash: Some("test".into()),
            auth_provider: "password".into(),
            google_sub: None,
            display_name: "Photo Wall test".into(),
            created_at: Utc::now().to_rfc3339(),
        })
        .await
        .expect("create test owner");
        owner
    }

    fn event_message(
        owner: &str,
        plan: &str,
        workspace: &str,
        sequence: u64,
        idempotency_key: &str,
    ) -> (ProtoMessage, Value) {
        let content = json!({
            "sequence": sequence,
            "command": {"idempotency_key": idempotency_key},
            "scope": {
                "owner_user_id": owner,
                "wedding_plan_id": plan,
                "response_workspace_id": workspace
            }
        });
        let message = AFPMessage {
            protocol: "afp-v1".into(),
            id: Ulid::new().to_string(),
            thread_id: Ulid::new().to_string(),
            parent_id: None,
            from: "wedding_photo_wall".into(),
            to: vec![owner.into()],
            timestamp: Utc::now().to_rfc3339(),
            r#type: "wedding_photo_wall".into(),
            kind: Some("wedding_photo_wall_event".into()),
            supertags: vec!["wedding_photo_wall".into()],
            subtype: Some("wedding_photo_wall:v1".into()),
            content: content.clone(),
            metadata: Some(json!({
                "store": true,
                "owner_user_id": owner,
                "weddingPlanId": plan,
                "responseWorkspaceId": workspace
            })),
            signature: String::new(),
            encryption: Some(json!({})),
            views: vec![],
            references: vec![],
            typed_refs: vec![],
            attachments: vec![],
            store_in_relational: true,
            prev_hash: None,
        };
        (crate::server::app_to_proto(message), content)
    }

    #[tokio::test]
    async fn database_event_stream_loads_more_than_two_hundred_events_per_exact_scope() {
        let Some(database_url) = test_database_url() else {
            eprintln!("SKIP: TEST_DATABASE_URL required for Photo Wall database proof");
            return;
        };
        let db = Db::new(&database_url).await.expect("database");
        let owner = test_owner(&db).await;
        let plan_a = format!("plan-a-{}", Ulid::new());
        let plan_b = format!("plan-b-{}", Ulid::new());
        let workspace = format!("workspace-{}", Ulid::new());
        for sequence in 1..=201_u64 {
            let key = format!("event-a-{sequence:03}-{}", Ulid::new());
            let (message, content) = event_message(&owner, &plan_a, &workspace, sequence, &key);
            assert!(
                db.append_wedding_photo_wall_event(
                    &owner,
                    &plan_a,
                    &workspace,
                    sequence - 1,
                    sequence,
                    &key,
                    &message,
                    content,
                )
                .await
                .expect("append plan A event")
            );
        }
        let plan_b_key = format!("event-b-{}", Ulid::new());
        let (message, content) = event_message(&owner, &plan_b, &workspace, 1, &plan_b_key);
        assert!(
            db.append_wedding_photo_wall_event(
                &owner,
                &plan_b,
                &workspace,
                0,
                1,
                &plan_b_key,
                &message,
                content,
            )
            .await
            .expect("append plan B event")
        );

        let plan_a_events = db
            .list_wedding_photo_wall_events(&owner, &plan_a, &workspace)
            .await
            .expect("load plan A events");
        let plan_b_events = db
            .list_wedding_photo_wall_events(&owner, &plan_b, &workspace)
            .await
            .expect("load plan B events");
        assert_eq!(plan_a_events.len(), 201);
        assert_eq!(plan_b_events.len(), 1);
    }

    #[tokio::test]
    async fn database_event_stream_allows_only_one_concurrent_sequence() {
        let Some(database_url) = test_database_url() else {
            eprintln!("SKIP: TEST_DATABASE_URL required for Photo Wall database proof");
            return;
        };
        let db = Db::new(&database_url).await.expect("database");
        let owner = test_owner(&db).await;
        let plan = format!("plan-{}", Ulid::new());
        let workspace = format!("workspace-{}", Ulid::new());
        let first_key = format!("first-{}", Ulid::new());
        let second_key = format!("second-{}", Ulid::new());
        let (first_message, first_content) =
            event_message(&owner, &plan, &workspace, 1, &first_key);
        let (second_message, second_content) =
            event_message(&owner, &plan, &workspace, 1, &second_key);
        let first = db.append_wedding_photo_wall_event(
            &owner,
            &plan,
            &workspace,
            0,
            1,
            &first_key,
            &first_message,
            first_content,
        );
        let second = db.append_wedding_photo_wall_event(
            &owner,
            &plan,
            &workspace,
            0,
            1,
            &second_key,
            &second_message,
            second_content,
        );
        let (first, second) = tokio::join!(first, second);
        assert_eq!(
            [
                first.as_ref().is_ok_and(|inserted| *inserted),
                second.as_ref().is_ok_and(|inserted| *inserted)
            ]
            .into_iter()
            .filter(|inserted| *inserted)
            .count(),
            1
        );
        assert!(matches!(
            (&first, &second),
            (Ok(true), Err(PhotoWallEventAppendError::Conflict))
                | (Err(PhotoWallEventAppendError::Conflict), Ok(true))
        ));
        assert_eq!(
            db.list_wedding_photo_wall_events(&owner, &plan, &workspace)
                .await
                .expect("load stream")
                .len(),
            1
        );
    }

    #[tokio::test]
    async fn database_photo_wall_usage_decodes_int4_photo_count_for_reads_and_reservations() {
        let Some(database_url) = test_database_url() else {
            eprintln!("SKIP: TEST_DATABASE_URL required for Photo Wall database proof");
            return;
        };
        let db = Db::new(&database_url).await.expect("database");
        let owner = test_owner(&db).await;
        let wall = format!("wall-{}", Ulid::new());
        sqlx::query(
            "INSERT INTO wedding_photo_wall_usage (owner_user_id,wall_id,photo_count,charged_bytes) VALUES ($1,$2,7,1234)",
        )
        .bind(&owner)
        .bind(&wall)
        .execute(&db.pool)
        .await
        .expect("insert INT4 usage row");

        let usage = db
            .wedding_photo_wall_usage(&owner, &wall)
            .await
            .expect("read INT4 photo count");
        assert_eq!(usage.photo_count, 7);
        assert_eq!(usage.charged_bytes, 1234);

        let request = PhotoWallReservationRequest {
            reservation_id: format!("reservation-{}", Ulid::new()),
            owner_user_id: owner.clone(),
            wall_id: wall.clone(),
            operation_id: format!("operation-{}", Ulid::new()),
            requested_bytes: 1,
            requested_slots: 1,
            wall_allowance_bytes: PREVIEW_WALL_BYTES,
            account_quota_bytes: PREVIEW_WALL_BYTES,
            ttl_seconds: 300,
        };
        let reservation = db
            .reserve_wedding_photo_wall_capacity(&request)
            .await
            .expect("reserve against INT4 photo count");
        assert_eq!(reservation.remaining_slots, MAX_WALL_PHOTOS - 8);
        let replay = db
            .reserve_wedding_photo_wall_capacity(&request)
            .await
            .expect("replay INT4 reservation slot count");
        assert!(replay.replayed);
        assert_eq!(replay.reserved_slots, 1);
        db.commit_wedding_photo_wall_reservation(
            &owner,
            &reservation.reservation_id,
            reservation.reserved_bytes,
            reservation.reserved_slots,
        )
        .await
        .expect("commit INT4 reservation slot count");
    }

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
