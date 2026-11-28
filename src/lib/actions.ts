import { supabase } from "./supabase";
import { useOrg } from "./org-context";
import { useAuth } from "./auth";

export function useOrgId() {
  return useOrg().activeOrgId;
}

export async function logAudit(params: {
  organisation_id: string;
  actor_id?: string | null;
  actor_kind?: string;
  action: string;
  target_type?: string;
  target_id?: string;
  workflow_id?: string;
  result?: string;
  metadata?: Record<string, unknown>;
}) {
  await supabase.from("audit_logs").insert({
    organisation_id: params.organisation_id,
    actor_id: params.actor_id ?? null,
    actor_kind: params.actor_kind ?? "user",
    action: params.action,
    target_type: params.target_type ?? null,
    target_id: params.target_id ?? null,
    workflow_id: params.workflow_id ?? null,
    result: params.result ?? null,
    metadata: params.metadata ?? null,
  });
}

export async function notifyOrg(orgId: string, params: { title: string; body?: string; type?: string; link?: string; userIds?: string[] }) {
  // Find all members of org
  const { data: members } = await supabase
    .from("memberships")
    .select("user_id")
    .eq("organisation_id", orgId);
  const userIds = params.userIds ?? (members ?? []).map((m: { user_id: string }) => m.user_id);
  if (userIds.length === 0) return;
  const rows = userIds.map((user_id) => ({
    user_id,
    organisation_id: orgId,
    title: params.title,
    body: params.body ?? null,
    type: params.type ?? null,
    link: params.link ?? null,
  }));
  await supabase.from("notifications").insert(rows);
}

export function useCan() {
  const { activeRole } = useOrg();
  const { user } = useAuth();
  return {
    canManage: activeRole === "owner" || activeRole === "admin" || activeRole === "consultant",
    canApprove: activeRole === "owner" || activeRole === "admin" || activeRole === "manager",
    isOwner: activeRole === "owner",
    role: activeRole,
    userId: user?.id ?? null,
  };
}
