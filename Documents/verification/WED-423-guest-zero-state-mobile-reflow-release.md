# WED-423 guest zero-state and mobile reflow release evidence

## Provenance

- Development worktree: `C:/temp/wt/omnyid-wed423`
- Branch: `agent/codex/WED-423`
- Base release record: `dcca5e8410d319130d8d91a97a9f09a7ca5095b6`
- Frozen implementation SHA: pending commit
- Clean release worktree: pending frozen SHA

## Corrected contracts

- Zero guests is presented as an empty planning state, not successful completion.
  Replies, seats, rules and family requests use neutral information rows until a guest
  exists; genuine completed counts after that point retain positive treatment.
- Guest-list empty copy is human and action-oriented. The existing account-scoped add-
  guest panel is available from the main action and the empty RSVP quick-action card,
  receives focus when opened, and remains the only guest write path.
- RSVP summary counts are vertically separated from their one-line labels and the
  detailed guest surface uses the same Wedding palette and card language as the People
  overview. The primary action is the single-line `+ Add guest` label.
- The Wedding phone shell cannot move laterally. Tabs and filters wrap, planning and
  run-sheet rails stack, and dense evidence tables become labelled vertical records on
  phones. Desktop comparisons remain tables. The spatial seating canvas stays inside
  its existing bounded drag/pan container.

## Development proof

- `npm run typecheck`: pass.
- Both source and focused Wedding line budgets: pass.
- Public metadata/security suite: pass for 97 sitemap pages.
- `npm run test:wedding`: pass, 2,489 tests.
- `npm run build`: pass, 1,894 modules transformed.
- Responsive Playwright/Axe matrix: 16/16 pass across 320, 375, 390, 640-at-200%-
  text, and 1,280 px for empty/populated Guests, budget tabs, run sheet, Wedding home,
  decision focus and inline calendar; no serious or critical Axe finding.
- Static regression scans all `Wedding*.tsx` phone components and fails on an
  unprefixed horizontal auto/scroll container.

## Oracle release proof

Pending exact-SHA clean candidate promotion.

## Rollback

Pending Oracle pre-release Workspace archives.
