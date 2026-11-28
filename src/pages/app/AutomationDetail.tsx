import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bot, Play, Loader2, ArrowRight, CheckCircle2, XCircle, Clock, AlertTriangle } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan, logAudit } from "../../lib/actions";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";
import { runOrderProcessingAgent } from "../../lib/agent";
import { useIsDemoOrg } from "../../lib/demo";
import { Card, PageHeader, EmptyState, StatusBadge, Modal } from "../../components/ui";
import { formatDateTime } from "../../lib/utils";

export default function AutomationDetailPage() {
  const { id } = useParams();
  const orgId = useOrgId();
  const can = useCan();
  const { user } = useAuth();
  const toast = useToast();
  const isDemo = useIsDemoOrg();
  const [auto, setAuto] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [runOpen, setRunOpen] = useState(false);

  const load = async () => {
    if (!id || !orgId) return;
    setLoading(true);
    const [{ data: a }, { data: t }, { data: o }] = await Promise.all([
      supabase.from("automations").select("*").eq("id", id).eq("organisation_id", orgId).maybeSingle(),
      supabase.from("agent_tasks").select("*").eq("automation_id", id).order("created_at", { ascending: false }),
      supabase.from("orders").select("id, order_ref, status, customer:customers(name)").eq("organisation_id", orgId).order("created_at", { ascending: false }),
    ]);
    setAuto(a);
    setTasks(t ?? []);
    setOrders((o ?? []).filter((x) => x.status === "pending"));
    setLoading(false);
  };

  useEffect(() => { load(); }, [id, orgId]);

  const runAgent = async (orderId: string) => {
    if (!orgId || !user || !auto) return;
    setRunning(true);
    try {
      const result = await runOrderProcessingAgent({
        organisation_id: orgId,
        automation_id: auto.id,
        order_id: orderId,
        actor_id: user.id,
      });
      await logAudit({ organisation_id: orgId, actor_id: user.id, action: "run_automation", target_type: "automation", target_id: auto.id, metadata: { result: result.status } });
      if (result.status === "requires_intervention") {
        toast({ title: isDemo ? "Simulated agent paused for approval" : "Agent paused for approval", description: isDemo ? "Sandbox execution only — the action is in the Approvals centre." : "The action is in the Approvals centre.", variant: "success" });
      } else if (result.status === "completed") {
        toast({ title: isDemo ? "Simulated agent completed" : "Agent completed", variant: "success" });
      } else {
        toast({ title: "Agent failed", description: result.error ?? "Unknown error", variant: "error" });
      }
      setRunOpen(false);
      load();
    } catch (err) {
      toast({ title: "Agent failed", description: (err as Error).message, variant: "error" });
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;
  if (!auto) return <EmptyState icon={Bot} title="Automation not found" />;

  return (
    <div>
      <PageHeader
        title={auto.name}
        description={auto.description}
        actions={can.canManage && auto.status === "active" && (
          <button className="btn-primary btn-sm" onClick={() => setRunOpen(true)}><Play className="w-4 h-4" /> Run agent</button>
        )}
      />

      <div className="flex items-center gap-2 mb-6">
        <StatusBadge status={auto.status} />
        <span className="text-xs text-muted-foreground">Success: {auto.success_count} · Failed: {auto.failure_count}</span>
        <span className="text-xs text-muted-foreground">Last run: {auto.last_run_at ? formatDateTime(auto.last_run_at) : "—"}</span>
      </div>

      <Card className="mb-6">
        <div className="font-medium mb-3">Configuration</div>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs text-muted-foreground uppercase">Approval required</div>
            <div className="mt-0.5">{auto.config?.requires_approval ? "Yes — before recording the order" : "No"}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground uppercase">Forbidden actions</div>
            <div className="mt-0.5 flex flex-wrap gap-1">
              {(auto.config?.forbidden_actions ?? []).map((f: string) => <span key={f} className="badge-error">{f.replace(/_/g, " ")}</span>)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground uppercase">AI tasks</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {(auto.config?.ai_tasks ?? []).map((t: string) => <span key={t} className="badge-primary">{t.replace(/_/g, " ")}</span>)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground uppercase">Triggers</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {(auto.config?.triggers ?? []).map((t: string) => <span key={t} className="badge-muted">{t.replace(/_/g, " ")}</span>)}
            </div>
          </div>
        </div>
      </Card>

      <h2 className="text-lg font-semibold mb-3">Execution history</h2>
      {tasks.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted-foreground">No executions yet. Run the agent to process an order.</div>
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => (
            <Card key={t.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <TaskIcon status={t.status} />
                    <span className="font-medium text-sm">{t.id.slice(0, 8)}</span>
                    <StatusBadge status={t.status} />
                    {isDemo && <span className="badge-muted">simulated run</span>}
                  </div>
                  {t.error && <div className="text-sm text-error mt-1">{t.error}</div>}
                  {t.result && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {t.result.order_ref ? `Order: ${t.result.order_ref} · ` : ""}
                      {t.result.total ? `₦${Number(t.result.total).toLocaleString()}` : ""}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">{formatDateTime(t.created_at)}</div>
                </div>
                <Link to="/app/monitoring" className="text-xs text-primary hover:underline shrink-0">View logs</Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={runOpen} onClose={() => setRunOpen(false)} title="Run Order Processing Assistant">
        <p className="text-sm text-muted-foreground mb-4">
          Select a pending order for the agent to process. The agent will validate
          the customer, check inventory, prepare an invoice, then request approval
          before recording the order.
          {isDemo && " In Demo Mode this is a sandbox simulation — the order, invoice and inventory changes exist only inside this workspace."}
        </p>
        {orders.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center py-6">
            No pending orders available. Create an order on the Business data page, or load demo data.
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto scrollbar-thin">
            {orders.map((o) => (
              <button key={o.id} onClick={() => runAgent(o.id)} disabled={running} className="card p-3 w-full text-left hover:ring-1 hover:ring-primary/40 transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-sm">{o.order_ref}</div>
                    <div className="text-xs text-muted-foreground">{o.customer?.name ?? "Unknown customer"} · {o.status}</div>
                  </div>
                  {running ? <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" /> : <Play className="w-4 h-4 text-primary" />}
                </div>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

function TaskIcon({ status }: { status: string }) {
  if (status === "completed") return <CheckCircle2 className="w-4 h-4 text-success" />;
  if (status === "failed") return <XCircle className="w-4 h-4 text-error" />;
  if (status === "executing") return <Loader2 className="w-4 h-4 text-primary animate-spin" />;
  if (status === "requires_intervention") return <AlertTriangle className="w-4 h-4 text-warning" />;
  if (status === "cancelled") return <XCircle className="w-4 h-4 text-muted-foreground" />;
  return <Clock className="w-4 h-4 text-muted-foreground" />;
}
