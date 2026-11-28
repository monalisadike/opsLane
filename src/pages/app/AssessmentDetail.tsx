import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Sparkles, Network, Bot, ArrowRight, CheckCircle2, AlertTriangle, PenLine } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId } from "../../lib/actions";
import { Card, PageHeader, StatusBadge, EmptyState } from "../../components/ui";

export default function AssessmentDetailPage() {
  const { id } = useParams();
  const orgId = useOrgId();
  const [asmt, setAsmt] = useState<any>(null);
  const [findings, setFindings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !orgId) return;
    (async () => {
      setLoading(true);
      const [{ data: a }, { data: f }] = await Promise.all([
        supabase.from("assessments").select("*").eq("id", id).eq("organisation_id", orgId).maybeSingle(),
        supabase.from("findings").select("*").eq("assessment_id", id).order("created_at", { ascending: false }),
      ]);
      setAsmt(a);
      setFindings(f ?? []);
      setLoading(false);
    })();
  }, [id, orgId]);

  if (loading) return <div className="text-muted-foreground">Loading…</div>;
  if (!asmt) return <EmptyState icon={Sparkles} title="Assessment not found" />;

  const workflow = findings.length > 0;

  return (
    <div>
      <PageHeader
        title="Assessment"
        description={asmt.summary}
        actions={<Link to="/app/recommendations" className="btn-outline btn-sm"><Bot className="w-4 h-4" /> View recommendations</Link>}
      />

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <StatusBadge status={asmt.status} />
        {asmt.ai_metadata?.mode === "demo" && <span className="badge-muted">demo mode</span>}
        <span className="text-xs text-muted-foreground">{new Date(asmt.completed_at || asmt.created_at).toLocaleString()}</span>
      </div>

      <div className="grid md:grid-cols-2 gap-3 mb-6">
        <QuickLink to="/app/workflows" icon={Network} title="View workflow map" desc="See the analysed process steps" />
        <QuickLink to="/app/recommendations" icon={Bot} title="View automation proposal" desc="Review the Order Processing Assistant" />
      </div>

      <h2 className="text-lg font-semibold mb-3">Findings ({findings.length})</h2>
      <div className="space-y-3">
        {findings.map((f) => (
          <Card key={f.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{f.title}</span>
                  <StatusBadge status={f.status} />
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Department: {f.department} · Confidence: {f.confidence}</div>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2 mt-4 text-sm">
              <KV label="Existing process" value={f.existing_process} />
              <KV label="Problem" value={f.problem} />
              <KV label="Evidence" value={f.evidence} />
              <KV label="Why inefficient" value={f.inefficiency_reason} />
              <KV label="Proposed improvement" value={f.proposed_improvement} />
              <KV label="Suggested automation" value={f.suggested_automation} />
              <KV label="Expected benefits" value={f.expected_benefits} />
              <KV label="Complexity" value={f.complexity} />
              <KV label="Risks" value={f.risks} />
            </div>
            {f.status === "possible" && (
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 rounded-md px-3 py-2">
                <AlertTriangle className="w-3.5 h-3.5" /> This is a possible inefficiency inferred by AI, not confirmed from data.
              </div>
            )}
            {f.status === "confirmed" && (
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground bg-success/10 rounded-md px-3 py-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-success" /> Confirmed from provided information.
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

function KV({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="mt-0.5">{value || "—"}</div>
    </div>
  );
}

function QuickLink({ to, icon: Icon, title, desc }: { to: string; icon: React.ComponentType<{ className?: string }>; title: string; desc: string }) {
  return (
    <Link to={to} className="card p-4 flex items-center gap-3 hover:ring-1 hover:ring-primary/30 transition-all">
      <Icon className="w-5 h-5 text-primary" />
      <div className="flex-1">
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <ArrowRight className="w-4 h-4 text-muted-foreground" />
    </Link>
  );
}
