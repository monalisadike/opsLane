import { useEffect, useState } from "react";
import { Activity, CheckCircle2, XCircle, AlertTriangle, Clock, Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId } from "../../lib/actions";
import { Card, PageHeader, EmptyState, StatusBadge } from "../../components/ui";
import { formatDateTime } from "../../lib/utils";

export default function MonitoringPage() {
  const orgId = useOrgId();
  const [tasks, setTasks] = useState<any[]>([]);
  const [logs, setLogs] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    if (!orgId) return;
    setLoading(true);
    const { data } = await supabase
      .from("agent_tasks")
      .select("*, automation:automations(name)")
      .eq("organisation_id", orgId)
      .order("created_at", { ascending: false })
      .limit(30);
    setTasks(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [orgId]);

  const toggle = async (taskId: string) => {
    if (expanded === taskId) { setExpanded(null); return; }
    setExpanded(taskId);
    if (!logs[taskId]) {
      const { data } = await supabase
        .from("agent_execution_logs")
        .select("*")
        .eq("agent_task_id", taskId)
        .order("created_at", { ascending: true });
      setLogs((p) => ({ ...p, [taskId]: data ?? [] }));
    }
  };

  const stats = {
    active: tasks.filter((t) => t.status === "executing").length,
    completed: tasks.filter((t) => t.status === "completed").length,
    failed: tasks.filter((t) => t.status === "failed").length,
    intervention: tasks.filter((t) => t.status === "requires_intervention").length,
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  return (
    <div>
      <PageHeader title="Monitoring" description="Live view of agent executions, statuses and step-by-step logs." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <MiniStat icon={Loader2} label="Active" value={stats.active} tone="primary" />
        <MiniStat icon={CheckCircle2} label="Completed" value={stats.completed} tone="success" />
        <MiniStat icon={XCircle} label="Failed" value={stats.failed} tone="error" />
        <MiniStat icon={AlertTriangle} label="Needs intervention" value={stats.intervention} tone="warning" />
      </div>

      {tasks.length === 0 ? (
        <EmptyState icon={Activity} title="No agent activity" description="Run an automation to see execution logs here." />
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => (
            <Card key={t.id} className="p-0 overflow-hidden">
              <button onClick={() => toggle(t.id)} className="w-full p-4 flex items-center justify-between text-left hover:bg-muted/20 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <TaskIcon status={t.status} />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{t.automation?.name ?? "Agent task"} · {t.id.slice(0, 8)}</div>
                    <div className="text-xs text-muted-foreground">{formatDateTime(t.created_at)}{t.error ? ` · ${t.error}` : ""}</div>
                  </div>
                </div>
                <StatusBadge status={t.status} />
              </button>
              {expanded === t.id && logs[t.id] && (
                <div className="border-t border-border p-4 bg-muted/10">
                  <div className="text-xs font-medium text-muted-foreground uppercase mb-2">Execution log</div>
                  <div className="space-y-2">
                    {logs[t.id].length === 0 ? (
                      <div className="text-sm text-muted-foreground">No logs recorded.</div>
                    ) : logs[t.id].map((log) => (
                      <div key={log.id} className="flex items-start gap-3 text-sm">
                        <LogIcon status={log.status} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs">{log.step_name}</span>
                            <span className={`badge ${log.status === "done" ? "badge-success" : log.status === "failed" ? "badge-error" : log.status === "awaiting_approval" ? "badge-warning" : "badge-primary"}`}>{log.status.replace(/_/g, " ")}</span>
                          </div>
                          {log.detail && (
                            <pre className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap font-mono bg-card rounded p-2 border border-border max-h-40 overflow-y-auto scrollbar-thin">
                              {JSON.stringify(log.detail, null, 2)}
                            </pre>
                          )}
                          <div className="text-xs text-muted-foreground mt-0.5">{formatDateTime(log.created_at)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function MiniStat({ icon: Icon, label, value, tone }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; tone: "primary" | "success" | "error" | "warning" }) {
  const cls = tone === "success" ? "text-success" : tone === "error" ? "text-error" : tone === "warning" ? "text-warning" : "text-primary";
  return (
    <div className="card p-3 flex items-center gap-3">
      <Icon className={`w-5 h-5 ${cls}`} />
      <div>
        <div className="text-lg font-semibold">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function TaskIcon({ status }: { status: string }) {
  if (status === "completed") return <CheckCircle2 className="w-5 h-5 text-success shrink-0" />;
  if (status === "failed") return <XCircle className="w-5 h-5 text-error shrink-0" />;
  if (status === "executing") return <Loader2 className="w-5 h-5 text-primary animate-spin shrink-0" />;
  if (status === "requires_intervention") return <AlertTriangle className="w-5 h-5 text-warning shrink-0" />;
  if (status === "cancelled") return <XCircle className="w-5 h-5 text-muted-foreground shrink-0" />;
  return <Clock className="w-5 h-5 text-muted-foreground shrink-0" />;
}

function LogIcon({ status }: { status: string }) {
  if (status === "done") return <CheckCircle2 className="w-4 h-4 text-success mt-0.5 shrink-0" />;
  if (status === "failed") return <XCircle className="w-4 h-4 text-error mt-0.5 shrink-0" />;
  if (status === "awaiting_approval") return <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />;
  if (status === "running") return <Loader2 className="w-4 h-4 text-primary mt-0.5 animate-spin shrink-0" />;
  return <Clock className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />;
}
