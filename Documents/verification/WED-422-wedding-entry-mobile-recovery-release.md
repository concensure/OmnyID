# WED-422 Wedding entry and mobile recovery release evidence

## Provenance

- Development worktree: `C:/temp/wt/omnyid-wed422`
- Branch: `agent/codex/WED-422`
- Base release record: `e3949f99e961287bd1ceb7a56a0fafcf19b0581b`
- Base feature parent: `3862c186c8daff55aaa4eca581b9c37361dc0b8c`
- Frozen implementation SHA: pending commit

## Corrected contracts

- Wedding-origin and recovered active-Wedding accounts open the existing Wedding planner instead of a generic saved view.
- First projection refresh uses bounded automatic recovery. A persistent failure opens the safe starter planner with a refresh warning and never treats failure as proof that onboarding is required.
- Optional invite-proposal loading cannot collapse Vendors or the shared planner navigation.
- Mobile planner content is attached to the viewport, deck actions stay above the fixed tab bar, and a card revealed by a decision action receives focus.
- Proposal Yes offers sign-in and registration. Its bounded redacted handoff is saved to the selected account's private AFP Wedding ledger before consumption; proposal budget, names, notes and contacts remain excluded.

## Local proof

- `npm run typecheck`: pass.
- 27 focused account boundary, entry, refresh, proposal handoff and mobile-state tests: pass.
- `wedding/tests/proposal-plan-smoke.mjs`: pass.
- Playwright 390x844 OAuth-style regression: pass, including forced unavailable backend/optional provider requests, Vendors/Today navigation, viewport geometry, bottom action clearance and revealed-card focus.
- `npm run test:wedding:ci`: pass (TypeScript, both line budgets, 97-page public/security suite and 2,486 Wedding tests).
- `npm run build`: pass (1,894 modules transformed).
- Five Playwright desktop/mobile Wedding cases: pass at 320, 390 and 1,280 CSS pixels, including the OAuth recovery and Beta sign-in cases.

Exact-SHA clean-worktree proof, Oracle staging/production hashes and runtime health: pending frozen candidate.
