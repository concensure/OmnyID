//! Canonical, byte-free Wedding Photo Wall event contract and replay projector.
//!
//! The module deliberately contains no object bytes, source URLs, provider tokens,
//! or keys.  The route/storage layer owns those operational concerns; AFP events
//! retain only opaque object identities and the quality/charging facts required to
//! rebuild a wall after a refresh.

use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

pub const PHOTO_WALL_SCHEMA_VERSION: &str = "wedding.photo-wall.v1";
pub const MAX_WALL_PHOTOS: usize = 100;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct PhotoWallScope {
    pub owner_user_id: String,
    pub wedding_plan_id: String,
    pub response_workspace_id: String,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct CommandMeta {
    pub expected_revision: u64,
    pub idempotency_key: String,
    pub actor_user_id: String,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum QualityAuthority {
    Preview,
    Zoom,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct MediaVariant {
    /// Opaque storage/attachment identity; never a public URL or source URL.
    pub object_ref: String,
    pub charged_bytes: u64,
    pub width: u32,
    pub height: u32,
    pub format: String,
    pub quality: QualityAuthority,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct NewPhoto {
    pub photo_id: String,
    pub chapter_id: String,
    pub caption: String,
    pub alt_text: String,
    pub variant: MediaVariant,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct PhotoMove {
    pub photo_id: String,
    pub chapter_id: String,
    pub position: u32,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum PhotoWallEventKind {
    WallCreated {
        wall_id: String,
        title: String,
    },
    ChapterCreated {
        chapter_id: String,
        title: String,
        position: u32,
    },
    ChapterRenamed {
        chapter_id: String,
        title: String,
    },
    PhotoCommitted {
        photo: NewPhoto,
    },
    PhotoReplaced {
        photo_id: String,
        variant: MediaVariant,
    },
    PhotoRemoved {
        photo_id: String,
    },
    ArrangementCommitted {
        moves: Vec<PhotoMove>,
        cover_photo_id: Option<String>,
    },
    PhotoTextUpdated {
        photo_id: String,
        caption: String,
        alt_text: String,
    },
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct PhotoWallEvent {
    pub schema_version: String,
    pub event_id: String,
    /// A monotonic ledger/projection cursor. Replays sort by this value, so a
    /// transport batch may arrive shuffled without changing canonical results.
    pub sequence: u64,
    pub scope: PhotoWallScope,
    pub command: CommandMeta,
    pub kind: PhotoWallEventKind,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ReplayError {
    InvalidSchema,
    ScopeMismatch,
    DuplicateEvent,
    DuplicateSequence,
    EmptyIdempotencyKey,
    RevisionConflict { expected: u64, actual: u64 },
    WallAlreadyExists,
    WallMissing,
    DuplicateChapter,
    UnknownChapter,
    DuplicatePhoto,
    DuplicateActiveObject,
    UnknownPhoto,
    InvalidVariant,
    TooManyPhotos,
    InvalidArrangement,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct ProjectedChapter {
    pub chapter_id: String,
    pub title: String,
    pub position: u32,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct ProjectedPhoto {
    pub photo_id: String,
    pub chapter_id: String,
    pub position: u32,
    pub caption: String,
    pub alt_text: String,
    pub active_variant: MediaVariant,
    /// Each replacement gets an immutable predecessor retained as metadata only.
    pub superseded_variants: Vec<MediaVariant>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct PhotoWallProjection {
    pub scope: PhotoWallScope,
    pub wall_id: String,
    pub title: String,
    pub revision: u64,
    pub cover_photo_id: Option<String>,
    pub chapters: Vec<ProjectedChapter>,
    pub photos: Vec<ProjectedPhoto>,
}

#[derive(Default)]
struct ReplayState {
    scope: Option<PhotoWallScope>,
    wall_id: Option<String>,
    title: String,
    revision: u64,
    cover_photo_id: Option<String>,
    chapters: BTreeMap<String, ProjectedChapter>,
    photos: BTreeMap<String, ProjectedPhoto>,
    event_ids: BTreeSet<String>,
    idempotency: BTreeMap<String, PhotoWallEvent>,
}

fn valid_id(value: &str) -> bool {
    !value.trim().is_empty() && value.len() <= 200
}

fn valid_variant(variant: &MediaVariant) -> bool {
    valid_id(&variant.object_ref)
        && !variant.object_ref.contains("://")
        && variant.charged_bytes > 0
        && variant.width > 0
        && variant.height > 0
        && !variant.format.trim().is_empty()
        && !(variant.quality == QualityAuthority::Preview && variant.charged_bytes > 1_000_000)
        && !(variant.quality == QualityAuthority::Zoom
            && (variant.charged_bytes > 10_000_000
                || u64::from(variant.width) * u64::from(variant.height) > 24_000_000))
}

impl ReplayState {
    fn apply(&mut self, event: &PhotoWallEvent) -> Result<(), ReplayError> {
        if event.schema_version != PHOTO_WALL_SCHEMA_VERSION {
            return Err(ReplayError::InvalidSchema);
        }
        if !valid_id(&event.event_id) || !valid_id(&event.command.idempotency_key) {
            return Err(ReplayError::EmptyIdempotencyKey);
        }
        if let Some(first) = self.idempotency.get(&event.command.idempotency_key) {
            if first == event {
                // An exact event replay is safe but must not advance revision.
                return Ok(());
            }
            return Err(ReplayError::RevisionConflict {
                expected: first.command.expected_revision,
                actual: event.command.expected_revision,
            });
        }
        if !self.event_ids.insert(event.event_id.clone()) {
            return Err(ReplayError::DuplicateEvent);
        }
        if let Some(scope) = &self.scope {
            if scope != &event.scope {
                return Err(ReplayError::ScopeMismatch);
            }
        } else {
            self.scope = Some(event.scope.clone());
        }
        if event.command.expected_revision != self.revision {
            return Err(ReplayError::RevisionConflict {
                expected: event.command.expected_revision,
                actual: self.revision,
            });
        }

        match &event.kind {
            PhotoWallEventKind::WallCreated { wall_id, title } => {
                if self.wall_id.is_some() {
                    return Err(ReplayError::WallAlreadyExists);
                }
                if !valid_id(wall_id) {
                    return Err(ReplayError::WallMissing);
                }
                self.wall_id = Some(wall_id.clone());
                self.title = title.trim().chars().take(160).collect();
            }
            _ if self.wall_id.is_none() => return Err(ReplayError::WallMissing),
            PhotoWallEventKind::ChapterCreated {
                chapter_id,
                title,
                position,
            } => {
                if !valid_id(chapter_id) || self.chapters.contains_key(chapter_id) {
                    return Err(ReplayError::DuplicateChapter);
                }
                self.chapters.insert(
                    chapter_id.clone(),
                    ProjectedChapter {
                        chapter_id: chapter_id.clone(),
                        title: title.trim().chars().take(160).collect(),
                        position: *position,
                    },
                );
            }
            PhotoWallEventKind::ChapterRenamed { chapter_id, title } => {
                let chapter = self
                    .chapters
                    .get_mut(chapter_id)
                    .ok_or(ReplayError::UnknownChapter)?;
                chapter.title = title.trim().chars().take(160).collect();
            }
            PhotoWallEventKind::PhotoCommitted { photo } => {
                if self.photos.len() >= MAX_WALL_PHOTOS {
                    return Err(ReplayError::TooManyPhotos);
                }
                if !self.chapters.contains_key(&photo.chapter_id) {
                    return Err(ReplayError::UnknownChapter);
                }
                if !valid_id(&photo.photo_id) || self.photos.contains_key(&photo.photo_id) {
                    return Err(ReplayError::DuplicatePhoto);
                }
                if !valid_variant(&photo.variant) {
                    return Err(ReplayError::InvalidVariant);
                }
                if self
                    .photos
                    .values()
                    .any(|item| item.active_variant.object_ref == photo.variant.object_ref)
                {
                    return Err(ReplayError::DuplicateActiveObject);
                }
                let position = self
                    .photos
                    .values()
                    .filter(|p| p.chapter_id == photo.chapter_id)
                    .count() as u32;
                self.photos.insert(
                    photo.photo_id.clone(),
                    ProjectedPhoto {
                        photo_id: photo.photo_id.clone(),
                        chapter_id: photo.chapter_id.clone(),
                        position,
                        caption: photo.caption.trim().chars().take(500).collect(),
                        alt_text: photo.alt_text.trim().chars().take(500).collect(),
                        active_variant: photo.variant.clone(),
                        superseded_variants: Vec::new(),
                    },
                );
            }
            PhotoWallEventKind::PhotoReplaced { photo_id, variant } => {
                if !valid_variant(variant) {
                    return Err(ReplayError::InvalidVariant);
                }
                if self.photos.iter().any(|(id, item)| {
                    id != photo_id && item.active_variant.object_ref == variant.object_ref
                }) {
                    return Err(ReplayError::DuplicateActiveObject);
                }
                let photo = self
                    .photos
                    .get_mut(photo_id)
                    .ok_or(ReplayError::UnknownPhoto)?;
                if photo.active_variant.object_ref == variant.object_ref {
                    return Err(ReplayError::DuplicateActiveObject);
                }
                photo.superseded_variants.push(photo.active_variant.clone());
                photo.active_variant = variant.clone();
            }
            PhotoWallEventKind::PhotoRemoved { photo_id } => {
                self.photos
                    .remove(photo_id)
                    .ok_or(ReplayError::UnknownPhoto)?;
                if self.cover_photo_id.as_deref() == Some(photo_id) {
                    self.cover_photo_id = None;
                }
            }
            PhotoWallEventKind::ArrangementCommitted {
                moves,
                cover_photo_id,
            } => {
                let mut seen = BTreeSet::new();
                for item in moves {
                    if !seen.insert(&item.photo_id)
                        || !self.chapters.contains_key(&item.chapter_id)
                        || !self.photos.contains_key(&item.photo_id)
                    {
                        return Err(ReplayError::InvalidArrangement);
                    }
                }
                for item in moves {
                    let photo = self.photos.get_mut(&item.photo_id).expect("checked above");
                    photo.chapter_id = item.chapter_id.clone();
                    photo.position = item.position;
                }
                if let Some(cover) = cover_photo_id {
                    if !self.photos.contains_key(cover) {
                        return Err(ReplayError::UnknownPhoto);
                    }
                }
                self.cover_photo_id = cover_photo_id.clone();
            }
            PhotoWallEventKind::PhotoTextUpdated {
                photo_id,
                caption,
                alt_text,
            } => {
                let photo = self
                    .photos
                    .get_mut(photo_id)
                    .ok_or(ReplayError::UnknownPhoto)?;
                photo.caption = caption.trim().chars().take(500).collect();
                photo.alt_text = alt_text.trim().chars().take(500).collect();
            }
        }
        self.revision += 1;
        self.idempotency
            .insert(event.command.idempotency_key.clone(), event.clone());
        Ok(())
    }

    fn projection(self) -> Result<PhotoWallProjection, ReplayError> {
        let scope = self.scope.ok_or(ReplayError::WallMissing)?;
        let wall_id = self.wall_id.ok_or(ReplayError::WallMissing)?;
        let mut chapters: Vec<_> = self.chapters.into_values().collect();
        chapters.sort_by_key(|chapter| (chapter.position, chapter.chapter_id.clone()));
        let mut photos: Vec<_> = self.photos.into_values().collect();
        photos.sort_by_key(|photo| {
            (
                photo.chapter_id.clone(),
                photo.position,
                photo.photo_id.clone(),
            )
        });
        Ok(PhotoWallProjection {
            scope,
            wall_id,
            title: self.title,
            revision: self.revision,
            cover_photo_id: self.cover_photo_id,
            chapters,
            photos,
        })
    }
}

/// Deterministically rebuild a wall from AFP-safe events. The caller should supply
/// the plan/workspace stream only; this function rejects cross-scope events again.
pub fn replay_photo_wall(events: &[PhotoWallEvent]) -> Result<PhotoWallProjection, ReplayError> {
    let mut ordered = events.to_vec();
    ordered.sort_by_key(|event| event.sequence);
    if ordered
        .windows(2)
        .any(|pair| pair[0].sequence == pair[1].sequence)
    {
        return Err(ReplayError::DuplicateSequence);
    }
    let mut state = ReplayState::default();
    for event in &ordered {
        state.apply(event)?;
    }
    state.projection()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn scope() -> PhotoWallScope {
        PhotoWallScope {
            owner_user_id: "owner".into(),
            wedding_plan_id: "plan".into(),
            response_workspace_id: "workspace".into(),
        }
    }
    fn event(
        sequence: u64,
        expected_revision: u64,
        key: &str,
        kind: PhotoWallEventKind,
    ) -> PhotoWallEvent {
        PhotoWallEvent {
            schema_version: PHOTO_WALL_SCHEMA_VERSION.into(),
            event_id: format!("event-{sequence}"),
            sequence,
            scope: scope(),
            command: CommandMeta {
                expected_revision,
                idempotency_key: key.into(),
                actor_user_id: "owner".into(),
            },
            kind,
        }
    }
    fn preview(object: &str) -> MediaVariant {
        MediaVariant {
            object_ref: object.into(),
            charged_bytes: 9_999,
            width: 400,
            height: 300,
            format: "image/webp".into(),
            quality: QualityAuthority::Preview,
        }
    }
    fn base_events() -> Vec<PhotoWallEvent> {
        vec![
            event(
                1,
                0,
                "create",
                PhotoWallEventKind::WallCreated {
                    wall_id: "wall".into(),
                    title: "Memories".into(),
                },
            ),
            event(
                2,
                1,
                "chapter",
                PhotoWallEventKind::ChapterCreated {
                    chapter_id: "chapter".into(),
                    title: "Ceremony".into(),
                    position: 0,
                },
            ),
            event(
                3,
                2,
                "photo",
                PhotoWallEventKind::PhotoCommitted {
                    photo: NewPhoto {
                        photo_id: "photo".into(),
                        chapter_id: "chapter".into(),
                        caption: "A moment".into(),
                        alt_text: "Two people smiling".into(),
                        variant: preview("object-preview"),
                    },
                },
            ),
        ]
    }

    #[test]
    fn shuffled_events_replay_to_the_same_wall() {
        let ordered = replay_photo_wall(&base_events()).unwrap();
        let mut shuffled = base_events();
        shuffled.reverse();
        assert_eq!(replay_photo_wall(&shuffled).unwrap(), ordered);
    }
    #[test]
    fn successor_keeps_stable_photo_identity_and_arrangement() {
        let mut events = base_events();
        let zoom = MediaVariant {
            object_ref: "object-zoom".into(),
            charged_bytes: 9_000_000,
            width: 6000,
            height: 4000,
            format: "image/jpeg".into(),
            quality: QualityAuthority::Zoom,
        };
        events.push(event(
            4,
            3,
            "upgrade",
            PhotoWallEventKind::PhotoReplaced {
                photo_id: "photo".into(),
                variant: zoom,
            },
        ));
        let wall = replay_photo_wall(&events).unwrap();
        assert_eq!(wall.photos[0].photo_id, "photo");
        assert_eq!(wall.photos[0].chapter_id, "chapter");
        assert_eq!(
            wall.photos[0].active_variant.quality,
            QualityAuthority::Zoom
        );
        assert_eq!(wall.photos[0].superseded_variants.len(), 1);
    }
    #[test]
    fn stale_or_cross_scope_command_cannot_overwrite() {
        let mut events = base_events();
        events.push(event(
            4,
            2,
            "stale",
            PhotoWallEventKind::PhotoTextUpdated {
                photo_id: "photo".into(),
                caption: "no".into(),
                alt_text: "no".into(),
            },
        ));
        assert!(matches!(
            replay_photo_wall(&events),
            Err(ReplayError::RevisionConflict { .. })
        ));
        let mut events = base_events();
        let mut foreign = event(
            4,
            3,
            "foreign",
            PhotoWallEventKind::PhotoRemoved {
                photo_id: "photo".into(),
            },
        );
        foreign.scope.owner_user_id = "other".into();
        events.push(foreign);
        assert_eq!(replay_photo_wall(&events), Err(ReplayError::ScopeMismatch));
    }
    #[test]
    fn binary_secrets_and_unbounded_variants_are_not_a_valid_contract() {
        let mut events = base_events();
        events.push(event(
            4,
            3,
            "bad",
            PhotoWallEventKind::PhotoReplaced {
                photo_id: "photo".into(),
                variant: MediaVariant {
                    object_ref: "https://private.example/source.jpg".into(),
                    charged_bytes: 10_000_001,
                    width: 6000,
                    height: 4000,
                    format: "image/jpeg".into(),
                    quality: QualityAuthority::Zoom,
                },
            },
        ));
        assert_eq!(replay_photo_wall(&events), Err(ReplayError::InvalidVariant));
    }

    #[test]
    fn active_rendition_object_cannot_be_shared_by_multiple_photos() {
        let mut duplicate_commit = base_events();
        duplicate_commit.push(event(
            4,
            3,
            "duplicate-commit",
            PhotoWallEventKind::PhotoCommitted {
                photo: NewPhoto {
                    photo_id: "photo-two".into(),
                    chapter_id: "chapter".into(),
                    caption: String::new(),
                    alt_text: String::new(),
                    variant: preview("object-preview"),
                },
            },
        ));
        assert_eq!(
            replay_photo_wall(&duplicate_commit),
            Err(ReplayError::DuplicateActiveObject)
        );

        let mut duplicate_replacement = base_events();
        duplicate_replacement.push(event(
            4,
            3,
            "other-photo",
            PhotoWallEventKind::PhotoCommitted {
                photo: NewPhoto {
                    photo_id: "photo-two".into(),
                    chapter_id: "chapter".into(),
                    caption: String::new(),
                    alt_text: String::new(),
                    variant: preview("object-two"),
                },
            },
        ));
        duplicate_replacement.push(event(
            5,
            4,
            "duplicate-replacement",
            PhotoWallEventKind::PhotoReplaced {
                photo_id: "photo".into(),
                variant: preview("object-two"),
            },
        ));
        assert_eq!(
            replay_photo_wall(&duplicate_replacement),
            Err(ReplayError::DuplicateActiveObject)
        );
    }
}
