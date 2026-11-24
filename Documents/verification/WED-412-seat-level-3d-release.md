# WED-412 seat-level and private 3D seating release

Date: 2026-11-24

## Candidate

- Branch: `agent/codex/WED-412`
- Implementation worktree: `C:/temp/wt/omnyid-wed412`
- Base release-record SHA: `0363d879bca1ac2178b16e7427f81041e30cdd01`
- Frozen implementation SHA: pending commit
- Clean release worktree: pending

## Scope and authority

The existing `wedding_seating_optimization` AFP projection remains the sole save
authority. Stable optional chair IDs and explicit dance-floor geometry extend that
record. The private 3D view consumes the exact current fingerprint and receives no
save callback, provider capability or public URL. It dynamically loads project-local
primitive geometry only; it makes no asset request and does not expose dietary,
accessibility, relationship, contact or group-label data.

The P0 preview flag is false by default. P1 Guest Constellations and Dance Floor
Ripple use separate false-default flags. The Oracle candidate will enable only P0
after the clean-SHA gate; P1 remains installed but disabled.

## Functional evidence

- Table drop chooses a random available stable chair and saves that chair ID.
- Exact-chair drop moves a guest to that chair. Occupied-chair drop swaps only from a
  unique valid source chair. Legacy, duplicate and out-of-range records stay visibly
  unresolved and are excluded from 3D.
- Capacity reduction cannot delete an occupied ordinal. Rename, translation and
  rotation do not change chair identity.
- The 3D view has Back/Escape, fixed overhead/diorama, Reset, Play, Stop, Replay,
  names, motion and explicit loop controls plus an equivalent DOM list.
- Unsupported WebGL, interrupted loading and context loss recover to the unchanged 2D
  editor. A newer fingerprint stops and rebuilds the scene.

## Performance and browser evidence

The deterministic fixtures contain only `Guest 1`… labels and include 40 and 120
guests. Browser proof ran on an Acer Swift SF16-51, Intel Core Ultra 9 288V, Intel Arc
140V, 32 GB RAM, Windows, headless Chromium 153.0.8010.12, using local-loopback Vite.
The 390 px run is viewport and reduced-motion emulation, not a claim of a physical
phone test.

- Warm repeat open at 390 px: 173.2 ms.
- Warm repeat open at 1280 px: 210.7 ms.
- Forty-guest reveal cadence: 60.0 fps over the measured 500 ms sample.
- The 120-guest fixture rendered and remained operable.
- P0 preview chunk: 17.60 kB (6.68 kB gzip).
- Lazy Three.js chunk: 719.41 kB (188.42 kB gzip); it is not requested until preview
  entry.

## Verification

- Focused seating/state contracts: passing.
- TypeScript and both line budgets: passing.
- Wedding suite: 2,418/2,418 passing in the implementation worktree.
- Public/security suite: all 95 sitemap pages and supporting checks passing.
- Targeted 3D Playwright: 3/3 passing at 390 px and 1280 px, including context loss,
  reduced motion, Axe serious/critical checks, 40/120 fixtures and repeat-open proof.
- Full Playwright inventory: 63 passing and 14 unrelated pre-existing fixture
  failures (stale vendor/persona expectations, privacy dialog interception and an
  ambiguous run-sheet locator). None touches WED-412 files; the WED-412 subset is
  green.
- Production build with all three flags enabled for bundle proof: 1,871 modules.
- Exact clean-SHA gate, deployment and hosted proof: pending.

## Rollback

No migration or backend change is required. The P0 entry can be removed by rebuilding
with `VITE_WEDDING_3D_PREVIEW_ENABLED=false`; P1 flags remain false. The previous
WED-411 Workspace archive and Oracle rollback directory must be retained during
promotion.
