import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Database, Loader2, CheckCircle2, ArrowRight, Wand2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { useOrg } from "../../lib/org-context";
import { useToast } from "../../lib/toast";
import { useCan } from "../../lib/actions";
import { Card, PageHeader, StatusBadge } from "../../components/ui";
import { ensureWorkspaceId } from "../../lib/workspace";

export default function OnboardingPage({ startMode = false }: { startMode?: boolean }) {
  const { user } = useAuth();
  const { memberships, activeOrgId, setActiveOrg, refresh } = useOrg();
  const toast = useToast();
  const navigate = useNavigate();
  const can = useCan();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Determine target org
  const targetOrgId = startMode ? null : activeOrgId;

  const [form, setForm] = useState({
    industry: "Distribution",
    location: "Nigeria",
    business_size: "11-50",
    employee_count: 25,
    main_products: "",
    departments: ["Sales", "Warehouse", "Finance", "Management"],
    process_description: "",
    order_handling: "",
    inventory_handling: "",
    invoicing: "",
    payment_handling: "",
    supplier_handling: "",
    reporting: "",
    systems: [{ name: "", category: "", purpose: "" }],
  });

  useEffect(() => {
    if (!targetOrgId) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("business_profiles")
        .select("*")
        .eq("organisation_id", targetOrgId)
        .maybeSingle();
      setProfile(data);
      if (data) {
        setForm((p) => ({
          ...p,
          industry: data.industry ?? p.industry,
          location: data.location ?? p.location,
          business_size: data.business_size ?? p.business_size,
          employee_count: data.employee_count ?? p.employee_count,
          main_products: data.main_products ?? "",
          departments: data.departments ?? p.departments,
          process_description: data.process_description ?? "",
          order_handling: data.operational_info?.order_handling ?? "",
          inventory_handling: data.operational_info?.inventory_handling ?? "",
          invoicing: data.operational_info?.invoicing ?? "",
          payment_handling: data.operational_info?.payment_handling ?? "",
          supplier_handling: data.operational_info?.supplier_handling ?? "",
          reporting: data.operational_info?.reporting ?? "",
        }));
      }
      setLoading(false);
    })();
  }, [targetOrgId]);

  const set = (k: keyof typeof form, v: any) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!targetOrgId) return;
    setSaving(true);
    const payload = {
      organisation_id: targetOrgId,
      industry: form.industry,
      location: form.location,
      business_size: form.business_size,
      employee_count: Number(form.employee_count),
      main_products: form.main_products,
      departments: form.departments,
      process_description: form.process_description,
      operational_info: {
        order_handling: form.order_handling,
        inventory_handling: form.inventory_handling,
        invoicing: form.invoicing,
        payment_handling: form.payment_handling,
        supplier_handling: form.supplier_handling,
        reporting: form.reporting,
      },
      status: "completed",
      updated_at: new Date().toISOString(),
    };
    const op = profile
      ? supabase.from("business_profiles").update(payload).eq("id", profile.id)
      : supabase.from("business_profiles").insert(payload);
    const { error } = await op;
    setSaving(false);
    if (error) {
      toast({ title: "Save failed", description: error.message, variant: "error" });
      return;
    }
    toast({ title: "Assessment info saved", variant: "success" });
    navigate("/app/assessments");
  };

  const loadDemo = async () => {
    setSeeding(true);
    try {
      // Resolve the workspace server-side: reuses the existing workspace or
      // creates one if signup's step was missed, so retries never duplicate.
      const orgId = await ensureWorkspaceId();
      if (!orgId) {
        toast({ title: "Sign in required", description: "Please sign in again, then try loading the demo data.", variant: "error" });
        return;
      }
      const { error } = await supabase.rpc("seed_demo_business", { p_org: orgId });
      if (error) {
        toast({ title: "Demo data failed", description: error.message, variant: "error" });
        return;
      }
      toast({ title: "Demo business loaded", description: "A distribution business scenario is ready in your workspace.", variant: "success" });
      if (startMode) {
        setActiveOrg(orgId);
        await refresh();
        navigate("/app");
      } else {
        await refresh();
      }
    } catch (err) {
      toast({ title: "Demo data failed", description: (err as Error).message, variant: "error" });
    } finally {
      setSeeding(false);
    }
  };

  if (startMode) {
    return <StartOnboarding onContinue={loadDemo} seeding={seeding} hasOrg={memberships.length > 0} />;
  }

  if (loading) return <div className="text-muted-foreground">Loading…</div>;
  if (!can.canManage) {
    return <div className="card p-8 text-sm text-muted-foreground">Only owners and admins can edit business profile information.</div>;
  }

  return (
    <div>
      <PageHeader title="Business onboarding" description="Tell us how your business operates so the AI can analyse it accurately." />

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 space-y-4">
          <SectionTitle icon={Sparkles} title="Business information" />
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Industry">
              <select className="select" value={form.industry} onChange={(e) => set("industry", e.target.value)}>
                {["Distribution", "Logistics", "Banking", "Insurance", "Manufacturing", "Retail", "Other"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </Field>
            <Field label="Location">
              <input className="input" value={form.location} onChange={(e) => set("location", e.target.value)} />
            </Field>
            <Field label="Business size">
              <select className="select" value={form.business_size} onChange={(e) => set("business_size", e.target.value)}>
                {["1-10", "11-50", "51-200", "201-500", "500+"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </Field>
            <Field label="Number of employees">
              <input type="number" className="input" value={form.employee_count} onChange={(e) => set("employee_count", Number(e.target.value))} />
            </Field>
          </div>
          <Field label="Main products or services">
            <input className="input" value={form.main_products} onChange={(e) => set("main_products", e.target.value)} placeholder="e.g. Household consumables distributed to retailers" />
          </Field>
          <Field label="Departments (comma separated)">
            <input className="input" value={form.departments.join(", ")} onChange={(e) => set("departments", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
          </Field>

          <SectionTitle icon={Database} title="Operational information" />
          <Field label="Describe your overall process in your own words">
            <textarea className="textarea" rows={3} value={form.process_description} onChange={(e) => set("process_description", e.target.value)} />
          </Field>
          <Field label="How do you receive orders?">
            <textarea className="textarea" rows={2} value={form.order_handling} onChange={(e) => set("order_handling", e.target.value)} placeholder="e.g. Customers send orders via WhatsApp and phone calls" />
          </Field>
          <Field label="How do you manage inventory?">
            <textarea className="textarea" rows={2} value={form.inventory_handling} onChange={(e) => set("inventory_handling", e.target.value)} />
          </Field>
          <Field label="How do you generate invoices?">
            <textarea className="textarea" rows={2} value={form.invoicing} onChange={(e) => set("invoicing", e.target.value)} />
          </Field>
          <Field label="How do you record payments?">
            <textarea className="textarea" rows={2} value={form.payment_handling} onChange={(e) => set("payment_handling", e.target.value)} />
          </Field>
          <Field label="How do you manage suppliers?">
            <textarea className="textarea" rows={2} value={form.supplier_handling} onChange={(e) => set("supplier_handling", e.target.value)} />
          </Field>
          <Field label="How do you generate reports?">
            <textarea className="textarea" rows={2} value={form.reporting} onChange={(e) => set("reporting", e.target.value)} />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <button className="btn-primary" onClick={save} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <>Save & run assessment <ArrowRight className="w-4 h-4" /></>}
            </button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <SectionTitle icon={Wand2} title="Quick demo setup" />
            <p className="text-sm text-muted-foreground mt-2">
              Load a realistic distribution business scenario with customers, products,
              inventory, a sample order, an assessment, a workflow map and a ready
              automation. Great for exploring the platform quickly.
            </p>
            <button className="btn-outline w-full mt-4" onClick={loadDemo} disabled={seeding}>
              {seeding ? <><Loader2 className="w-4 h-4 animate-spin" /> Loading…</> : "Load demo business data"}
            </button>
          </Card>
          {profile && (
            <Card>
              <div className="text-sm font-medium mb-2">Assessment status</div>
              <StatusBadge status={profile.status} />
              <div className="text-xs text-muted-foreground mt-2">Last updated: {new Date(profile.updated_at).toLocaleString()}</div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function StartOnboarding({ onContinue, seeding, hasOrg }: { onContinue: () => void; seeding: boolean; hasOrg: boolean }) {
  const { profile } = useAuth();
  return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="max-w-lg w-full">
        <div className="text-center">
          <div className="grid place-items-center w-14 h-14 rounded-full bg-primary/10 text-primary mx-auto">
            <Sparkles className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-semibold mt-4">Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}</h1>
          <p className="text-muted-foreground mt-2">
            Your workspace is ready. To get started, you can complete a business
            assessment from scratch, or load a demo distribution business to explore
            the platform immediately.
          </p>
        </div>

        <div className="grid gap-3 mt-8">
          <button onClick={onContinue} disabled={seeding} className="card p-5 text-left hover:ring-1 hover:ring-primary/40 transition-all">
            <div className="flex items-center gap-3">
              <Wand2 className="w-6 h-6 text-primary" />
              <div className="flex-1">
                <div className="font-medium">Load demo business</div>
                <div className="text-sm text-muted-foreground">Explore with a ready-made distribution scenario</div>
              </div>
              {seeding ? <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /> : <ArrowRight className="w-5 h-5 text-muted-foreground" />}
            </div>
          </button>

          {hasOrg && (
            <div className="card p-5 text-left flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-success" />
              <div className="flex-1">
                <div className="font-medium">Complete assessment yourself</div>
                <div className="text-sm text-muted-foreground">Enter your business details manually</div>
              </div>
              <a href="/app/onboarding" className="btn-outline btn-sm">Go</a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, title }: { icon: React.ComponentType<{ className?: string }>; title: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-border pb-2">
      <Icon className="w-4 h-4 text-primary" />
      <span className="font-medium">{title}</span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
