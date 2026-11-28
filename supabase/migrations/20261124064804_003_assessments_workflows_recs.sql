/*
# Assessments, workflows, findings, recommendations, automations

1. New Tables
- `assessments` — an AI business analysis run for an org (status, summary, metadata).
- `findings` — structured inefficiencies identified by AI per assessment (12-field structure).
- `workflows` — a workflow definition for an org (name, source manual/ai, version).
- `workflow_steps` — ordered steps in a workflow (dept, role, inputs, outputs, automated, bottleneck).
- `bottlenecks` — bottlenecks tied to workflow steps.
- `recommendations` — AI automation proposals (full 13-field structure) with status.
- `automations` — an automation definition built from an approved recommendation (status, config).
- `approval_policies` — per-org policy controlling what needs approval / is forbidden.

2. Security
- All RLS-enabled, member read, admin/consultant write (owner for delete).
*/

CREATE TABLE IF NOT EXISTS assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  summary text,
  ai_metadata jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  assessment_id uuid REFERENCES assessments(id) ON DELETE CASCADE,
  title text NOT NULL,
  department text,
  existing_process text,
  problem text,
  evidence text,
  inefficiency_reason text,
  proposed_improvement text,
  suggested_automation text,
  expected_benefits text,
  complexity text,
  risks text,
  confidence text,
  status text NOT NULL DEFAULT 'possible',
  validated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  source text NOT NULL DEFAULT 'manual',
  version int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workflow_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  step_order int NOT NULL,
  name text NOT NULL,
  department text,
  role text,
  inputs text,
  outputs text,
  current_software text,
  is_automated boolean NOT NULL DEFAULT false,
  requires_approval boolean NOT NULL DEFAULT false,
  is_bottleneck boolean NOT NULL DEFAULT false,
  notes text
);

CREATE TABLE IF NOT EXISTS bottlenecks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  workflow_step_id uuid REFERENCES workflow_steps(id) ON DELETE CASCADE,
  description text,
  severity text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  assessment_id uuid REFERENCES assessments(id) ON DELETE SET NULL,
  name text NOT NULL,
  problem text,
  current_workflow text,
  proposed_workflow text,
  ai_tasks jsonb,
  applications jsonb,
  data_required jsonb,
  triggers jsonb,
  expected_result text,
  approval_required boolean NOT NULL DEFAULT true,
  risks jsonb,
  failure_conditions jsonb,
  estimated_time_savings text,
  complexity text,
  status text NOT NULL DEFAULT 'proposed',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS automations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  recommendation_id uuid REFERENCES recommendations(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  config jsonb,
  status text NOT NULL DEFAULT 'draft',
  last_run_at timestamptz,
  success_count int NOT NULL DEFAULT 0,
  failure_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS approval_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  requires_approval_actions jsonb,
  auto_actions jsonb,
  forbidden_actions jsonb,
  financial_limit numeric,
  required_roles jsonb,
  escalation_rules jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE bottlenecks ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_policies ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON assessments, findings, workflows, workflow_steps, bottlenecks, recommendations, automations, approval_policies TO authenticated;

-- assessments
DROP POLICY IF EXISTS "asmt_read" ON assessments;
CREATE POLICY "asmt_read" ON assessments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = assessments.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "asmt_write" ON assessments;
CREATE POLICY "asmt_write" ON assessments FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = assessments.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant','manager')));
DROP POLICY IF EXISTS "asmt_update" ON assessments;
CREATE POLICY "asmt_update" ON assessments FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = assessments.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant','manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = assessments.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant','manager')));

-- findings
DROP POLICY IF EXISTS "find_read" ON findings;
CREATE POLICY "find_read" ON findings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = findings.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "find_write" ON findings;
CREATE POLICY "find_write" ON findings FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = findings.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant','manager')));
DROP POLICY IF EXISTS "find_update" ON findings;
CREATE POLICY "find_update" ON findings FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = findings.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = findings.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "find_delete" ON findings;
CREATE POLICY "find_delete" ON findings FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = findings.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- workflows
DROP POLICY IF EXISTS "wf_read" ON workflows;
CREATE POLICY "wf_read" ON workflows FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflows.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "wf_write" ON workflows;
CREATE POLICY "wf_write" ON workflows FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflows.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "wf_update" ON workflows;
CREATE POLICY "wf_update" ON workflows FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflows.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflows.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "wf_delete" ON workflows;
CREATE POLICY "wf_delete" ON workflows FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflows.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));

