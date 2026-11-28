/*
# Business profile, systems, integrations, uploaded documents

1. New Tables
- `business_profiles` — detailed operational info collected during onboarding.
- `business_systems` — existing software/apps a business uses.
- `integrations` — connection records (simulated or real) with status and scope.
- `documents` — uploaded file metadata.

2. Security
- All RLS-enabled, gated to org members.
- Read for any member; write for owner/admin/consultant; delete owner/admin.
*/

CREATE TABLE IF NOT EXISTS business_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  industry text,
  location text,
  business_size text,
  employee_count int,
  main_products text,
  departments jsonb,
  operational_info jsonb,
  process_description text,
  status text NOT NULL DEFAULT 'in_progress',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS business_systems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text,
  purpose text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  application_name text NOT NULL,
  category text,
  connection_status text NOT NULL DEFAULT 'available',
  is_simulated boolean NOT NULL DEFAULT true,
  data_permissions jsonb,
  available_actions jsonb,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  file_type text,
  size_bytes bigint,
  storage_path text,
  description text,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_systems ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON business_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON business_systems TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON integrations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO authenticated;

-- business_profiles
DROP POLICY IF EXISTS "bp_read" ON business_profiles;
CREATE POLICY "bp_read" ON business_profiles FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_profiles.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "bp_insert" ON business_profiles;
CREATE POLICY "bp_insert" ON business_profiles FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_profiles.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "bp_update" ON business_profiles;
CREATE POLICY "bp_update" ON business_profiles FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_profiles.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_profiles.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "bp_delete" ON business_profiles;
CREATE POLICY "bp_delete" ON business_profiles FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_profiles.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));

-- business_systems
DROP POLICY IF EXISTS "bs_read" ON business_systems;
CREATE POLICY "bs_read" ON business_systems FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_systems.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "bs_insert" ON business_systems;
CREATE POLICY "bs_insert" ON business_systems FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_systems.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "bs_update" ON business_systems;
CREATE POLICY "bs_update" ON business_systems FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_systems.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_systems.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "bs_delete" ON business_systems;
CREATE POLICY "bs_delete" ON business_systems FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = business_systems.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));

-- integrations
DROP POLICY IF EXISTS "int_read" ON integrations;
CREATE POLICY "int_read" ON integrations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = integrations.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "int_insert" ON integrations;
CREATE POLICY "int_insert" ON integrations FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = integrations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "int_update" ON integrations;
CREATE POLICY "int_update" ON integrations FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = integrations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = integrations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "int_delete" ON integrations;
CREATE POLICY "int_delete" ON integrations FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = integrations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));

-- documents
DROP POLICY IF EXISTS "doc_read" ON documents;
CREATE POLICY "doc_read" ON documents FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = documents.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "doc_insert" ON documents;
CREATE POLICY "doc_insert" ON documents FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = documents.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "doc_update" ON documents;
CREATE POLICY "doc_update" ON documents FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = documents.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = documents.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "doc_delete" ON documents;
CREATE POLICY "doc_delete" ON documents FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = documents.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));

CREATE INDEX IF NOT EXISTS idx_bp_org ON business_profiles(organisation_id);
CREATE INDEX IF NOT EXISTS idx_bs_org ON business_systems(organisation_id);
CREATE INDEX IF NOT EXISTS idx_int_org ON integrations(organisation_id);
CREATE INDEX IF NOT EXISTS idx_doc_org ON documents(organisation_id);
