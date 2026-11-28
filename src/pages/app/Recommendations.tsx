import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Workflow, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId } from "../../lib/actions";
import { Card, PageHeader, EmptyState, StatusBadge } from "../../components/ui";
import { timeAgo } from "../../lib/utils";

export default function RecommendationsPage() {
  const orgId = useOrgId();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orgId) return;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("recommendations")
        .select("*")
        .eq("organisation_id", orgId)
        .order("created_at", { ascending: false });
      setItems(data ?? []);
      setLoading(false);
    })();
  }, [orgId]);

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  return (
    <div>
      <PageHeader title="Recommendations" description="AI automation proposals. Accept, reject, correct or save for later." />
      {items.length === 0 ? (
        <EmptyState icon={Workflow} title="No recommendations yet" description="Run an AI assessment to generate an automation proposal." />
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <Link key={r.id} to={`/app/recommendations/${r.id}`} className="card p-5 flex items-start justify-between hover:ring-1 hover:ring-primary/30 transition-all">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{r.name}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{r.problem}</p>
                <div className="text-xs text-muted-foreground mt-2">
                  Complexity: {r.complexity} · {r.estimated_time_savings} · {timeAgo(r.created_at)}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
