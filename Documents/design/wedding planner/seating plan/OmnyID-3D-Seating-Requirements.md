# OmnyID Weddings: miniature guests and interactive 3D seating effects

Product requirements for coding-agent handover. This is a proposed feature, not a statement that the current renderer or seating model supports it. Ship the miniature wedding reveal first; add the other two effects separately using the same controls.

## 1. Goal and feasibility

Let couples see their real seating plan as a tabletop wedding diorama, with a stylised miniature person in every assigned seat. Users can trigger each of the three cinematic effects without disturbing the plan. The reveal should work with the sound off; routine seating edits stay in the existing editor.

Browser 3D makes this feasible. Start with lightweight seated models, shared materials and simple reveal animations. No AI calls, real likenesses, cloth simulation or live physics are needed. Reuse the existing renderer if suitable; if there is none, prove a small read-only 3D projection before adding an engine or committing to a UI. [WebGL reference](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API).

## 2. Repository audit before implementation

- Inspect repository instructions, design system, current seating UI and data model, layout units and transforms, seating command path, AFP/ledger integration, workspace permission rules, partner updates and existing test fixtures. Record actual files and symbols. Verify whether a 3D preview, camera controls and animation primitives already exist. Do not assume they do.
- Check if guest assignments are seat-level or only table-level, whether dance floor geometry is supported, and whether explicit groups exist. If assignments are table-only, show aggregate occupancy and “Seats not assigned” until confirmed seat coordinates exist. Do not make up placements. Use existing group data only; no new relationship schema.
- Submit a repo-specific spec and tasks that name reused modules, any proposed dependencies and their justification, model/asset provenance, feature flag, device baseline, and acceptance tests. Reuse the existing view-data and authorisation paths. No parallel seating store, new backend, migration or production write path in the first release.

## 3. Preview behaviour (P0)

| ID | Requirement |
| --- | --- |
| PRE-01 Entry | Add a visible **3D preview** entry in the seating planner, a **Back to seating plan** action, and an **Effects** tray. No autoplay. The tray collapses on mobile and must not obscure the selected table. Keep text labels even where a scene object is also clickable. |
| PRE-02 Fidelity | Use the authorised layout and stable table, seat and guest IDs. Place one seated figure per valid occupied seat; empty chairs stay empty and unseated guests remain in the list. A figure inherits the seat's transform and the table's translation/rotation; orient it toward the table where appropriate. Invalid or duplicate links are unresolved, not replaced with invented seating. |
| PRE-03 Identification | Neutral, stylised people, not likenesses. No inferred identity, appearance, disability or relationships. Selecting a figure/table opens a lightweight DOM panel showing the permitted name, table and seat. Provide an equivalent keyboard-accessible list; optional colour accents are never the only cue. Use selective labels and a Names on/off option; never include contact, dietary or private relationship details in effects. |
| PRE-04 Editing | The initial 3D view is read-only. If an occupied table moves or rotates in the existing editor, show its chairs and guests moving together in 3D on the next render, preserving every assignment. Reuse the exact layout revision; do not build another drag-and-drop system. Effects do not write to the seating plan, AFP ledger, or any downstream workflow. |
| PRE-05 Controls | One active effect at a time. Provide Play, Stop, Replay and Reset camera as applicable. Switching, pressing Escape/Stop, or leaving cancels pending animations, clears temporary scene changes, and restores the prior view/camera. Never trap the user in an effect. Preserve editor state on return and restore focus to the invoking control. |
| PRE-06 Partner updates | Render each effect from one current layout revision. If an authorised partner change arrives mid-effect, cancel cleanly, refresh from the latest revision and display a brief status. Never write the snapshot back or lock a partner out of editing. |
| PRE-07 Accessibility | Respect [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) from first render and allow motion to be turned off locally. Keep a fixed-camera option; no rapid flashing. Provide static highlights and text equivalents. If graphics context, assets or performance fail, show a non-blocking explanation and let the user return immediately to the functional 2D editor. Load 3D only when requested. |

## 4. Effects

### FX-01 Miniature Reveal (P0)

