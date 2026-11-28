import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Network, ArrowRight, AlertTriangle, CheckCircle2, Bot, User, FileText, Building2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId } from "../../lib/actions";
import { Card, PageHeader, EmptyState, StatusBadge } from "../../components/ui";

export default function WorkflowDetailPage() {
  const { id } = useParams();
  const orgId = useOrgId();
  const [wf, setWf] = useState<any>(null);
  const [steps, setSteps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !orgId) return;
    (async () => {
      setLoading(true);
      const [{ data: w }, { data: s }] = await Promise.all([
        supabase.from("workflows").select("*").eq("id", id).eq("organisation_id", orgId).maybeSingle(),
        supabase.from("workflow_steps").select("*").eq("workflow_id", id).order("step_order", { ascending: true }),
      ]);
      setWf(w);
      setSteps(s ?? []);
      setLoading(false);
    })();
  }, [id, orgId]);

  if (loading) return <div className="text-muted-foreground">Loading…</div>;
  if (!wf) return <EmptyState icon={Network} title="Workflow not found" />;

  return (
    <div>
      <PageHeader
        title={wf.name}
        description={wf.description}
        actions={<Link to="/app/recommendations" className="btn-outline btn-sm"><Bot className="w-4 h-4" /> Related proposal</Link>}
      />

      <div className="flex items-center gap-2 mb-6 text-sm">
        <span className={`badge ${wf.source === "ai" ? "badge-primary" : "badge-muted"}`}>{wf.source} generated</span>
        <span className="text-muted-foreground">v{wf.version}</span>
      </div>

      {/* Visual flow */}
      <Card className="mb-6">
        <div className="font-medium mb-4">Process flow</div>
        <div className="overflow-x-auto scrollbar-thin pb-2">
          <div className="flex items-stretch gap-2 min-w-max">
            {steps.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2">
                <div className={`card p-3 w-48 ${s.is_bottleneck ? "ring-1 ring-warning/50" : ""}`}>
                  <div className="text-xs text-muted-foreground">Step {s.step_order}</div>
                  <div className="text-sm font-medium mt-0.5">{s.name}</div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Building2 className="w-3 h-3" /> {s.department}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1"><User className="w-3 h-3" /> {s.role}</div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {s.is_automated && <span className="badge-success"><Bot className="w-3 h-3" /> auto</span>}
                    {s.requires_approval && <span className="badge-warning">approval</span>}
                    {s.is_bottleneck && <span className="badge-error"><AlertTriangle className="w-3 h-3" /> bottleneck</span>}
                  </div>
                </div>
                {i < steps.length - 1 && <ArrowRight className="w-5 h-5 text-muted-foreground shrink-0" />}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Step detail */}
      <h2 className="text-lg font-semibold mb-3">Step details</h2>
      <div className="space-y-3">
        {steps.map((s) => (
          <Card key={s.id}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Step {s.step_order}</span>
                  <span className="font-medium">{s.name}</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2 mt-3 text-sm">
                  <KV label="Department" value={s.department} />
                  <KV label="Responsible role" value={s.role} />
                  <KV label="Inputs" value={s.inputs} />
                  <KV label="Outputs" value={s.outputs} />
                  <KV label="Current software" value={s.current_software} />
                  <KV label="Automated" value={s.is_automated ? "Yes" : "No"} />
                  <KV label="Approval required" value={s.requires_approval ? "Yes" : "No"} />
                  <KV label="Bottleneck" value={s.is_bottleneck ? "Yes" : "No"} />
                </div>
                {s.notes && <div className="text-xs text-muted-foreground mt-2">{s.notes}</div>}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function KV({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="mt-0.5">{value || "—"}</div>
    </div>
  );
}
