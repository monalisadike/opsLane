import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Network,
  Sparkles,
  ShieldCheck,
  Bot,
  Activity,
  FileText,
  Settings,
  Bell,
  LogOut,
  Workflow,
  ChevronDown,
  Plug,
  Database,
  Users,
  ClipboardList,
  ScrollText,
  Menu,
  X,
  FlaskConical,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { useOrg } from "../lib/org-context";
import { supabase } from "../lib/supabase";
import { cn, initials } from "../lib/utils";
import { DEMO_ORG_NAME } from "../lib/demo";

const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/onboarding", label: "Onboarding", icon: ClipboardList },
  { to: "/app/integrations", label: "Integrations", icon: Plug },
  { to: "/app/data", label: "Business data", icon: Database },
  { to: "/app/demo-documents", label: "Demo documents", icon: FileText },
  { to: "/app/assessments", label: "Assessments", icon: Sparkles },
  { to: "/app/workflows", label: "Workflows", icon: Network },
  { to: "/app/recommendations", label: "Recommendations", icon: Workflow },
  { to: "/app/approvals", label: "Approvals", icon: ShieldCheck },
  { to: "/app/automations", label: "Automations", icon: Bot },
  { to: "/app/monitoring", label: "Monitoring", icon: Activity },
  { to: "/app/audit", label: "Audit logs", icon: ScrollText },
  { to: "/app/reports", label: "Reports", icon: FileText },
  { to: "/app/members", label: "Members", icon: Users },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export default function AppLayout() {
  const { profile, signOut } = useAuth();
  const { memberships, activeOrgId, activeRole, setActiveOrg } = useOrg();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [orgMenu, setOrgMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const activeOrg = memberships.find((m) => m.organisation.id === activeOrgId);
  const isDemo = activeOrg?.organisation.name === DEMO_ORG_NAME;

  useEffect(() => {
    if (!activeOrgId) return;
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("read", false)
      .then(({ count }) => setUnread(count ?? 0));
  }, [activeOrgId]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-card flex flex-col transition-transform md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-border">
          <Link to="/app" className="flex items-center gap-2 font-semibold">
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
              <Workflow className="w-5 h-5" />
            </span>
            OpsLane
          </Link>
          <button
            className="md:hidden btn-ghost btn-sm p-1"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Org switcher */}
        <div className="p-3 border-b border-border relative">
          <button
            onClick={() => setOrgMenu((v) => !v)}
            className="w-full flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm hover:bg-muted transition-colors"
          >
            <div className="text-left min-w-0">
              <div className="font-medium truncate flex items-center gap-1.5">
                <span className="truncate">{activeOrg?.organisation.name ?? "Select workspace"}</span>
                {isDemo && (
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-warning/15 text-warning text-[10px] font-medium px-1.5 py-0.5">
                    <FlaskConical className="w-3 h-3" /> Demo
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground capitalize">
                {activeRole ?? "—"}
              </div>
            </div>
            <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
          </button>
          {orgMenu && (
            <div className="absolute left-3 right-3 top-full mt-1 card shadow-lg z-10 py-1">
              {memberships.map((m) => (
                <button
                  key={m.organisation.id}
                  onClick={() => {
                    setActiveOrg(m.organisation.id);
                    setOrgMenu(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 text-sm hover:bg-muted flex items-center justify-between",
                    m.organisation.id === activeOrgId && "bg-muted"
                  )}
                >
                  <span className="truncate">{m.organisation.name}</span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {m.organisation.name === DEMO_ORG_NAME && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-warning/15 text-warning text-[10px] font-medium px-1.5 py-0.5">
                        <FlaskConical className="w-3 h-3" /> Demo
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground capitalize">{m.role}</span>
                  </span>
                </button>
              ))}
              <Link
                to="/onboarding/start"
                onClick={() => setOrgMenu(false)}
                className="block px-3 py-2 text-sm text-primary hover:bg-muted border-t border-border mt-1"
              >
                + New workspace
              </Link>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-border">
          <div className="text-xs text-muted-foreground px-2">
            {activeOrg?.organisation.industry ?? "—"} · {activeOrg?.organisation.country ?? "—"}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="md:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-card/80 backdrop-blur flex items-center justify-between px-4 gap-4">
          <button
            className="md:hidden btn-ghost btn-sm p-2"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1 flex items-center justify-center min-w-0">
            {isDemo && (
              <Link
                to="/app/monitoring"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 text-warning text-xs font-medium px-3 py-1 hover:bg-warning/20 transition-colors"
                title="This workspace uses sample data and simulated AI. Nothing connects to real systems."
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Demo Mode — simulated AI & sample data
              </Link>
            )}
          </div>
          <Link
            to="/app/notifications"
            className="relative btn-ghost btn-sm p-2"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unread > 0 && (
              <span className="absolute top-1 right-1 grid place-items-center min-w-[16px] h-4 px-1 rounded-full bg-error text-error-foreground text-[10px] font-medium">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>
          <div className="relative">
            <button
              onClick={() => setUserMenu((v) => !v)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted transition-colors"
            >
              <span className="grid place-items-center w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-medium">
                {initials(profile?.full_name || profile?.email || "U")}
              </span>
              <span className="hidden sm:block text-sm font-medium max-w-[140px] truncate">
                {profile?.full_name || profile?.email}
              </span>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </button>
            {userMenu && (
              <div className="absolute right-0 top-full mt-1 w-56 card shadow-lg z-20 py-1">
                <Link
                  to="/app/settings"
                  onClick={() => setUserMenu(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                >
                  <Settings className="w-4 h-4" /> Account settings
                </Link>
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted text-error"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        {isDemo && !bannerDismissed && (
          <div className="mx-4 mt-4 md:mx-6 md:mt-6 mb-0 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 flex items-start gap-3 max-w-7xl w-full md:ml-auto md:mr-auto">
            <FlaskConical className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <div className="text-sm flex-1 min-w-0">
              <span className="font-medium text-foreground">Demo Mode.</span>{" "}
              <span className="text-muted-foreground">
                This workspace runs on realistic sample data. AI analyses are simulated
                and agent runs execute inside the sandbox only — invoices, inventory and
                orders are never sent to real systems. Add your AI provider credentials
                later to switch to live analysis.
              </span>
            </div>
            <button
              className="btn-ghost btn-sm p-1 shrink-0"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss demo notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
