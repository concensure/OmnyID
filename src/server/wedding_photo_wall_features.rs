//! Fail-closed Photo Wall rollout controls. These gates apply before any Wall
//! read, mutation or rendition upload so a client cannot enable a capability.

pub(crate) const PHOTO_WALL_PREVIEW_PURPOSE: &str = "wedding_photo_wall_preview";
pub(crate) const PHOTO_WALL_ZOOM_PURPOSE: &str = "wedding_photo_wall_zoom";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct PhotoWallFeatures {
    pub(crate) wall: bool,
    pub(crate) zoom: bool,
    pub(crate) conversion: bool,
    pub(crate) link_import: bool,
    pub(crate) public_sharing: bool,
}

fn enabled(value: Option<&str>) -> bool {
    value.is_some_and(|value| {
        matches!(
            value.trim().to_ascii_lowercase().as_str(),
            "1" | "true" | "yes" | "on"
        )
    })
}

pub(crate) fn from_values(
    wall: Option<&str>,
    zoom: Option<&str>,
    conversion: Option<&str>,
    link_import: Option<&str>,
    public_sharing: Option<&str>,
) -> PhotoWallFeatures {
    PhotoWallFeatures {
        wall: enabled(wall),
        zoom: enabled(zoom),
        conversion: enabled(conversion),
        link_import: enabled(link_import),
        public_sharing: enabled(public_sharing),
    }
}

pub(crate) fn from_env() -> PhotoWallFeatures {
    from_values(
        std::env::var("OMNYID_WEDDING_PHOTO_WALL_ENABLED")
            .ok()
            .as_deref(),
        std::env::var("OMNYID_WEDDING_PHOTO_WALL_ZOOM_ENABLED")
            .ok()
            .as_deref(),
        std::env::var("OMNYID_WEDDING_PHOTO_WALL_CONVERSION_ENABLED")
            .ok()
            .as_deref(),
        std::env::var("OMNYID_WEDDING_PHOTO_WALL_LINK_IMPORT_ENABLED")
            .ok()
            .as_deref(),
        std::env::var("OMNYID_WEDDING_PHOTO_WALL_PUBLIC_SHARING_ENABLED")
            .ok()
            .as_deref(),
    )
}

/// A config value alone may never turn on Stage-B sharing. This returns false
/// until the audited capability, encryption and recipient-isolation work exist.
pub(crate) fn public_sharing_available(features: PhotoWallFeatures) -> bool {
    const STAGE_B_IMPLEMENTED: bool = false;
    features.public_sharing && STAGE_B_IMPLEMENTED
}

pub(crate) fn rendition_upload_allowed(
    purpose: &str,
    features: PhotoWallFeatures,
) -> Result<(), &'static str> {
    match purpose {
        PHOTO_WALL_PREVIEW_PURPOSE if !features.wall => {
            Err("The Photo Wall is not enabled for this environment.")
        }
        PHOTO_WALL_ZOOM_PURPOSE if !features.wall || !features.zoom => {
            Err("Photo Wall zoom quality is not enabled for this environment.")
        }
        _ => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::{
        PHOTO_WALL_PREVIEW_PURPOSE, PHOTO_WALL_ZOOM_PURPOSE, from_values, public_sharing_available,
        rendition_upload_allowed,
    };

    #[test]
    fn rollout_flags_default_closed_and_accept_explicit_truthy_values() {
        let closed = from_values(None, None, None, None, None);
        assert!(
            !closed.wall
                && !closed.zoom
                && !closed.conversion
                && !closed.link_import
                && !closed.public_sharing
        );

        let enabled = from_values(
            Some("on"),
            Some("true"),
            Some("YES"),
            Some("1"),
            Some("true"),
        );
        assert!(
            enabled.wall
                && enabled.zoom
                && enabled.conversion
                && enabled.link_import
                && enabled.public_sharing
        );
        assert!(!public_sharing_available(enabled));
    }

    #[test]
    fn rendition_uploads_cannot_bypass_wall_or_zoom_rollout() {
        let closed = from_values(None, None, None, None, None);
        assert!(rendition_upload_allowed(PHOTO_WALL_PREVIEW_PURPOSE, closed).is_err());
        let preview_only = from_values(Some("true"), None, None, None, None);
        assert!(rendition_upload_allowed(PHOTO_WALL_PREVIEW_PURPOSE, preview_only).is_ok());
        assert!(rendition_upload_allowed(PHOTO_WALL_ZOOM_PURPOSE, preview_only).is_err());
    }
}
