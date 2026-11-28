import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Check, X, ArrowRight, Loader2, MessageSquare } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan, logAudit, notifyOrg } from "../../lib/actions";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";
import { finalizeApprovedOrder } from "../../lib/agent";
import { useIsDemoOrg } from "../../lib/demo";
import { Card, PageHeader, EmptyState, StatusBadge, Modal } from "../../components/ui";
import { formatDateTime } from "../../lib/utils";

export default function ApprovalsPage() {
  const orgId = useOrgId();
  const can = useCan();
  const { user } = useAuth();
  const toast = useToast();
  const isDemo = useIsDemoOrg();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [commentOpen, setCommentOpen] = useState<string | null>(null);
  const [comment, setComment] = useState("");

  const load = async () => {
    if (!orgId) return;
    setLoading(true);
    const { data } = await supabase
      .from("approval_requests")
      .select("*")
      .eq("organisation_id", orgId)
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [orgId]);

  const approve = async (item: any) => {
    if (!orgId || !user || !can.canApprove) return;
    setActing(item.id);
    try {
      // Mark approval approved
      await supabase.from("approval_requests").update({
        status: "approved",
        decided_by: user.id,
        decided_at: new Date().toISOString(),
      }).eq("id", item.id);

      // Finalize the order via the agent
      const result = await finalizeApprovedOrder({
        organisation_id: orgId,
        task_id: item.agent_task_id,
        approval_id: item.id,
        actor_id: user.id,
      });

      await logAudit({ organisation_id: orgId, actor_id: user.id, action: "approve_action", target_type: "approval_request", target_id: item.id, result: "approved", metadata: { agent_result: result.status } });
      await notifyOrg(orgId, { title: "Action approved", body: item.title, type: "approval", link: `/app/automations` });

      if (result.status === "completed") {
        toast({
          title: isDemo ? "Approved & simulated run completed" : "Approved & executed",
          description: isDemo ? "Order recorded in the sandbox and inventory adjusted — sample data only." : "Order recorded and inventory updated.",
          variant: "success",
        });
      } else {
        toast({ title: "Approved, but execution had issues", description: result.error ?? result.status, variant: "error" });
      }
      load();
    } catch (err) {
      toast({ title: "Approval failed", description: (err as Error).message, variant: "error" });
    } finally {
      setActing(null);
    }
  };

  const reject = async (item: any, reason?: string) => {
    if (!orgId || !user || !can.canApprove) return;
    setActing(item.id);
    await supabase.from("approval_requests").update({
      status: "rejected",
      decided_by: user.id,
      decided_at: new Date().toISOString(),
      decision_reason: reason ?? null,
    }).eq("id", item.id);
    // Mark the agent task as cancelled
    if (item.agent_task_id) {
      await supabase.from("agent_tasks").update({ status: "cancelled", completed_at: new Date().toISOString() }).eq("id", item.agent_task_id);
    }
    await logAudit({ organisation_id: orgId, actor_id: user.id, action: "reject_action", target_type: "approval_request", target_id: item.id, result: "rejected", metadata: { reason } });
    await notifyOrg(orgId, { title: "Action rejected", body: item.title, type: "approval", link: `/app/approvals` });
    toast({ title: "Action rejected" });
    setActing(null);
    setCommentOpen(null);
    setComment("");
    load();
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  const pending = items.filter((i) => i.status === "awaiting_approval");
  const decided = items.filter((i) => i.status !== "awaiting_approval");

  return (
    <div>
      <PageHeader title="Approvals" description="Review and decide on AI-proposed actions before they execute." />

      {!can.canApprove && (
        <Card className="mb-4 text-sm text-muted-foreground">Your role cannot approve or reject actions. Only owners, admins and managers can.</Card>
      )}

      {items.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No approval requests" description="When the AI agent prepares an action that requires approval, it will appear here." />
      ) : (
        <div className="space-y-6">
          {pending.length > 0 && (
            <div>
              <h2 className="font-medium mb-3">Pending ({pending.length})</h2>
              <div className="space-y-3">
                {pending.map((item) => (
                  <Card key={item.id}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{item.title}</span>
                          <StatusBadge status={item.status} />
                          {isDemo && <span className="badge-muted">simulated action</span>}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                        {item.payload && (
                          <div className="mt-3 text-sm bg-muted/40 rounded-md p-3">
                            <div className="text-xs text-muted-foreground uppercase mb-1">Action payload</div>
                            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1">
                              {Object.entries(item.payload).filter(([k]) => k !== "lines").map(([k, v]) => (
                                <div key={k} className="text-xs"><span className="text-muted-foreground">{k}:</span> {String(v)}</div>
                              ))}
                            </div>
                            {item.payload.lines && (
                              <div className="mt-2">
                                <div className="text-xs text-muted-foreground mb-1">Lines:</div>
                                {(item.payload.lines as any[]).map((l, i) => (
                                  <div key={i} className="text-xs">{l.sku} × {l.quantity} @ ₦{Number(l.unit_price || 0).toLocaleString()}</div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="text-xs text-muted-foreground mt-2">{formatDateTime(item.created_at)}</div>
                      </div>
                      {can.canApprove && (
                        <div className="flex flex-col gap-2 shrink-0">
                          <button className="btn-primary btn-sm" onClick={() => approve(item)} disabled={acting === item.id}>
                            {acting === item.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Approve
                          </button>
                          <button className="btn-outline btn-sm" onClick={() => { setCommentOpen(item.id); setComment(""); }} disabled={acting === item.id}>
                            <X className="w-3 h-3" /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {decided.length > 0 && (
            <div>
              <h2 className="font-medium mb-3 text-muted-foreground">History</h2>
              <div className="space-y-2">
                {decided.map((item) => (
                  <div key={item.id} className="card p-3 flex items-center justify-between text-sm">
                    <div className="min-w-0">
                      <div className="truncate">{item.title}</div>
                      <div className="text-xs text-muted-foreground">{formatDateTime(item.decided_at || item.created_at)}{item.decision_reason ? ` · ${item.decision_reason}` : ""}</div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal open={!!commentOpen} onClose={() => setCommentOpen(null)} title="Reject action" size="sm">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Add an optional reason for rejecting this action.</p>
          <textarea className="textarea" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Reason for rejection…" />
          <div className="flex gap-2 justify-end">
            <button className="btn-outline btn-sm" onClick={() => setCommentOpen(null)}>Cancel</button>
            <button className="btn-primary btn-sm" onClick={() => commentOpen && reject(items.find((i) => i.id === commentOpen)!, comment)}>Confirm reject</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
