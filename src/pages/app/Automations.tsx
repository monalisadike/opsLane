import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, ArrowRight, Play, Pause, Power } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan } from "../../lib/actions";
import { Card, PageHeader, EmptyState, StatusBadge } from "../../components/ui";
import { timeAgo } from "../../lib/utils";

export default function AutomationsPage() {
  const orgId = useOrgId();
  const can = useCan();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!orgId) return;
    setLoading(true);
    const { data } = await supabase
      .from("automations")
      .select("*")
      .eq("organisation_id", orgId)
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [orgId]);

  const toggle = async (item: any, status: string) => {
    if (!can.canManage) return;
    await supabase.from("automations").update({ status }).eq("id", item.id);
    load();
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  return (
    <div>
      <PageHeader title="Automations" description="Configured AI agent workflows. Run, pause or inspect each automation." />
      {items.length === 0 ? (
        <EmptyState icon={Bot} title="No automations yet" description="Accept a recommendation to create an automation, or load demo data." />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between">
                <Link to={`/app/automations/${a.id}`} className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-primary shrink-0" />
                    <span className="font-medium truncate">{a.name}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{a.description}</p>
                </Link>
                <StatusBadge status={a.status} />
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4 text-sm">
                <Stat label="Success" value={a.success_count} tone="success" />
                <Stat label="Failed" value={a.failure_count} tone="error" />
                <Stat label="Last run" value={a.last_run_at ? timeAgo(a.last_run_at) : "—"} />
              </div>
              {can.canManage && (
                <div className="flex items-center gap-2 mt-4">
                  <Link to={`/app/automations/${a.id}`} className="btn-primary btn-sm"><Play className="w-3 h-3" /> Run</Link>
                  {a.status === "active" && <button className="btn-outline btn-sm" onClick={() => toggle(a, "paused")}><Pause className="w-3 h-3" /> Pause</button>}
                  {a.status === "paused" && <button className="btn-outline btn-sm" onClick={() => toggle(a, "active")}><Play className="w-3 h-3" /> Resume</button>}
                  {a.status !== "disabled" && <button className="btn-ghost btn-sm text-error" onClick={() => toggle(a, "disabled")}><Power className="w-3 h-3" /> Disable</button>}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "success" | "error" }) {
  return (
    <div className="rounded-md bg-muted/30 p-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`font-medium ${tone === "success" ? "text-success" : tone === "error" ? "text-error" : ""}`}>{value}</div>
    </div>
  );
}
