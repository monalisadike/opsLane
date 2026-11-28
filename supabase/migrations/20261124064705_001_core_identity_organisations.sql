/*
# Core identity, organisations, memberships, profiles, departments, contact requests

1. New Tables
- `profiles` — display data for auth.users (full name, avatar). 1:1 with auth.users.
- `organisations` — business workspaces (tenant root).
- `memberships` — user<->organisation join with role.
- `departments` — departments within an organisation.
- `contact_requests` — public contact form submissions.

2. Security
- All tables RLS-enabled.
- Tenant isolation via membership EXISTS predicates.
- profiles: self read/update/insert.
- contact_requests: public insert, authenticated read.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  industry text,
  country text,
  size_band text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memberships (
  m_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner','admin','manager','staff','consultant')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, organisation_id)
);

CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contact_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name text NOT NULL,
  contact_person text NOT NULL,
  email text NOT NULL,
  phone text,
  industry text,
  business_size text,
  current_software text,
  challenges text,
  preferred_contact text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on all
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_requests ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT SELECT, UPDATE, INSERT ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON organisations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON memberships TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON departments TO authenticated;
GRANT SELECT, INSERT ON contact_requests TO anon, authenticated;

-- profiles policies
DROP POLICY IF EXISTS "profiles_select_self" ON profiles;
CREATE POLICY "profiles_select_self" ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_update_self" ON profiles;
CREATE POLICY "profiles_update_self" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_insert_self" ON profiles;
CREATE POLICY "profiles_insert_self" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- organisations policies
DROP POLICY IF EXISTS "orgs_select_member" ON organisations;
CREATE POLICY "orgs_select_member" ON organisations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = organisations.id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "orgs_insert_owner" ON organisations;
CREATE POLICY "orgs_insert_owner" ON organisations FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "orgs_update_member" ON organisations;
CREATE POLICY "orgs_update_member" ON organisations FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = organisations.id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = organisations.id AND m.user_id = auth.uid()));

-- memberships policies
DROP POLICY IF EXISTS "mship_select_member" ON memberships;
CREATE POLICY "mship_select_member" ON memberships FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m2 WHERE m2.organisation_id = memberships.organisation_id AND m2.user_id = auth.uid()));
DROP POLICY IF EXISTS "mship_insert_self" ON memberships;
CREATE POLICY "mship_insert_self" ON memberships FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "mship_update_owner" ON memberships;
CREATE POLICY "mship_update_owner" ON memberships FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships o WHERE o.organisation_id = memberships.organisation_id AND o.user_id = auth.uid() AND o.role = 'owner'))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships o WHERE o.organisation_id = memberships.organisation_id AND o.user_id = auth.uid() AND o.role = 'owner'));
DROP POLICY IF EXISTS "mship_delete_owner" ON memberships;
CREATE POLICY "mship_delete_owner" ON memberships FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships o WHERE o.organisation_id = memberships.organisation_id AND o.user_id = auth.uid() AND o.role = 'owner'));

-- departments policies
DROP POLICY IF EXISTS "dept_select_member" ON departments;
CREATE POLICY "dept_select_member" ON departments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = departments.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "dept_write_admin" ON departments;
CREATE POLICY "dept_write_admin" ON departments FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = departments.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "dept_update_admin" ON departments;
CREATE POLICY "dept_update_admin" ON departments FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = departments.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = departments.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "dept_delete_admin" ON departments;
CREATE POLICY "dept_delete_admin" ON departments FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = departments.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));

-- contact_requests policies
DROP POLICY IF EXISTS "contact_insert_public" ON contact_requests;
CREATE POLICY "contact_insert_public" ON contact_requests FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "contact_select_auth" ON contact_requests;
CREATE POLICY "contact_select_auth" ON contact_requests FOR SELECT TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_memberships_user ON memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_memberships_org ON memberships(organisation_id);
CREATE INDEX IF NOT EXISTS idx_departments_org ON departments(organisation_id);
