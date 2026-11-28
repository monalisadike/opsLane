import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Network, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId } from "../../lib/actions";
import { Card, PageHeader, EmptyState, StatusBadge } from "../../components/ui";
import { formatDate } from "../../lib/utils";

export default function WorkflowsPage() {
  const orgId = useOrgId();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orgId) return;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("workflows")
        .select("*, workflow_steps:workflow_steps(id)")
        .eq("organisation_id", orgId)
        .order("created_at", { ascending: false });
      setItems(data ?? []);
      setLoading(false);
    })();
  }, [orgId]);

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  return (
    <div>
      <PageHeader title="Workflows" description="Visual maps of how tasks move through your business." />
      {items.length === 0 ? (
        <EmptyState icon={Network} title="No workflows yet" description="Run an AI assessment to generate a workflow map, or load demo data." />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((w) => (
            <Link key={w.id} to={`/app/workflows/${w.id}`} className="card p-5 hover:ring-1 hover:ring-primary/30 transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium">{w.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">{w.description}</div>
                </div>
                <span className={`badge ${w.source === "ai" ? "badge-primary" : "badge-muted"}`}>{w.source}</span>
              </div>
              <div className="flex items-center justify-between mt-4 text-sm">
                <span className="text-muted-foreground">{w.workflow_steps?.length ?? 0} steps · v{w.version}</span>
                <span className="text-muted-foreground">{formatDate(w.created_at)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
