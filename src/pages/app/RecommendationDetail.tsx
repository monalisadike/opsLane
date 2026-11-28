import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Workflow, Check, X, PenLine, Bot, Save, RefreshCw, Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan, logAudit, notifyOrg } from "../../lib/actions";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";
import { Card, PageHeader, StatusBadge, EmptyState, Modal } from "../../components/ui";

export default function RecommendationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const orgId = useOrgId();
  const can = useCan();
  const { user } = useAuth();
  const toast = useToast();
  const [rec, setRec] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [correctOpen, setCorrectOpen] = useState(false);

  const load = async () => {
    if (!id || !orgId) return;
    setLoading(true);
    const { data } = await supabase.from("recommendations").select("*").eq("id", id).eq("organisation_id", orgId).maybeSingle();
    setRec(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id, orgId]);

  const updateStatus = async (status: string, reason?: string) => {
    if (!rec || !user) return;
    setActing(true);
    const { error } = await supabase.from("recommendations").update({ status }).eq("id", rec.id);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); setActing(false); return; }
    await logAudit({ organisation_id: orgId!, actor_id: user.id, action: `recommendation_${status}`, target_type: "recommendation", target_id: rec.id, result: reason ?? status });
    await notifyOrg(orgId!, { title: `Recommendation ${status}`, body: rec.name, type: "recommendation", link: `/app/recommendations/${rec.id}` });
    toast({ title: `Recommendation ${status}`, variant: "success" });
    setActing(false);
    load();
  };

  const acceptAndCreateAutomation = async () => {
    if (!rec || !orgId || !user) return;
    setActing(true);
    // 1. Mark recommendation accepted
    await supabase.from("recommendations").update({ status: "accepted" }).eq("id", rec.id);
    // 2. Create automation from recommendation
    const { data: auto, error } = await supabase.from("automations").insert({
      organisation_id: orgId,
      recommendation_id: rec.id,
      name: rec.name,
      description: rec.expected_result,
      config: {
        requires_approval: rec.approval_required,
        ai_tasks: rec.ai_tasks,
        triggers: rec.triggers,
        forbidden_actions: ["financial_transfer", "delete_record"],
      },
      status: "active",
    }).select().single();
    if (error) { toast({ title: "Failed to create automation", description: error.message, variant: "error" }); setActing(false); return; }
    await logAudit({ organisation_id: orgId, actor_id: user.id, action: "accept_recommendation", target_type: "recommendation", target_id: rec.id, result: "accepted", metadata: { automation_id: auto.id } });
    await notifyOrg(orgId, { title: "Automation created", body: `${rec.name} is now active.`, type: "automation", link: `/app/automations/${auto.id}` });
    toast({ title: "Accepted & automation created", description: "You can now run it from the Automations page.", variant: "success" });
    setActing(false);
    navigate(`/app/automations/${auto.id}`);
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;
  if (!rec) return <EmptyState icon={Workflow} title="Recommendation not found" />;

  return (
    <div>
      <PageHeader
        title={rec.name}
        description={rec.problem}
        actions={
          rec.status === "proposed" && can.canManage && (
            <div className="flex items-center gap-2">
              <button className="btn-outline btn-sm" onClick={() => setCorrectOpen(true)}><PenLine className="w-4 h-4" /> Correct</button>
              <button className="btn-outline btn-sm" onClick={() => updateStatus("rejected")} disabled={acting}><X className="w-4 h-4" /> Reject</button>
              <button className="btn-outline btn-sm" onClick={() => updateStatus("saved")} disabled={acting}><Save className="w-4 h-4" /> Save for later</button>
              <button className="btn-primary btn-sm" onClick={acceptAndCreateAutomation} disabled={acting}>
                {acting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Accept
              </button>
            </div>
          )
        }
      />

      <div className="flex items-center gap-2 mb-6">
        <StatusBadge status={rec.status} />
        <span className="text-xs text-muted-foreground">Complexity: {rec.complexity}</span>
        <span className="text-xs text-muted-foreground">Approval required: {rec.approval_required ? "Yes" : "No"}</span>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 space-y-4">
          <Block title="Business problem">{rec.problem}</Block>
          <Block title="Current workflow"><pre className="whitespace-pre-wrap text-sm">{rec.current_workflow}</pre></Block>
          <Block title="Proposed workflow"><pre className="whitespace-pre-wrap text-sm">{rec.proposed_workflow}</pre></Block>
          <Block title="Expected result">{rec.expected_result}</Block>
          <Block title="Estimated time savings">{rec.estimated_time_savings}</Block>
        </Card>
        <div className="space-y-4">
          <Card>
            <div className="font-medium mb-2">Tasks the AI will perform</div>
            <div className="flex flex-wrap gap-1.5">
              {(rec.ai_tasks ?? []).map((t: string) => <span key={t} className="badge-primary"><Bot className="w-3 h-3" /> {t.replace(/_/g, " ")}</span>)}
            </div>
          </Card>
          <Card>
            <div className="font-medium mb-2">Applications involved</div>
            <div className="flex flex-wrap gap-1.5">
              {(rec.applications ?? []).map((a: string) => <span key={a} className="badge-muted">{a}</span>)}
            </div>
          </Card>
          <Card>
            <div className="font-medium mb-2">Data required</div>
            <div className="flex flex-wrap gap-1.5">
              {(rec.data_required ?? []).map((d: string) => <span key={d} className="badge-muted">{d}</span>)}
            </div>
          </Card>
          <Card>
            <div className="font-medium mb-2">Triggers</div>
            <div className="flex flex-wrap gap-1.5">
              {(rec.triggers ?? []).map((t: string) => <span key={t} className="badge-primary">{t.replace(/_/g, " ")}</span>)}
            </div>
          </Card>
          <Card>
            <div className="font-medium mb-2">Risks</div>
            <ul className="text-sm space-y-1 text-muted-foreground">
              {(rec.risks ?? []).map((r: string, i: number) => <li key={i}>• {r}</li>)}
            </ul>
          </Card>
          <Card>
            <div className="font-medium mb-2">Failure conditions</div>
            <ul className="text-sm space-y-1 text-muted-foreground">
              {(rec.failure_conditions ?? []).map((f: string, i: number) => <li key={i}>• {f}</li>)}
            </ul>
          </Card>
        </div>
      </div>

      <CorrectModal open={correctOpen} onClose={() => setCorrectOpen(false)} rec={rec} onSaved={() => { setCorrectOpen(false); load(); }} />
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">{title}</div>
      <div className="text-sm">{children}</div>
    </div>
  );
}

function CorrectModal({ open, onClose, rec, onSaved }: { open: boolean; onClose: () => void; rec: any; onSaved: () => void }) {
  const orgId = useOrgId();
  const { user } = useAuth();
  const toast = useToast();
  const [field, setField] = useState("");
  const [original, setOriginal] = useState("");
  const [corrected, setCorrected] = useState("");
  const [explanation, setExplanation] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!orgId || !user) return;
    setSaving(true);
    const { error } = await supabase.from("corrections").insert({
      organisation_id: orgId,
      target_type: "recommendation",
      target_id: rec.id,
      field,
      original_value: original,
      corrected_value: corrected,
      explanation,
      status: "submitted",
      created_by: user.id,
    });
    setSaving(false);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); return; }
    await logAudit({ organisation_id: orgId, actor_id: user.id, action: "submit_correction", target_type: "recommendation", target_id: rec.id, metadata: { field } });
    toast({ title: "Correction submitted", description: "The AI will use this feedback in future recommendations.", variant: "success" });
    setField(""); setOriginal(""); setCorrected(""); setExplanation("");
    onSaved();
  };

  return (
    <Modal open={open} onClose={onClose} title="Correct this recommendation">
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Point out what the AI got wrong. Corrections are stored as structured feedback
          and are not applied as permanent rules unless reviewed and adopted.
        </p>
        <label className="block">
          <span className="label">Field to correct</span>
          <select className="select" value={field} onChange={(e) => setField(e.target.value)}>
            <option value="">Select a field…</option>
            {["name", "problem", "current_workflow", "proposed_workflow", "expected_result", "ai_tasks", "risks", "failure_conditions", "other"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">What the AI said</span>
          <textarea className="textarea" rows={2} value={original} onChange={(e) => setOriginal(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">What it should be</span>
          <textarea className="textarea" rows={2} value={corrected} onChange={(e) => setCorrected(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Why it's wrong</span>
          <textarea className="textarea" rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        </label>
        <button className="btn-primary w-full" onClick={save} disabled={saving || !field}>{saving ? "Submitting…" : "Submit correction"}</button>
      </div>
    </Modal>
  );
}
