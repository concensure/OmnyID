# Wedding demonstration accounts

Verified against the production account and active membership records on 15 December 2026 (WED-470). These are fictional reserved accounts, not customer accounts. This inventory includes all production accounts using `@omnyid.example` at that check.

| Account | Display name | Role and relationship |
| --- | --- | --- |
| photo-wall-demo@omnyid.example | OmnyID Photo Wall Demo | Owner of the seeded wedding/photo-wall plan; partner of Jamie in that shared plan. |
| wedding-partner-demo@omnyid.example | Jamie - Demo Partner | Accepted co-owner of the photo-wall demo's wedding plan. Uses a separate login and can read the shared wedding planning records. |
| wedding-planner-demo@omnyid.example | Riley - Demo Wedding Planner | Accepted **seating editor** for that same wedding. Can edit the restricted seating projection, not the couple's general account or unrestricted wedding information. |
| venue-demo@omnyid.example | OmnyID Demo Venue | Independent vendor demonstration account. No couple-plan membership was found; it is not Jamie's or Riley's partner. |

Shared plan: `wedding_plan:omnyid-photo-wall-demo-v1`.
Shared response workspace: `response_workspace:omnyid-photo-wall-demo-v1`.

The couple accounts can show the same task responsibility after saving and refreshing. The demonstration task assigns **Search for venue** to **Riley - Demo Wedding Planner**. A task owner label is not an access grant. Riley's actual account permission is the separately accepted seating-editor invitation.

The role selector also displays Wedding planner, Contributor and Viewer. Those general helper selections are currently private drafts, not active general-wedding permission grants. The article deliberately shows this distinction alongside Riley's real restricted workspace. Do not describe the screenshot as unrestricted planner collaboration.

The accounts also have independent default wedding-plan owner records created during entry. Those are not the shared demo plan. Open the exact shared plan above when demonstrating synchronisation.

## Credentials

No password, bearer token, invitation capability or recovery code belongs in this file, Git, screenshots or blog content.

- Existing photo-wall credentials remain in the user-managed private location supplied for the demonstration; they were only read into memory.
- Newly generated partner and planner passwords are cryptographically random and stored with Windows DPAPI in `%LOCALAPPDATA%/OmnyID/private/wed470-partner.credential.clixml` and `wed470-planner.credential.clixml`. They are tied to the local Windows user and are outside the repository.
- The venue account's existing credentials were not changed.
- The separate synthetic staging celebrant used in WED-469 screenshots is not a production couple membership; its temporary capture session was revoked in that release.

## Demonstration boundaries

Use only fictional guests and synthetic records. Do not invite real customers into these accounts. Do not publish private invitation URLs or turn a draft role into a permission claim. Partner sharing is limited to the exact wedding plan; the planner's seating projection excludes unrelated accounts and private planning content.

## WED-471 RSVP demonstration

The existing photo-wall couple owns the 1 May 2027 fictional traditional-wedding invitation. The partner demo account also acts as the verified household contact for Ava Bennett and three other fictional guests when demonstrating the guest-facing RSVP link. This does not create another membership or broaden the planner account's access.

The guest submitted a clearly labelled fictional peanut-allergy example. The owner restored the recovery key in a fresh browser and opened the same encrypted answer in Private guest answers. No invitation was sent to real people. Published screenshots contain neither protected URLs nor tokens. The random RSVP recovery password is stored only in `%LOCALAPPDATA%/OmnyID/private/wed471-rsvp-recovery.credential.clixml`, protected by Windows DPAPI.
