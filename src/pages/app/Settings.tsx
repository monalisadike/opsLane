import { useEffect, useState } from "react";
import { Settings, ShieldCheck, Save, Loader2, AlertCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { useOrg } from "../../lib/org-context";
import { useCan } from "../../lib/actions";
import { useToast } from "../../lib/toast";
import { Card, PageHeader } from "../../components/ui";

export default function SettingsPage() {
  const { profile, refreshProfile } = useAuth();
  const { memberships, activeOrgId } = useOrg();
  const can = useCan();
  const toast = useToast();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [policy, setPolicy] = useState<any>(null);
  const [policyForm, setPolicyForm] = useState({ requires_approval_actions: "", auto_actions: "", forbidden_actions: "", financial_limit: 500000 });

  useEffect(() => {
    setName(profile?.full_name ?? "");
  }, [profile]);

  useEffect(() => {
    if (!activeOrgId) return;
    (async () => {
      const { data } = await supabase.from("approval_policies").select("*").eq("organisation_id", activeOrgId).maybeSingle();
      setPolicy(data);
      if (data) {
        setPolicyForm({
          requires_approval_actions: (data.requires_approval_actions ?? []).join(", "),
          auto_actions: (data.auto_actions ?? []).join(", "),
          forbidden_actions: (data.forbidden_actions ?? []).join(", "),
          financial_limit: data.financial_limit ?? 500000,
        });
      }
    })();
  }, [activeOrgId]);

  const saveProfile = async () => {
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ full_name: name }).eq("id", profile?.id);
    setSaving(false);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); return; }
    await refreshProfile();
    toast({ title: "Profile updated", variant: "success" });
  };

  const savePolicy = async () => {
    if (!activeOrgId || !can.canManage) return;
    setSaving(true);
    const payload = {
      organisation_id: activeOrgId,
      name: "Default Policy",
      requires_approval_actions: policyForm.requires_approval_actions.split(",").map((s) => s.trim()).filter(Boolean),
      auto_actions: policyForm.auto_actions.split(",").map((s) => s.trim()).filter(Boolean),
      forbidden_actions: policyForm.forbidden_actions.split(",").map((s) => s.trim()).filter(Boolean),
      financial_limit: Number(policyForm.financial_limit),
      required_roles: ["owner", "admin", "manager"],
      escalation_rules: { if_rejected: "notify_requester" },
    };
    const op = policy ? supabase.from("approval_policies").update(payload).eq("id", policy.id) : supabase.from("approval_policies").insert(payload);
    const { error } = await op;
    setSaving(false);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); return; }
    toast({ title: "Policy saved", variant: "success" });
  };

  const activeOrg = memberships.find((m) => m.organisation.id === activeOrgId);

  return (
    <div>
      <PageHeader title="Settings" description="Manage your account and workspace configuration." />

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <div className="font-medium mb-4">Account</div>
          <label className="block mb-3">
            <span className="label">Full name</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block mb-3">
            <span className="label">Email</span>
            <input className="input" value={profile?.email ?? ""} disabled />
          </label>
          <button className="btn-primary btn-sm" onClick={saveProfile} disabled={saving}>{saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save profile</button>
        </Card>

        <Card>
          <div className="font-medium mb-4">Workspace</div>
          <div className="space-y-2 text-sm">
            <Row label="Name" value={activeOrg?.organisation.name} />
            <Row label="Industry" value={activeOrg?.organisation.industry} />
            <Row label="Location" value={activeOrg?.organisation.country} />
            <Row label="Your role" value={can.role} />
          </div>
        </Card>

        {can.canManage && (
          <Card className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <span className="font-medium">Approval policy</span>
            </div>
            <div className="text-sm text-muted-foreground mb-4 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              Control which actions need approval, which run automatically, and which are never permitted. Financial transfers and deletions must never run autonomously.
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="label">Actions requiring approval (comma separated)</span>
                <input className="input" value={policyForm.requires_approval_actions} onChange={(e) => setPolicyForm((p) => ({ ...p, requires_approval_actions: e.target.value }))} />
              </label>
              <label className="block">
                <span className="label">Auto-allowed actions</span>
                <input className="input" value={policyForm.auto_actions} onChange={(e) => setPolicyForm((p) => ({ ...p, auto_actions: e.target.value }))} />
              </label>
              <label className="block">
                <span className="label">Forbidden actions</span>
                <input className="input" value={policyForm.forbidden_actions} onChange={(e) => setPolicyForm((p) => ({ ...p, forbidden_actions: e.target.value }))} />
              </label>
              <label className="block">
                <span className="label">Financial limit (₦)</span>
                <input type="number" className="input" value={policyForm.financial_limit} onChange={(e) => setPolicyForm((p) => ({ ...p, financial_limit: Number(e.target.value) }))} />
              </label>
            </div>
            <button className="btn-primary btn-sm mt-4" onClick={savePolicy} disabled={saving}>{saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save policy</button>
          </Card>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-center justify-between border-b border-border last:border-0 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value || "—"}</span>
    </div>
  );
}
