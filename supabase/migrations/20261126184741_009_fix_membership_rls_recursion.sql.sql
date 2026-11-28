/*
# Fix infinite recursion in memberships RLS policies

1. Plain-English summary
Every database rule that decides "does this user belong to this workspace?"
looked inside the memberships table. But the memberships table itself has a
rule that also looks inside memberships, so the database kept chasing itself
and gave up with "infinite recursion detected in policy for relation
memberships". This affected reading workspaces, loading demo data, and every
business-data table whose rules check membership.

2. The fix: a single safe helper function
- `is_org_member(org uuid, min_role text default NULL)` returns boolean.
- It is SECURITY DEFINER with a fixed search_path, so it reads memberships
  directly without triggering that table's own rules (this is what breaks the
  recursion loop).
- It returns true when the current user has a membership in the given
  organisation; if `min_role` is given, the membership's role must be in the
  allowed set for that level:
    'admin'   -> owner, admin
    'consultant' -> owner, admin, consultant
    'member' / NULL -> any role
  (Roles above the requested level in the existing policies, e.g. 'manager',
  do not grant access — only the roles listed above.)

3. Policies rewritten (same access rules, no recursion)
- memberships:
  - mship_select_member -> user_id = auth.uid() OR is_org_member(org)
    (you can see your own membership rows and those of workspaces you belong to)
  - mship_update_owner / mship_delete_owner -> is_org_member(org, 'admin')
- organisations:
  - orgs_select_member / orgs_update_member -> is_org_member(id)
- departments:
  - select -> is_org_member(org); write/update -> is_org_member(org, 'consultant');
    delete -> is_org_member(org, 'admin')

4. Security
- Isolation is unchanged: a user can only ever touch rows in workspaces they
  have a membership for. RLS stays enabled on every table. No grants change.
- Helper is a SELECT-only membership check; it grants no write access.
- All other tables' policies (business data) keep using their existing
  `EXISTS (SELECT 1 FROM memberships ...)` checks — these now work because the
  memberships table's own SELECT policy is no longer self-referential.

5. Notes
- Policies are dropped-and-recreated (idempotent). No data is modified.
*/

CREATE OR REPLACE FUNCTION is_org_member(p_org uuid, p_min_role text DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM memberships m
    WHERE m.user_id = auth.uid()
      AND m.organisation_id = p_org
      AND (
        p_min_role IS NULL
        OR CASE p_min_role
             WHEN 'admin' THEN m.role IN ('owner', 'admin')
             WHEN 'consultant' THEN m.role IN ('owner', 'admin', 'consultant')
             ELSE TRUE
           END
      )
  );
$$;

REVOKE EXECUTE ON FUNCTION is_org_member(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_org_member(uuid, text) TO authenticated;

-- memberships policies (non-recursive)
DROP POLICY IF EXISTS "mship_select_member" ON memberships;
CREATE POLICY "mship_select_member" ON memberships FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR is_org_member(organisation_id)
  );

DROP POLICY IF EXISTS "mship_insert_self" ON memberships;
CREATE POLICY "mship_insert_self" ON memberships FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mship_update_owner" ON memberships;
CREATE POLICY "mship_update_owner" ON memberships FOR UPDATE TO authenticated
  USING (is_org_member(organisation_id, 'admin'))
  WITH CHECK (is_org_member(organisation_id, 'admin'));

DROP POLICY IF EXISTS "mship_delete_owner" ON memberships;
CREATE POLICY "mship_delete_owner" ON memberships FOR DELETE TO authenticated
  USING (is_org_member(organisation_id, 'admin'));

-- organisations policies
DROP POLICY IF EXISTS "orgs_select_member" ON organisations;
CREATE POLICY "orgs_select_member" ON organisations FOR SELECT TO authenticated
  USING (is_org_member(id));

DROP POLICY IF EXISTS "orgs_insert_owner" ON organisations;
CREATE POLICY "orgs_insert_owner" ON organisations FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "orgs_update_member" ON organisations;
CREATE POLICY "orgs_update_member" ON organisations FOR UPDATE TO authenticated
  USING (is_org_member(id))
  WITH CHECK (is_org_member(id));

-- departments policies
DROP POLICY IF EXISTS "dept_select_member" ON departments;
CREATE POLICY "dept_select_member" ON departments FOR SELECT TO authenticated
  USING (is_org_member(organisation_id));

DROP POLICY IF EXISTS "dept_write_admin" ON departments;
CREATE POLICY "dept_write_admin" ON departments FOR INSERT TO authenticated
  WITH CHECK (is_org_member(organisation_id, 'consultant'));

DROP POLICY IF EXISTS "dept_update_admin" ON departments;
CREATE POLICY "dept_update_admin" ON departments FOR UPDATE TO authenticated
  USING (is_org_member(organisation_id, 'consultant'))
  WITH CHECK (is_org_member(organisation_id, 'consultant'));

DROP POLICY IF EXISTS "dept_delete_admin" ON departments;
CREATE POLICY "dept_delete_admin" ON departments FOR DELETE TO authenticated
  USING (is_org_member(organisation_id, 'admin'));
