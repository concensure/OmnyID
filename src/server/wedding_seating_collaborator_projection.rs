//! Only the seating plan, never couple-only constraints or source attachments.
use crate::message::AFPMessage;
use serde_json::{Value, json};
fn fields(value: &Value, keys: &[&str]) -> Value {
    let mut out = serde_json::Map::new();
    for key in keys {
        if let Some(value) = value.get(*key).filter(|v| !v.is_array() && !v.is_object()) {
            out.insert((*key).into(), value.clone());
        }
    }
    Value::Object(out)
}
pub(super) fn project(message: AFPMessage, role: &str) -> Option<AFPMessage> {
    if !matches!(role, "seating_editor" | "seating_viewer") {
        return Some(message);
    }
    if message.kind.as_deref() != Some("wedding_seating_optimization") {
        return None;
    }
    let mut content = fields(
        &message.content,
        &[
            "ledger_kind",
            "assignment_count",
            "assignment_fingerprint",
            "created_at",
        ],
    );
    for (key, allowed) in [
        (
            "assignments",
            &[
                "personId",
                "personLabel",
                "tableId",
                "tableLabel",
                "seatId",
                "placementIntent",
                "preservePlacement",
            ][..],
        ),
        (
            "table_layout",
            &[
                "tableId",
                "label",
                "shape",
                "capacity",
                "x",
                "y",
                "rotation",
                "widthMeters",
                "depthMeters",
                "layoutLocked",
            ][..],
        ),
        (
            "floor_features",
            &[
                "id",
                "label",
                "kind",
                "x",
                "y",
                "width",
                "height",
                "rotation",
                "widthMeters",
                "depthMeters",
            ][..],
        ),
    ] {
        if let Some(items) = message.content.get(key).and_then(Value::as_array) {
            content[key] = json!(items.iter().map(|a| fields(a, allowed)).collect::<Vec<_>>());
        }
    }
    Some(AFPMessage {
        id: message.id,
        thread_id: message.thread_id,
        timestamp: message.timestamp,
        kind: message.kind,
        subtype: message.subtype,
        content,
        metadata: message.metadata.map(|m| {
            fields(
                &m,
                &[
                    "weddingPlanId",
                    "responseWorkspaceId",
                    "wedding_plan_id",
                    "response_workspace_id",
                    "seating_revision",
                    "seatingRevision",
                    "seatingArtifactId",
                    "seating_artifact_id",
                    "revision",
                    "artifact_id",
                ],
            )
        }),
        references: message
            .references
            .into_iter()
            .filter(|r| {
                matches!(
                    r["type"].as_str(),
                    Some("wedding_plan" | "response_workspace")
                )
            })
            .map(|r| fields(&r, &["type", "target"]))
            .collect(),
        supertags: vec!["wedding_seating".into()],
        from: "agent://wedding-seating".into(),
        ..AFPMessage::default()
    })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn collaborators_receive_only_allowlisted_plan_fields() {
        let original = AFPMessage {
            kind: Some("wedding_seating_optimization".into()),
            content: json!({"ledger_kind":"wedding_seating_optimization","private_note":"SECRET","assignments":[{"personId":"p","reasonLabels":["SECRET"],"personLabel":"Guest"}],"table_layout":[{"tableId":"t","private_note":"SECRET"}],"venue_plan":{"attachment":"SECRET"}}),
            metadata: Some(json!({"weddingPlanId":"plan","semantic_objects":["SECRET"]})),
            attachments: vec![json!("SECRET")],
            ..AFPMessage::default()
        };
        for role in ["seating_viewer", "seating_editor"] {
            let view = project(original.clone(), role).unwrap();
            assert!(!serde_json::to_string(&view).unwrap().contains("SECRET"));
            assert_eq!(view.content["assignments"][0]["personId"], "p");
        }
        assert!(
            serde_json::to_string(&project(original, "co_owner").unwrap())
                .unwrap()
                .contains("SECRET")
        );
        assert!(
            project(
                AFPMessage {
                    kind: Some("wedding_seating_constraint".into()),
                    ..AFPMessage::default()
                },
                "seating_editor"
            )
            .is_none()
        );
    }
}