- Trigger: **Play miniature reveal**, with an optional champagne-glass icon using the same accessible label.
- Sequence: start overhead; tilt from flat plan to mini wedding room within the first second. Seat markers rise into chairs and the occupied seats resolve into miniature people. Linen settles over tables, then fairy lights turn on in a wave. Hold the finished room long enough to read it.
- Default: finish in the usable 3D preview. Optional **Loop preview** returns to the same overhead framing for an approximately eight-second loop; off by default. Reduced motion substitutes a static before/after. This is the first feature to film.

### FX-02 Guest Constellations (P1)

- Trigger: **Play guest constellations**, then select two names by pointer, touch or keyboard. Drawing a line may be a shortcut, never the only way.
- Sequence: Names become stars. If both share an explicit group or table, highlight that group and animate the stars into their actual seats. If an explicit group spans tables, show real destinations separately. Show a clear “No shared group or table” state if none applies. Unseated names remain unseated.
- The gesture never saves a relationship or groups guests. Reduced motion shows a static highlight and text summary.

### FX-03 Dance Floor Ripple (P1)

- Trigger: tap the dance floor or select **Play dance floor ripple**.
- Sequence: a pulse rolls out, lighting candles and revealing flowers. Selected or nearby labels briefly rise. Optional camera movement drops to table height and glides past the candles; fixed-camera mode omits the fly-through.
- Props are visual only. Without a dance floor, explain where to add one in the existing editor; never add it silently. Reduced motion shows the lit scene statically. Stop removes the decorative overrides and restores the prior camera.

## 5. Design, privacy and performance

- Aim for a warm tabletop diorama with legible silhouettes. Start with one seated model and a few palette variations. Use cheap local effects, shared geometry and materials, instancing or pooling if useful, and adaptive pixel density, shadows and label counts. No continuous animation in the background. Dispose of scene resources when leaving.
- Test about 40 and 120 guests on an agreed mid-tier phone and laptop. Proposed targets: interactive preview within 3 seconds on a repeat visit and about 30 fps or better for the 40-guest mobile fixture after loading. Record actual browser, device, network, timings and any trade-offs. Opening or failing 3D must never block 2D.
- Keep previews private to authorised wedding workspace members. Do not include guest data in URLs, public fixtures, external asset requests or analytics. If approved existing analytics are used, log only coarse effect ID, motion setting, completion/failure and performance tier, never guest identity. Reels use fictional guests and props only. No auto-publishing.

## 6. Acceptance tests

1. **Preview fidelity:** With mixed tables and occupied, empty and unassigned seats, each valid assigned guest appears once and selecting figures agrees with the editor. Test a renamed guest, a deleted seat, and malformed duplicate assignments. Move/rotate an occupied table in the editor; assert unchanged guest-seat IDs and correct transformed positions.
2. **No writes or races:** Play, stop, replay, switch, leave and reopen. Assert no seating or ledger writes, no leftover particles or camera overrides, and no stale animation after leaving. Simulate a partner edit during playback; only the authorised update changes the plan and the view refreshes.
3. **Effects:** Reveal completes and loops to the same framing without layout drift. Constellations cover a shared group, different destinations and an unseated guest. Ripple covers present and absent dance-floor geometry. Verify the scenes work silently.
4. **Accessibility and recovery:** Test keyboard, touch, screen reader names/list, reduced motion, narrow mobile viewport, no renderer, interrupted load and graphics-context loss. Confirm 2D still works. Verify names-off hides labels.
5. **Reel fixture:** Use a resettable fictional wedding with roughly 40 guests, mixed tables and a dance floor. Replays must start from the same layout/camera; explicitly wait for scene ready before recording. Verify framing in 9:16. Capture overhead → miniature guests → lights → overhead. Mark any pre-release video as a concept. Recording automation is a separate project.

## 7. Delivery and rollback

1. **Spike:** Audit the repo and demonstrate one occupied table with real seat mapping, a lightweight model and 2D escape.
2. **P0:** Feature-flag the private 3D preview and Miniature Reveal. Include motion controls, accessibility, fallback and the deterministic fixture.
3. **P1:** Add and test Constellations and Ripple separately using the same lifecycle. Disable individual effects if needed.
4. **Handback:** Report the audit, implementation plan with file-level changes, test mapping, measured device performance, asset licences, limitations and how to disable the feature. Rollback must not require a data migration.

**Out of scope:** A second seating editor, avatar uploads, automated styling, photorealism, accurate venue/acoustic simulation, public sharing, OBS integration and video export.
