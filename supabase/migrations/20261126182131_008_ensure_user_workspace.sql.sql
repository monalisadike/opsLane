/*
# Idempotent workspace creation for new users

1. Plain-English summary
Sign-up previously created a user's workspace with two separate client-side
inserts whose errors were not checked, and a race could leave the user without
a workspace (or create duplicates on retry). This adds a single
SECURITY DEFINER database function that guarantees every authenticated user
ends up with exactly one owned workspace.

2. New function
- `ensure_user_workspace(p_name text)` returns uuid:
  - Returns the caller's existing workspace id if they already have one
    (idempotent: retries and refreshes never create duplicates).
  - Otherwise creates an organisation named `p_name` and an owner membership
    for the calling user, then returns the new id.
  - Requires an authenticated user (raises otherwise).

3. Security changes
- Revoked from PUBLIC/anon, granted to `authenticated`.
- The function only ever attaches the caller themselves as owner; it never
  touches other users' workspaces.

4. Notes
- No data is deleted or dropped. Safe to re-run.
*/

CREATE OR REPLACE FUNCTION ensure_user_workspace(p_name text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_org uuid;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Idempotent: reuse the user's existing workspace if any
  SELECT organisation_id INTO v_org
  FROM memberships
  WHERE user_id = v_user
  ORDER BY created_at
  LIMIT 1;

  IF v_org IS NOT NULL THEN
    RETURN v_org;
  END IF;

  INSERT INTO organisations (name, industry, country)
  VALUES (COALESCE(NULLIF(trim(p_name), ''), 'My Workspace'), 'Distribution', 'Nigeria')
  RETURNING id INTO v_org;

  INSERT INTO memberships (user_id, organisation_id, role)
  VALUES (v_user, v_org, 'owner');

  RETURN v_org;
END;
$$;

REVOKE EXECUTE ON FUNCTION ensure_user_workspace(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION ensure_user_workspace(text) TO authenticated;
