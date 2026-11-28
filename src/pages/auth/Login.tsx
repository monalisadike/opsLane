import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Workflow, Loader2 } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signIn(email, password);
      toast({ title: "Welcome back", variant: "success" });
      const dest = (loc.state as { from?: { pathname?: string } })?.from?.pathname || "/app";
      navigate(dest);
    } catch (err) {
      toast({ title: "Sign in failed", description: (err as Error).message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Welcome back to OpsLane">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="label">Email</span>
          <input type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Password</span>
          <input type="password" className="input" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in…</> : "Sign in"}
        </button>
      </form>
      <p className="text-sm text-muted-foreground text-center mt-6">
        Don't have an account? <Link to="/signup" className="text-primary font-medium">Sign up</Link>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 bg-foreground text-card">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <span className="grid place-items-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
            <Workflow className="w-5 h-5" />
          </span>
          OpsLane
        </Link>
        <div>
          <h2 className="text-3xl font-semibold leading-tight">
            Understand your business. Optimise your processes. Let AI do the work.
          </h2>
          <p className="text-card/70 mt-4 max-w-md">
            AI-powered analysis and automation that executes approved tasks under
            human supervision.
          </p>
        </div>
        <div className="text-sm text-card/60">© {new Date().getFullYear()} OpsLane</div>
      </div>
      <div className="flex flex-col justify-center px-6 py-12">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" className="flex items-center gap-2 font-semibold lg:hidden mb-8">
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
              <Workflow className="w-5 h-5" />
            </span>
            OpsLane
          </Link>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-muted-foreground mt-1">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
