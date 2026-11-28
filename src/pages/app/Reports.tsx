import { useEffect, useState } from "react";
import { FileText, Download, Loader2, FileCheck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan, logAudit } from "../../lib/actions";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";
import { Card, PageHeader, EmptyState } from "../../components/ui";
import { formatDateTime } from "../../lib/utils";

const REPORT_TYPES = [
  { key: "assessment", label: "Business workflow assessment", desc: "Findings and identified inefficiencies" },
  { key: "automation", label: "Active automation report", desc: "Automation status and execution counts" },
  { key: "execution", label: "Execution performance report", desc: "Success/failure breakdown over time" },
  { key: "intervention", label: "Human intervention report", desc: "Approvals, rejections and corrections" },
];

export default function ReportsPage() {
  const orgId = useOrgId();
  const can = useCan();
  const { user } = useAuth();
  const toast = useToast();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);

  const load = async () => {
    if (!orgId) return;
    setLoading(true);
    const { data } = await supabase.from("reports").select("*").eq("organisation_id", orgId).order("created_at", { ascending: false });
    setReports(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [orgId]);

  const generate = async (type: string, label: string) => {
    if (!orgId || !user) return;
    setGenerating(type);
    try {
      let content: Record<string, unknown> = {};
      let summary = "";
      if (type === "assessment") {
        const { data: findings } = await supabase.from("findings").select("*").eq("organisation_id", orgId);
        const { data: asmts } = await supabase.from("assessments").select("*").eq("organisation_id", orgId);
        content = { assessments: asmts, findings };
        summary = `${asmts?.length ?? 0} assessment(s), ${findings?.length ?? 0} findings.`;
      } else if (type === "automation") {
        const { data: autos } = await supabase.from("automations").select("*").eq("organisation_id", orgId);
        content = { automations: autos };
        summary = `${autos?.length ?? 0} automation(s).`;
      } else if (type === "execution") {
        const { data: tasks } = await supabase.from("agent_tasks").select("*").eq("organisation_id", orgId);
        const completed = (tasks ?? []).filter((t) => t.status === "completed").length;
        const failed = (tasks ?? []).filter((t) => t.status === "failed").length;
        content = { total: tasks?.length ?? 0, completed, failed };
        summary = `${tasks?.length ?? 0} total executions: ${completed} completed, ${failed} failed.`;
      } else if (type === "intervention") {
        const [{ data: approvals }, { data: corrections }] = await Promise.all([
          supabase.from("approval_requests").select("*").eq("organisation_id", orgId),
          supabase.from("corrections").select("*").eq("organisation_id", orgId),
        ]);
        content = { approvals, corrections };
        summary = `${approvals?.length ?? 0} approval(s), ${corrections?.length ?? 0} correction(s).`;
      }
      await supabase.from("reports").insert({
        organisation_id: orgId,
        title: label,
        type,
        summary,
        content,
        generated_by: user.id,
      });
      await logAudit({ organisation_id: orgId, actor_id: user.id, action: "generate_report", target_type: "report", metadata: { type } });
      toast({ title: "Report generated", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Failed", description: (err as Error).message, variant: "error" });
    } finally {
      setGenerating(null);
    }
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  return (
    <div>
      <PageHeader title="Reports" description="Generate and download operational reports. Estimates are clearly distinguished from measured results." />

      {can.canManage && (
        <div className="grid md:grid-cols-2 gap-3 mb-6">
          {REPORT_TYPES.map((r) => (
            <Card key={r.key} className="flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">{r.label}</div>
                <div className="text-xs text-muted-foreground">{r.desc}</div>
              </div>
              <button className="btn-primary btn-sm" onClick={() => generate(r.key, r.label)} disabled={generating === r.key}>
                {generating === r.key ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileText className="w-3 h-3" />} Generate
              </button>
            </Card>
          ))}
        </div>
      )}

      <h2 className="font-medium mb-3">Generated reports</h2>
      {reports.length === 0 ? (
        <EmptyState icon={FileText} title="No reports yet" description="Generate a report to see it here." />
      ) : (
        <div className="space-y-2">
          {reports.map((r) => (
            <Card key={r.id} className="flex items-center justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-primary shrink-0" />
                  <span className="font-medium text-sm">{r.title}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{r.summary} · {formatDateTime(r.created_at)}</div>
              </div>
              <button
                className="btn-ghost btn-sm"
                onClick={() => {
                  const blob = new Blob([JSON.stringify({ title: r.title, type: r.type, summary: r.summary, content: r.content, generated_at: r.created_at }, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${r.type}-report.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="w-3 h-3" /> Download
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
