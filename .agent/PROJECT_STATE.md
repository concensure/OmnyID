# Current Project State

Latest release record: WED-470. Static source `0814b8f9e05d2cff9afcbe6377eb1e78a9fe344f`; frontend `98358799b576f0d5fefd851fd2e28e7662d050e9`; backend `aa387963c3ba97aaa9964eda2fbcd410b9397096`.
Machine-observed import, tests, browser, runtime and rollback evidence: `Documents/verification/WED-470-release.json`.
Implementation: `C:/temp/wt/omnyid-wed470`; clean static release: `C:/temp/wt/wed470-release-0814b8f9`.
NSW celebrant reconciliation, ten distinct research guides and real partner/planner screenshot comparisons extend the prior release.

Latest release record: WED-469, static source `e72b4be3e37e847593d64dc265aa507c87d8c383`; compiled frontend `0b01508140808b7da9eca7289edcf3bc9ad23a20`; backend `773eebc6f363f89c1ff06ca7e8421a6ed841ae82`.
Machine-observed checks and deployment identity: `Documents/verification/WED-469-release.json`.
Task branch `agent/codex/WED-469`; clean static release `C:/temp/wt/wed469-release-e72b4be3`.
Eight illustrated guides are public; WhatsApp guide remains editorial-only. The following older release notes retain external-provider blockers and historical context.

Latest frontend release record: WED-468 core, source `eec2d2871ee5a0ac10c4dafdd19436c60eb88aff`.
Backend source: `14605c08f3e1b1e9ffefd22493b299e4f022bbf5`, image `omnyid-homeserver:wed468-14605c08`.
Machine-observed release/runtime/browser evidence: `Documents/verification/WED-468-release.json`.
Task branch: `agent/codex/WED-468`; frontend release worktree: `C:/temp/wt/wed468-release-eec2d287`.
Backend release worktree: `C:/temp/wt/wed468-release-14605c08`.
Google review import/reply integration is pending approved API/OAuth setup; manual tracking is available.
Engagement tasks are complete; vendor paid activation still awaits Stripe portal permissions.
WhatsApp provider activation and sending remain disabled and externally gated.
The older implementation/release notes below are historical context.

Implementation branch: `agent/codex/WED-382`
Frozen Oracle release source: `ae1ac01a2c285ac10b09404cffe3db67fbaaa034`
Release authority: `Documents/verification/WED-382-release-evidence.json`
Runtime authority: authenticated `/healthz`; the release artifact records the
observed image, health, billing and browser results. No candidate GitHub CI or
upload was performed because delivery was explicitly Oracle-only.
Task authority: `.agent/TASKS.yaml`; WED-375/380/382 are closed for the bounded
implementation and internal HTTP rollout scope. General production automation
and UI execution activation remain separate and disabled.

The following baseline notes predate that release and are historical context.

## Working

- AFP ledger persistence
- Vendor search
- Decision cards
- A2UI projection

## In Progress

- Wedding vendor recommendation pipeline
- Approval to enquiry workflow
- Shared Claude/Codex coordination protocol

## Known Failures

- Venue availability state can become stale
- Email enquiry retry is not idempotent
- Build/test/deployment/production state is not yet fully queryable from a
  shared project tool.

## Current Architecture

- AFP ledger is the source of truth
- UI is a projection
- Postgres/Supabase persistence
- SolidJS frontend
- Agent coordination uses `.agent/` files as the current project ledger

## Machine-Owned Verification

Agents must not manually declare `Build: PASS`, `Tests: PASS`,
`Staging: PASS`, or `Production: HEALTHY` in this file.

Use these authorities instead:

| Signal | Authority |
|---|---|
| Code | Git |
| Tasks | `.agent/TASKS.yaml` |
| Architecture | `.agent/DECISIONS.md` |
| Build | GitHub Actions |
| Tests | GitHub Checks |
| Staging deployment | GitHub Deployment environment |
| Production deployment | GitHub Deployment environment |
| Production health | Runtime health check / monitoring |
| Agent commentary | `.agent/HANDOFF.md` |

## Last Maintained

- File updated: 2026-10-05
- Branch and HEAD above were read from local Git.
- Release above was read from local Git tags.
