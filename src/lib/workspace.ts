import { supabase } from "./supabase";
import { createDemoWorkspace } from "./demo";

/**
 * Returns the current user's workspace id, resolving it server-side rather than
 * trusting a possibly stale client-side list. Creates (idempotently) a workspace
 * if the user has none. Returns null when there is no authenticated session.
 */
export async function ensureWorkspaceId(): Promise<string | null> {
  const { data: authUser } = await supabase.auth.getUser();
  if (!authUser.user) return null;

  const { data: existing, error: selectError } = await supabase
    .from("memberships")
    .select("organisation_id")
    .eq("user_id", authUser.user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (selectError) throw selectError;
  if (existing?.organisation_id) return existing.organisation_id;

  const { data: created, error: createError } = await supabase.rpc("ensure_user_workspace", {
    p_name: "My Workspace",
  });
  if (createError) throw createError;
  return (created as string | null) ?? null;
}

export { createDemoWorkspace };
