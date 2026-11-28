import { useEffect, useState } from "react";
import { Plug, Plus, Loader2, Trash2, RefreshCw, AlertCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan } from "../../lib/actions";
import { useToast } from "../../lib/toast";
import { Card, PageHeader, EmptyState, StatusBadge, Modal } from "../../components/ui";
import { formatDateTime } from "../../lib/utils";

const SIMULATED_APPS = [
  { name: "Sandbox Inventory", category: "Inventory", actions: ["read_inventory", "update_inventory"], permissions: ["products", "inventory"] },
  { name: "Sandbox Orders", category: "Orders", actions: ["create_order", "read_orders"], permissions: ["orders", "customers"] },
  { name: "Sandbox Invoices", category: "Invoicing", actions: ["create_invoice", "read_invoices"], permissions: ["invoices"] },
  { name: "Sandbox Payments", category: "Payments", actions: ["record_payment"], permissions: ["payments"] },
  { name: "Excel Upload (CSV)", category: "Data import", actions: ["import_csv", "import_excel"], permissions: ["customers", "products", "inventory"] },
];

export default function IntegrationsPage() {
  const orgId = useOrgId();
  const can = useCan();
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const load = async () => {
    if (!orgId) return;
    setLoading(true);
    const { data } = await supabase
      .from("integrations")
      .select("*")
      .eq("organisation_id", orgId)
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [orgId]);

  const connect = async (app: typeof SIMULATED_APPS[number]) => {
    if (!orgId) return;
    const { error } = await supabase.from("integrations").insert({
      organisation_id: orgId,
      application_name: app.name,
      category: app.category,
      connection_status: "connected",
      is_simulated: true,
      data_permissions: app.permissions,
      available_actions: app.actions,
      last_synced_at: new Date().toISOString(),
    });
    if (error) { toast({ title: "Connection failed", description: error.message, variant: "error" }); return; }
    toast({ title: `${app.name} connected`, description: "Simulated integration is now available.", variant: "success" });
    setAddOpen(false);
    load();
  };

  const disconnect = async (id: string) => {
    const { error } = await supabase.from("integrations").update({ connection_status: "disconnected" }).eq("id", id);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); return; }
    toast({ title: "Integration disconnected" });
    load();
  };

  const sync = async (id: string) => {
    const { error } = await supabase.from("integrations").update({ last_synced_at: new Date().toISOString(), connection_status: "connected" }).eq("id", id);
    if (error) { toast({ title: "Sync failed", description: error.message, variant: "error" }); return; }
    toast({ title: "Synced", variant: "success" });
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("integrations").delete().eq("id", id);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); return; }
    toast({ title: "Integration removed" });
    load();
  };

  return (
    <div>
      <PageHeader
        title="Integrations"
        description="Connect your business systems. Simulated integrations are clearly labelled and used for the sandbox."
        actions={can.canManage && <button className="btn-primary btn-sm" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Add integration</button>}
      />

      {loading ? (
        <div className="text-muted-foreground">Loading…</div>
      ) : items.length === 0 ? (
        <EmptyState icon={Plug} title="No integrations yet" description="Add a simulated integration to let the AI agent access sandbox data." action={can.canManage && <button className="btn-primary btn-sm" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Add integration</button>} />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((it) => (
            <Card key={it.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{it.application_name}</span>
                    {it.is_simulated && <span className="badge-muted">Simulated</span>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{it.category}</div>
                </div>
                <StatusBadge status={it.connection_status} />
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
                <div>
                  <div className="text-xs text-muted-foreground uppercase">Actions</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(it.available_actions ?? []).map((a: string) => <span key={a} className="badge-muted">{a}</span>)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">Data scope</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(it.data_permissions ?? []).map((p: string) => <span key={p} className="badge-primary">{p}</span>)}
                  </div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground mt-3">Last synced: {formatDateTime(it.last_synced_at)}</div>
              <div className="flex items-center gap-2 mt-4">
                <button className="btn-outline btn-sm" onClick={() => sync(it.id)}><RefreshCw className="w-3 h-3" /> Sync</button>
                {it.connection_status === "connected" ? (
                  <button className="btn-outline btn-sm" onClick={() => disconnect(it.id)}>Disconnect</button>
                ) : (
                  <button className="btn-outline btn-sm" onClick={() => sync(it.id)}>Reconnect</button>
                )}
                {can.isOwner && <button className="btn-ghost btn-sm text-error" onClick={() => remove(it.id)}><Trash2 className="w-3 h-3" /></button>}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add a simulated integration">
        <div className="text-sm text-muted-foreground mb-4 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          These are sandbox integrations — they operate on demo data inside OpsLane and do not connect to any external system.
        </div>
        <div className="space-y-2">
          {SIMULATED_APPS.map((app) => (
            <button key={app.name} onClick={() => connect(app)} className="card p-3 w-full text-left hover:ring-1 hover:ring-primary/40 transition-all flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">{app.name}</div>
                <div className="text-xs text-muted-foreground">{app.category} · {app.actions.length} actions</div>
              </div>
              <Plus className="w-4 h-4 text-primary" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
