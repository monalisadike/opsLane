import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard, Sparkles, Bot, ShieldCheck, Activity, AlertTriangle,
  CheckCircle2, XCircle, ArrowRight, Network, Clock, Loader2, RotateCcw, FileText,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan } from "../../lib/actions";
import { useToast } from "../../lib/toast";
import { useIsDemoOrg, seedNexaDemo, resetDemoBusiness } from "../../lib/demo";
import { useOrg } from "../../lib/org-context";
import { Card, PageHeader, StatCard, StatusBadge } from "../../components/ui";
import { timeAgo } from "../../lib/utils";

type Counts = {
  workflows: number;
  findings: number;
  automations: number;
  pendingApprovals: number;
  completedTasks: number;
  failedTasks: number;
};

export default function DashboardPage() {
  const orgId = useOrgId();
  const can = useCan();
  const toast = useToast();
  const isDemo = useIsDemoOrg();
  const { refresh } = useOrg();
  const [demoBusy, setDemoBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [recent, setRecent] = useState<{ kind: string; title: string; status: string; at: string; id: string }[]>([]);
  const [chart, setChart] = useState<{ day: string; success: number; failed: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orgId) return;
    (async () => {
      setLoading(true);
      const [tasks, automations, approvals, findings, workflows, recs] = await Promise.all([
        supabase.from("agent_tasks").select("id,status,created_at").eq("organisation_id", orgId).order("created_at", { ascending: false }).limit(50),
        supabase.from("automations").select("id,status").eq("organisation_id", orgId),
        supabase.from("approval_requests").select("id,status").eq("organisation_id", orgId),
        supabase.from("findings").select("id,status").eq("organisation_id", orgId),
        supabase.from("workflows").select("id").eq("organisation_id", orgId),
        supabase.from("recommendations").select("id,name,status,created_at").eq("organisation_id", orgId).order("created_at", { ascending: false }).limit(5),
      ]);

      const allTasks = tasks.data ?? [];
      const completed = allTasks.filter((t) => t.status === "completed").length;
      const failed = allTasks.filter((t) => t.status === "failed").length;
      const pending = (approvals.data ?? []).filter((a) => a.status === "awaiting_approval").length;

      setCounts({
        workflows: workflows.data?.length ?? 0,
        findings: findings.data?.length ?? 0,
        automations: (automations.data ?? []).filter((a) => a.status === "active").length,
        pendingApprovals: pending,
        completedTasks: completed,
        failedTasks: failed,
      });

      // build 7-day chart from tasks
      const days: { day: string; success: number; failed: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString("en-US", { weekday: "short" });
        const dayStart = new Date(d); dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(d); dayEnd.setHours(23, 59, 59, 999);
        const dayTasks = allTasks.filter((t) => {
          const ct = new Date(t.created_at);
          return ct >= dayStart && ct <= dayEnd;
        });
        days.push({
          day: key,
          success: dayTasks.filter((t) => t.status === "completed").length,
          failed: dayTasks.filter((t) => t.status === "failed").length,
        });
      }
      setChart(days);

      // recent activity feed
      const feed: { kind: string; title: string; status: string; at: string; id: string }[] = [];
      (recs.data ?? []).forEach((r) => feed.push({ kind: "Recommendation", title: r.name, status: r.status, at: r.created_at, id: r.id }));
      (approvals.data ?? []).slice(0, 5).forEach((a) => feed.push({ kind: "Approval", title: a.id, status: a.status, at: a.id, id: a.id }));
      allTasks.slice(0, 6).forEach((t) => feed.push({ kind: "Agent task", title: t.id.slice(0, 8), status: t.status, at: t.created_at, id: t.id }));
      feed.sort((a, b) => (a.at < b.at ? 1 : -1));
      setRecent(feed.slice(0, 8));

      setLoading(false);
    })();
  }, [orgId, reloadKey]);

  const loadDemo = async () => {
    if (!orgId) return;
    setDemoBusy(true);
    try {
      await seedNexaDemo(orgId);
      await refresh();
      toast({ title: "Demo business loaded", description: "Nexa Distributors Ltd. is ready — explore records, run analysis and try the agent.", variant: "success" });
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast({ title: "Could not load demo business", description: (err as Error).message, variant: "error" });
    } finally {
      setDemoBusy(false);
    }
  };

  const resetDemo = async () => {
    if (!orgId) return;
    setDemoBusy(true);
    try {
      await resetDemoBusiness(orgId);
      await refresh();
      toast({ title: "Demo reset", description: "Original demo data restored for Nexa Distributors Ltd.", variant: "success" });
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast({ title: "Could not reset demo", description: (err as Error).message, variant: "error" });
    } finally {
      setDemoBusy(false);
    }
  };

  const pieData = useMemo(() => {
    if (!counts) return [];
    return [
      { name: "Completed", value: counts.completedTasks, color: "hsl(142 71% 45%)" },
      { name: "Failed", value: counts.failedTasks, color: "hsl(0 72% 51%)" },
    ].filter((d) => d.value > 0);
  }, [counts]);

  if (loading) return <div className="text-muted-foreground">Loading dashboard…</div>;

  return (
    <div>
      <PageHeader title="Dashboard" description="Operational overview and automation activity for your workspace." />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Workflows analysed" value={counts?.workflows ?? 0} icon={Network} />
        <StatCard label="Identified inefficiencies" value={counts?.findings ?? 0} icon={Sparkles} tone="warning" />
        <StatCard label="Active automations" value={counts?.automations ?? 0} icon={Bot} tone="success" />
        <StatCard label="Pending approvals" value={counts?.pendingApprovals ?? 0} icon={ShieldCheck} tone={counts && counts.pendingApprovals > 0 ? "warning" : "default"} />
        <StatCard label="Tasks completed" value={counts?.completedTasks ?? 0} icon={CheckCircle2} tone="success" />
        <StatCard label="Failed executions" value={counts?.failedTasks ?? 0} icon={AlertTriangle} tone={counts && counts.failedTasks > 0 ? "error" : "default"} />
      </div>

      <Card className="mt-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <div className="font-medium flex items-center gap-2">
            Demo business — Nexa Distributors Ltd.
            <span className="badge-muted">fictional data</span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            A complete fictional Nigerian wholesale distributor: customers, suppliers, stock, orders, invoices and payments — with a few realistic inconsistencies planted for the analysis to find.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          {!isDemo ? (
            <Link to="/onboarding/start" className="btn-outline btn-sm">Load via onboarding</Link>
          ) : (
            <>
              <button className="btn-outline btn-sm" onClick={resetDemo} disabled={demoBusy}>
                {demoBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />} Reset demo data
              </button>
              <Link to="/app/demo-documents" className="btn-outline btn-sm"><FileText className="w-3 h-3" /> Demo documents</Link>
              <Link to="/app/assessments" className="btn-primary btn-sm"><Sparkles className="w-3 h-3" /> Run analysis</Link>
            </>
          )}
        </div>
      </Card>

      <div className="grid lg:grid-cols-3 gap-4 mt-6">
        <Card className="lg:col-span-2">
          <div className="font-medium mb-1">Execution activity</div>
          <div className="text-xs text-muted-foreground mb-4">Completed vs failed tasks over the last 7 days</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 20% 90%)" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="hsl(215 16% 47%)" />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="hsl(215 16% 47%)" />
              <Tooltip />
              <Legend />
              <Bar dataKey="success" name="Completed" fill="hsl(142 71% 45%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="failed" name="Failed" fill="hsl(0 72% 51%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <div className="font-medium mb-1">Execution outcomes</div>
          <div className="text-xs text-muted-foreground mb-4">Success vs failure ratio</div>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {pieData.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] grid place-items-center text-sm text-muted-foreground">
              No executions yet.
            </div>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mt-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="font-medium">Recent activity</div>
            <Link to="/app/audit" className="text-xs text-primary hover:underline">View audit log</Link>
          </div>
          {recent.length === 0 ? (
            <div className="text-sm text-muted-foreground py-6 text-center">No recent activity.</div>
          ) : (
            <div className="space-y-2">
              {recent.map((r, i) => (
                <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                  <div className="min-w-0">
                    <div className="truncate">{r.title}</div>
                    <div className="text-xs text-muted-foreground">{r.kind} · {timeAgo(r.at)}</div>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="font-medium mb-4">Action centre</div>
          <div className="space-y-2">
            <ActionRow to="/app/assessments" icon={Sparkles} label="View assessments" desc="Review AI analysis findings" />
            {can.canApprove && <ActionRow to="/app/approvals" icon={ShieldCheck} label="Review pending approvals" desc={`${counts?.pendingApprovals ?? 0} awaiting decision`} />}
            <ActionRow to="/app/recommendations" icon={LayoutDashboard} label="Review recommendations" desc="Accept, reject or correct AI proposals" />
            {(counts?.failedTasks ?? 0) > 0 && <ActionRow to="/app/monitoring" icon={AlertTriangle} label="Investigate failures" desc={`${counts?.failedTasks} failed execution(s)`} />}
            <ActionRow to="/app/automations" icon={Bot} label="Run an automation" desc="Execute a sandbox workflow" />
            <ActionRow to="/app/workflows" icon={Network} label="View workflow maps" desc="Inspect how tasks move through your business" />
          </div>
        </Card>
      </div>
    </div>
  );
}

function ActionRow({ to, icon: Icon, label, desc }: { to: string; icon: React.ComponentType<{ className?: string }>; label: string; desc: string }) {
  return (
    <Link to={to} className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-muted transition-colors">
      <div className="flex items-center gap-3">
        <Icon className="w-5 h-5 text-primary" />
        <div>
          <div className="text-sm font-medium">{label}</div>
          <div className="text-xs text-muted-foreground">{desc}</div>
        </div>
      </div>
      <ArrowRight className="w-4 h-4 text-muted-foreground" />
    </Link>
  );
}