-- workflow_steps
DROP POLICY IF EXISTS "wfs_read" ON workflow_steps;
CREATE POLICY "wfs_read" ON workflow_steps FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflow_steps.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "wfs_write" ON workflow_steps;
CREATE POLICY "wfs_write" ON workflow_steps FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflow_steps.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant','manager')));
DROP POLICY IF EXISTS "wfs_update" ON workflow_steps;
CREATE POLICY "wfs_update" ON workflow_steps FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflow_steps.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant','manager')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflow_steps.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant','manager')));
DROP POLICY IF EXISTS "wfs_delete" ON workflow_steps;
CREATE POLICY "wfs_delete" ON workflow_steps FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = workflow_steps.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- bottlenecks
DROP POLICY IF EXISTS "bn_read" ON bottlenecks;
CREATE POLICY "bn_read" ON bottlenecks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = bottlenecks.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "bn_write" ON bottlenecks;
CREATE POLICY "bn_write" ON bottlenecks FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = bottlenecks.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "bn_update" ON bottlenecks;
CREATE POLICY "bn_update" ON bottlenecks FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = bottlenecks.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = bottlenecks.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "bn_delete" ON bottlenecks;
CREATE POLICY "bn_delete" ON bottlenecks FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = bottlenecks.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- recommendations
DROP POLICY IF EXISTS "rec_read" ON recommendations;
CREATE POLICY "rec_read" ON recommendations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = recommendations.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "rec_write" ON recommendations;
CREATE POLICY "rec_write" ON recommendations FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = recommendations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "rec_update" ON recommendations;
CREATE POLICY "rec_update" ON recommendations FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = recommendations.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = recommendations.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "rec_delete" ON recommendations;
CREATE POLICY "rec_delete" ON recommendations FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = recommendations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- automations
DROP POLICY IF EXISTS "auto_read" ON automations;
CREATE POLICY "auto_read" ON automations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = automations.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "auto_write" ON automations;
CREATE POLICY "auto_write" ON automations FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = automations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "auto_update" ON automations;
CREATE POLICY "auto_update" ON automations FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = automations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = automations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "auto_delete" ON automations;
CREATE POLICY "auto_delete" ON automations FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = automations.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));

-- approval_policies
DROP POLICY IF EXISTS "ap_read" ON approval_policies;
CREATE POLICY "ap_read" ON approval_policies FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_policies.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ap_write" ON approval_policies;
CREATE POLICY "ap_write" ON approval_policies FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_policies.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));
DROP POLICY IF EXISTS "ap_update" ON approval_policies;
CREATE POLICY "ap_update" ON approval_policies FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_policies.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_policies.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));
DROP POLICY IF EXISTS "ap_delete" ON approval_policies;
CREATE POLICY "ap_delete" ON approval_policies FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_policies.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner')));

CREATE INDEX IF NOT EXISTS idx_asmt_org ON assessments(organisation_id);
CREATE INDEX IF NOT EXISTS idx_find_org ON findings(organisation_id);
CREATE INDEX IF NOT EXISTS idx_wf_org ON workflows(organisation_id);
CREATE INDEX IF NOT EXISTS idx_wfs_wf ON workflow_steps(workflow_id);
CREATE INDEX IF NOT EXISTS idx_rec_org ON recommendations(organisation_id);
CREATE INDEX IF NOT EXISTS idx_auto_org ON automations(organisation_id);
