import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Loader2, Plus, Wand2, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan, logAudit, notifyOrg } from "../../lib/actions";
import { useToast } from "../../lib/toast";
import { useAuth } from "../../lib/auth";
import { Card, PageHeader, EmptyState, StatusBadge } from "../../components/ui";
import { formatDateTime } from "../../lib/utils";

export default function AssessmentsPage() {
  const orgId = useOrgId();
  const can = useCan();
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  const load = async () => {
    if (!orgId) return;
    setLoading(true);
    const [{ data: a }, { data: p }] = await Promise.all([
      supabase.from("assessments").select("*").eq("organisation_id", orgId).order("created_at", { ascending: false }),
      supabase.from("business_profiles").select("*").eq("organisation_id", orgId).maybeSingle(),
    ]);
    setItems(a ?? []);
    setProfile(p);
    setLoading(false);
  };

  useEffect(() => { load(); }, [orgId]);

  const runAnalysis = async () => {
    if (!orgId || !user) return;
    setRunning(true);
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-analysis`;
      const headers = {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      };
      const resp = await fetch(apiUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          organisation_id: orgId,
          business_profile: profile,
          existing_findings: [],
        }),
      });
      if (!resp.ok) throw new Error(`Analysis failed (${resp.status})`);
      const result = await resp.json();
      if (result.error) throw new Error(result.error);

      // 1. Create assessment
      const { data: asmt } = await supabase.from("assessments").insert({
        organisation_id: orgId,
        status: "completed",
        summary: result.summary,
        ai_metadata: { mode: result.mode, generated_at: new Date().toISOString() },
        completed_at: new Date().toISOString(),
        created_by: user.id,
      }).select().single();

      // 2. Insert findings
      if (result.findings?.length) {
        await supabase.from("findings").insert(
          result.findings.map((f: any) => ({ ...f, organisation_id: orgId, assessment_id: asmt.id }))
        );
      }

      // 3. Insert workflow + steps
      if (result.workflow) {
        const { data: wf } = await supabase.from("workflows").insert({
          organisation_id: orgId,
          name: result.workflow.name,
          description: result.workflow.description,
          source: "ai",
          version: 1,
        }).select().single();
        if (wf && result.workflow.steps) {
          await supabase.from("workflow_steps").insert(
            result.workflow.steps.map((s: any) => ({ ...s, workflow_id: wf.id, organisation_id: orgId }))
          );
        }
      }

      // 4. Insert recommendation
      if (result.recommendation) {
        await supabase.from("recommendations").insert({
          ...result.recommendation,
          organisation_id: orgId,
          assessment_id: asmt.id,
          status: "proposed",
        });
      }

      await logAudit({ organisation_id: orgId, actor_id: user.id, action: "run_assessment", target_type: "assessment", target_id: asmt.id, result: "completed", metadata: { mode: result.mode } });
      await notifyOrg(orgId, { title: "New assessment ready", body: result.summary, type: "assessment", link: `/app/assessments/${asmt.id}` });

      toast({ title: "Analysis complete", description: `${result.findings.length} findings generated.`, variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Analysis failed", description: (err as Error).message, variant: "error" });
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  const hasProfile = profile?.status === "completed";

  return (
    <div>
      <PageHeader
        title="Assessments"
        description="AI business analysis runs. Each assessment produces findings, a workflow map and a recommendation."
        actions={can.canManage && (
          <button className="btn-primary btn-sm" onClick={runAnalysis} disabled={running || !hasProfile}>
            {running ? <><Loader2 className="w-4 h-4 animate-spin" /> Analysing…</> : <><Sparkles className="w-4 h-4" /> Run AI analysis</>}
          </button>
        )}
      />

      {!hasProfile && (
        <Card className="mb-4 flex items-center gap-3">
          <Wand2 className="w-5 h-5 text-warning" />
          <div className="text-sm flex-1">
            Complete your <Link to="/app/onboarding" className="text-primary underline">business profile</Link> before running an analysis, or load demo data from the onboarding page.
          </div>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No assessments yet"
          description="Run an AI analysis to identify inefficiencies and generate an automation proposal."
          action={can.canManage && hasProfile && <button className="btn-primary btn-sm" onClick={runAnalysis} disabled={running}>Run AI analysis</button>}
        />
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <Link key={a.id} to={`/app/assessments/${a.id}`} className="card p-5 flex items-start justify-between hover:ring-1 hover:ring-primary/30 transition-all">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">Assessment</span>
                  <StatusBadge status={a.status} />
                  {a.ai_metadata?.mode === "demo" && <span className="badge-muted">demo mode</span>}
                </div>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{a.summary}</p>
                <div className="text-xs text-muted-foreground mt-2">{formatDateTime(a.completed_at || a.created_at)}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
