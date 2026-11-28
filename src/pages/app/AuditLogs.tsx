import { useEffect, useState } from "react";
import { ScrollText } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId } from "../../lib/actions";
import { Card, PageHeader, EmptyState } from "../../components/ui";
import { formatDateTime } from "../../lib/utils";

export default function AuditLogsPage() {
  const orgId = useOrgId();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!orgId) return;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("audit_logs")
        .select("*")
        .eq("organisation_id", orgId)
        .order("created_at", { ascending: false })
        .limit(200);
      setItems(data ?? []);
      setLoading(false);
    })();
  }, [orgId]);

  const filtered = filter ? items.filter((i) => i.action.toLowerCase().includes(filter.toLowerCase()) || (i.result ?? "").toLowerCase().includes(filter.toLowerCase())) : items;

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  return (
    <div>
      <PageHeader title="Audit logs" description="A tamper-evident record of every important action in your workspace." />

      <div className="mb-4">
        <input className="input max-w-xs" placeholder="Filter by action…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={ScrollText} title="No audit entries" description="Activity will be recorded here as you use the platform." />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left font-medium px-3 py-2">Time</th>
                  <th className="text-left font-medium px-3 py-2">Actor</th>
                  <th className="text-left font-medium px-3 py-2">Action</th>
                  <th className="text-left font-medium px-3 py-2">Target</th>
                  <th className="text-left font-medium px-3 py-2">Result</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                    <td className="px-3 py-2 whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(l.created_at)}</td>
                    <td className="px-3 py-2"><span className={`badge ${l.actor_kind === "agent" ? "badge-primary" : "badge-muted"}`}>{l.actor_kind}</span></td>
                    <td className="px-3 py-2 font-mono text-xs">{l.action}</td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">{l.target_type ?? "—"}{l.target_id ? ` · ${l.target_id.slice(0, 8)}` : ""}</td>
                    <td className="px-3 py-2 text-xs">{l.result ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
