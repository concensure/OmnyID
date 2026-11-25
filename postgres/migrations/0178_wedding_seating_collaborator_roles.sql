-- Least-privilege seating collaborators reuse authenticated Wedding membership
-- identity while remaining excluded from every non-seating projection.

ALTER TABLE wedding_plan_memberships
    DROP CONSTRAINT IF EXISTS wedding_plan_memberships_role_check;
ALTER TABLE wedding_plan_memberships
    ADD CONSTRAINT wedding_plan_memberships_role_check
    CHECK (role IN ('owner', 'co_owner', 'seating_editor', 'seating_viewer'));

ALTER TABLE wedding_partner_invites
    DROP CONSTRAINT IF EXISTS wedding_partner_invites_role_check;
ALTER TABLE wedding_partner_invites
    ADD CONSTRAINT wedding_partner_invites_role_check
    CHECK (role IN ('co_owner', 'seating_editor', 'seating_viewer'));

CREATE INDEX IF NOT EXISTS wedding_plan_memberships_seating_active_idx
    ON wedding_plan_memberships
       (member_user_id, wedding_plan_id, response_workspace_id, role)
    WHERE status='active' AND role IN ('seating_editor', 'seating_viewer');
