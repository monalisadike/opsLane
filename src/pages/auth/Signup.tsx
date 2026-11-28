import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, FlaskConical } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";
import { supabase } from "../../lib/supabase";
import { createDemoWorkspace, DEMO_ORG_NAME } from "../../lib/demo";
import { useOrg } from "../../lib/org-context";
import { AuthShell } from "./Login";

export default function SignupPage() {
  const { signUp, signIn } = useAuth();
  const { refresh } = useOrg();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const demoMode = params.get("demo") === "1";
  const [form, setForm] = useState({ full_name: "", email: "", password: "", company: "" });
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast({ title: "Password too short", description: "Use at least 6 characters.", variant: "error" });
      return;
    }
    setLoading(true);
    try {
      await signUp(form.email, form.password, form.full_name);
      const { data: authUser } = await supabase.auth.getUser();
      if (!authUser.user) throw new Error("Account created but session is missing. Try signing in.");

      if (demoMode) {
        const orgId = await createDemoWorkspace();
        localStorage.setItem("opslane.activeOrg", orgId);
      } else {
        // Idempotent: reuses the workspace if one already exists for this user
        const { data: orgId, error } = await supabase.rpc("ensure_user_workspace", {
          p_name: form.company || form.full_name + "'s Workspace",
        });
        if (error) throw error;
        if (orgId) localStorage.setItem("opslane.activeOrg", orgId);
      }

      await signIn(form.email, form.password);
      // Reload the workspace list so the app sees the new workspace immediately
      await refresh();

      toast({
        title: demoMode ? "Demo workspace ready" : "Account created",
        description: demoMode
          ? "Explore OpsLane with sample data and simulated AI — nothing touches real systems."
          : "Welcome to OpsLane.",
        variant: "success",
      });
      navigate(demoMode ? "/app" : "/onboarding/start");
    } catch (err) {
      toast({ title: "Sign up failed", description: (err as Error).message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Start by creating a workspace for your business">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="label">Full name</span>
          <input className="input" required value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Work email</span>
          <input type="email" className="input" required value={form.email} onChange={(e) => set("email", e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Password</span>
          <input type="password" className="input" required minLength={6} value={form.password} onChange={(e) => set("password", e.target.value)} />
        </label>
        {!demoMode && (
          <label className="block">
            <span className="label">Company / business name</span>
            <input className="input" value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="e.g. Ajah Distributors Ltd" />
          </label>
        )}
        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account…</> : demoMode ? "Create account & open demo" : "Create account"}
        </button>
        {demoMode && (
          <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-muted-foreground flex gap-2.5">
            <FlaskConical className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <span>
              You'll get a <span className="font-medium text-foreground">{DEMO_ORG_NAME}</span> with a sample
              distribution business. AI analyses are simulated and agent runs stay in the
              sandbox — nothing connects to real systems.
            </span>
          </div>
        )}
      </form>
      <p className="text-sm text-muted-foreground text-center mt-6">
        Already have an account? <Link to="/login" className="text-primary font-medium">Sign in</Link>
      </p>
    </AuthShell>
  );
}
