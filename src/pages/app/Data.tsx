import { useEffect, useRef, useState } from "react";
import { Database, Upload, Users, Package, Boxes, ShoppingCart, FileText, CreditCard, Loader2, Plus } from "lucide-react";
import * as XLSX from "xlsx";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan } from "../../lib/actions";
import { useToast } from "../../lib/toast";
import { Card, PageHeader, Modal, StatusBadge } from "../../components/ui";
import { formatDateTime } from "../../lib/utils";

const TABS = [
  { key: "customers", label: "Customers", icon: Users },
  { key: "products", label: "Products", icon: Package },
  { key: "inventory", label: "Inventory", icon: Boxes },
  { key: "orders", label: "Orders", icon: ShoppingCart },
  { key: "invoices", label: "Invoices", icon: FileText },
  { key: "payments", label: "Payments", icon: CreditCard },
] as const;

type TabKey = typeof TABS[number]["key"];

export default function DataPage() {
  const orgId = useOrgId();
  const can = useCan();
  const toast = useToast();
  const [tab, setTab] = useState<TabKey>("customers");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!orgId) return;
    (async () => {
      setLoading(true);
      let query = supabase.from(tab).select("*").eq("organisation_id", orgId);
      if (tab === "inventory") {
        query = supabase.from("inventory").select("*, product:products(name, sku)").eq("organisation_id", orgId);
      } else if (tab === "invoices") {
        query = supabase.from("invoices").select("*, order:orders(order_ref)").eq("organisation_id", orgId);
      } else if (tab === "payments") {
        query = supabase.from("payments").select("*, invoice:invoices(invoice_ref)").eq("organisation_id", orgId);
      } else if (tab === "orders") {
        query = supabase.from("orders").select("*, customer:customers(name)").eq("organisation_id", orgId);
      }
      const { data } = await query.order("created_at", { ascending: false });
      setRows(data ?? []);
      setLoading(false);
    })();
  }, [orgId, tab]);

  const handleUpload = async (file: File) => {
    if (!orgId) return;
    const validTypes = [".csv", ".xlsx", ".xls"];
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!validTypes.includes(ext)) {
      toast({ title: "Unsupported file", description: "Upload a CSV or Excel file.", variant: "error" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum 5MB.", variant: "error" });
      return;
    }
    setUploading(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const json: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet);
      if (json.length === 0) { toast({ title: "Empty file", variant: "error" }); setUploading(false); return; }
      const cols = Object.keys(json[0]).map((c) => c.toLowerCase());
      let inserted = 0;
      if (tab === "customers" && cols.includes("name")) {
        const rows = json.map((r) => ({
          organisation_id: orgId,
          name: String(r["name"] ?? ""),
          email: r["email"] ? String(r["email"]) : null,
          phone: r["phone"] ? String(r["phone"]) : null,
          credit_status: r["credit_status"] ? String(r["credit_status"]) : "active",
        })).filter((r) => r.name);
        const { data, error } = await supabase.from("customers").insert(rows).select();
        if (error) throw error;
        inserted = data?.length ?? 0;
      } else if (tab === "products" && cols.includes("sku") && cols.includes("name")) {
        const rows = json.map((r) => ({
          organisation_id: orgId,
          sku: String(r["sku"] ?? ""),
          name: String(r["name"] ?? ""),
          unit_price: Number(r["unit_price"] ?? r["price"] ?? 0),
        })).filter((r) => r.sku && r.name);
        const { data, error } = await supabase.from("products").insert(rows).select();
        if (error) throw error;
        inserted = data?.length ?? 0;
      } else {
        toast({ title: "Format not recognised", description: `For ${tab}, include the expected columns. Customers: name,email,phone. Products: sku,name,unit_price.`, variant: "error" });
        setUploading(false);
        return;
      }
      // Record document
      await supabase.from("documents").insert({
        organisation_id: orgId,
        name: file.name,
        file_type: ext,
        size_bytes: file.size,
        description: `Imported ${inserted} ${tab}`,
      });
      toast({ title: `Imported ${inserted} ${tab}`, variant: "success" });
      // refresh
      setTab((t) => t); // trigger effect via state change trick
      setLoading(true);
      const { data } = await supabase.from(tab).select("*").eq("organisation_id", orgId).order("created_at", { ascending: false });
      setRows(data ?? []);
      setLoading(false);
    } catch (err) {
      toast({ title: "Import failed", description: (err as Error).message, variant: "error" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const columns = (): string[] => {
    if (rows.length === 0) return [];
    const first = rows[0];
    return Object.keys(first).filter((k) => k !== "organisation_id");
  };

  const renderCell = (row: any, col: string) => {
    if (col === "lines") return Array.isArray(row[col]) ? `${row[col].length} line(s)` : "—";
    if (col === "customer" && row[col]) return row[col].name;
    if (col === "product" && row[col]) return `${row[col].sku} · ${row[col].name}`;
    if (col === "invoice" && row[col]) return row[col].invoice_ref;
    if (col === "order" && row[col]) return row[col].order_ref;
    if (col === "unit_price" || col === "amount" || col === "total") {
      const v = Number(row[col]);
      return isNaN(v) ? "—" : `₦${v.toLocaleString()}`;
    }
    if (col === "created_at" || col === "updated_at") return formatDateTime(row[col]);
    if (typeof row[col] === "object" && row[col] !== null) return JSON.stringify(row[col]).slice(0, 40);
    return String(row[col] ?? "—");
  };

  return (
    <div>
      <PageHeader
        title="Business data"
        description="The sandbox records the AI agent operates on — customers, products, inventory, orders, invoices and payments."
        actions={
          <div className="flex items-center gap-2">
            {(tab === "customers" || tab === "products") && (
              <>
                <button className="btn-outline btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Upload {tab}
                </button>
                <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])} />
              </>
            )}
            {can.canManage && <button className="btn-primary btn-sm" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Add</button>}
          </div>
        }
      />

      <div className="flex flex-wrap gap-1 border-b border-border mb-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-3 py-2 text-sm border-b-2 -mb-px transition-colors ${tab === t.key ? "border-primary text-primary font-medium" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="p-8 text-muted-foreground text-sm">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground text-sm">
            <Database className="w-8 h-8 mx-auto mb-2 opacity-40" />
            No {tab} yet. Load demo data from the Onboarding page, upload a file, or add manually.
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {columns().map((c) => (
                    <th key={c} className="text-left font-medium px-3 py-2 whitespace-nowrap">{c.replace(/_/g, " ")}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={row.id ?? i} className="border-b border-border last:border-0 hover:bg-muted/20">
                    {columns().map((c) => (
                      <td key={c} className="px-3 py-2 align-top max-w-[260px]">
                        {c === "status" ? <StatusBadge status={row[c]} /> : renderCell(row, c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AddModal tab={tab} open={addOpen} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); setTab((t) => t); }} />
    </div>
  );
}

function AddModal({ tab, open, onClose, onSaved }: { tab: TabKey; open: boolean; onClose: () => void; onSaved: () => void }) {
  const orgId = useOrgId();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const fields: Record<TabKey, { key: string; label: string; type?: string }[]> = {
    customers: [{ key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" }],
    products: [{ key: "sku", label: "SKU" }, { key: "name", label: "Name" }, { key: "unit_price", label: "Unit price", type: "number" }],
    inventory: [{ key: "product_id", label: "Product ID" }, { key: "quantity_on_hand", label: "Quantity", type: "number" }],
    orders: [{ key: "customer_id", label: "Customer ID" }, { key: "order_ref", label: "Order ref" }],
    invoices: [{ key: "order_id", label: "Order ID" }, { key: "amount", label: "Amount", type: "number" }],
    payments: [{ key: "invoice_id", label: "Invoice ID" }, { key: "amount", label: "Amount", type: "number" }, { key: "method", label: "Method" }],
  };

  const save = async () => {
    if (!orgId) return;
    setSaving(true);
    const payload: Record<string, unknown> = { organisation_id: orgId };
    for (const f of fields[tab]) {
      if (form[f.key]) {
        payload[f.key] = f.type === "number" ? Number(form[f.key]) : form[f.key];
      }
    }
    if (tab === "orders" || tab === "invoices" || tab === "payments") payload.status = "pending";
    const { error } = await supabase.from(tab).insert(payload);
    setSaving(false);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); return; }
    toast({ title: "Added", variant: "success" });
    setForm({});
    onSaved();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Add ${tab.slice(0, -1)}`}>
      <div className="space-y-3">
        {fields[tab].map((f) => (
          <label key={f.key} className="block">
            <span className="label">{f.label}</span>
            <input type={f.type ?? "text"} className="input" value={form[f.key] ?? ""} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} />
          </label>
        ))}
        <button className="btn-primary w-full" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
      </div>
    </Modal>
  );
}
