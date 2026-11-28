/*
# Agent execution engine, approvals, corrections, feedback, notifications, audit logs, reports

1. New Tables
- `agent_tasks` — a single agent execution unit (input, plan, status, result).
- `agent_execution_logs` — per-step log lines for an agent task.
- `approval_requests` — pending human approval items linked to agent tasks or recommendations.
- `corrections` — human corrections of AI output (structured feedback).
- `feedback_records` — general feedback submitted by staff.
- `notifications` — in-app notifications per user.
- `audit_logs` — tamper-evident audit records (insert-only for non-owners).
- `reports` — generated report metadata.

2. Security
- All RLS-enabled. Member read on org-scoped tables.
- audit_logs: members read; authenticated insert (server records); no update/delete (policy omits).
- notifications: per-user read/update/delete.
*/

CREATE TABLE IF NOT EXISTS agent_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  automation_id uuid REFERENCES automations(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft',
  input jsonb,
  plan jsonb,
  result jsonb,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS agent_execution_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_task_id uuid NOT NULL REFERENCES agent_tasks(id) ON DELETE CASCADE,
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  step_name text NOT NULL,
  status text NOT NULL,
  detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS approval_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  agent_task_id uuid REFERENCES agent_tasks(id) ON DELETE CASCADE,
  recommendation_id uuid REFERENCES recommendations(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  payload jsonb,
  status text NOT NULL DEFAULT 'awaiting_approval',
  decision_reason text,
  decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS corrections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  target_type text NOT NULL,
  target_id uuid,
  field text,
  original_value text,
  corrected_value text,
  explanation text,
  status text NOT NULL DEFAULT 'submitted',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  category text,
  message text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id uuid REFERENCES organisations(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  type text,
  link text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_kind text NOT NULL DEFAULT 'user',
  action text NOT NULL,
  target_type text,
  target_id uuid,
  workflow_id uuid,
  result text,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  title text NOT NULL,
  type text NOT NULL,
  summary text,
  content jsonb,
  generated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE agent_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_execution_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON agent_tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON agent_execution_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON approval_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON corrections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON feedback_records TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO authenticated;
GRANT SELECT, INSERT ON audit_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON reports TO authenticated;

-- helper predicate reused: member of org
-- agent_tasks
DROP POLICY IF EXISTS "at_read" ON agent_tasks;
CREATE POLICY "at_read" ON agent_tasks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = agent_tasks.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "at_write" ON agent_tasks;
CREATE POLICY "at_write" ON agent_tasks FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = agent_tasks.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "at_update" ON agent_tasks;
CREATE POLICY "at_update" ON agent_tasks FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = agent_tasks.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = agent_tasks.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "at_delete" ON agent_tasks;
CREATE POLICY "at_delete" ON agent_tasks FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = agent_tasks.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- agent_execution_logs
DROP POLICY IF EXISTS "ael_read" ON agent_execution_logs;
CREATE POLICY "ael_read" ON agent_execution_logs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = agent_execution_logs.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ael_write" ON agent_execution_logs;
CREATE POLICY "ael_write" ON agent_execution_logs FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = agent_execution_logs.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ael_delete" ON agent_execution_logs;
CREATE POLICY "ael_delete" ON agent_execution_logs FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = agent_execution_logs.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- approval_requests
DROP POLICY IF EXISTS "ar_read" ON approval_requests;
CREATE POLICY "ar_read" ON approval_requests FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_requests.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ar_write" ON approval_requests;
CREATE POLICY "ar_write" ON approval_requests FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_requests.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ar_update" ON approval_requests;
CREATE POLICY "ar_update" ON approval_requests FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_requests.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_requests.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ar_delete" ON approval_requests;
CREATE POLICY "ar_delete" ON approval_requests FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = approval_requests.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- corrections
DROP POLICY IF EXISTS "corr_read" ON corrections;
CREATE POLICY "corr_read" ON corrections FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = corrections.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "corr_write" ON corrections;
CREATE POLICY "corr_write" ON corrections FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = corrections.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "corr_update" ON corrections;
CREATE POLICY "corr_update" ON corrections FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = corrections.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = corrections.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "corr_delete" ON corrections;
CREATE POLICY "corr_delete" ON corrections FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = corrections.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- feedback_records
DROP POLICY IF EXISTS "fb_read" ON feedback_records;
CREATE POLICY "fb_read" ON feedback_records FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = feedback_records.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "fb_write" ON feedback_records;
CREATE POLICY "fb_write" ON feedback_records FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = feedback_records.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "fb_delete" ON feedback_records;
CREATE POLICY "fb_delete" ON feedback_records FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = feedback_records.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));

-- notifications (per-user)
DROP POLICY IF EXISTS "notif_read" ON notifications;
CREATE POLICY "notif_read" ON notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "notif_insert" ON notifications;
CREATE POLICY "notif_insert" ON notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "notif_update" ON notifications;
CREATE POLICY "notif_update" ON notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "notif_delete" ON notifications;
CREATE POLICY "notif_delete" ON notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- audit_logs (insert + read only, no update/delete granted)
DROP POLICY IF EXISTS "audit_read" ON audit_logs;
CREATE POLICY "audit_read" ON audit_logs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = audit_logs.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "audit_insert" ON audit_logs;
CREATE POLICY "audit_insert" ON audit_logs FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = audit_logs.organisation_id AND m.user_id = auth.uid()));

-- reports
DROP POLICY IF EXISTS "rep_read" ON reports;
CREATE POLICY "rep_read" ON reports FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = reports.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "rep_write" ON reports;
CREATE POLICY "rep_write" ON reports FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = reports.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "rep_update" ON reports;
CREATE POLICY "rep_update" ON reports FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = reports.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = reports.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin','consultant')));
DROP POLICY IF EXISTS "rep_delete" ON reports;
CREATE POLICY "rep_delete" ON reports FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = reports.organisation_id AND m.user_id = auth.uid() AND m.role IN ('owner','admin')));

CREATE INDEX IF NOT EXISTS idx_at_org ON agent_tasks(organisation_id);
CREATE INDEX IF NOT EXISTS idx_ael_task ON agent_execution_logs(agent_task_id);
CREATE INDEX IF NOT EXISTS idx_ar_org ON approval_requests(organisation_id);
CREATE INDEX IF NOT EXISTS idx_corr_org ON corrections(organisation_id);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_org ON audit_logs(organisation_id);
CREATE INDEX IF NOT EXISTS idx_rep_org ON reports(organisation_id);
