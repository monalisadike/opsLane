import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./lib/auth";
import { useOrg } from "./lib/org-context";
import AppLayout from "./components/app-layout";
import PublicLayout from "./components/public-layout";
import LandingPage from "./pages/public/Landing";
import HowItWorksPage from "./pages/public/HowItWorks";
import SolutionsPage from "./pages/public/Solutions";
import AboutPage from "./pages/public/About";
import ContactPage from "./pages/public/Contact";
import LoginPage from "./pages/auth/Login";
import SignupPage from "./pages/auth/Signup";
import DashboardPage from "./pages/app/Dashboard";
import OnboardingPage from "./pages/app/Onboarding";
import IntegrationsPage from "./pages/app/Integrations";
import DataPage from "./pages/app/Data";
import DemoDocumentsPage from "./pages/app/DemoDocuments";
import AssessmentsPage from "./pages/app/Assessments";
import AssessmentDetailPage from "./pages/app/AssessmentDetail";
import WorkflowsPage from "./pages/app/Workflows";
import WorkflowDetailPage from "./pages/app/WorkflowDetail";
import RecommendationsPage from "./pages/app/Recommendations";
import RecommendationDetailPage from "./pages/app/RecommendationDetail";
import ApprovalsPage from "./pages/app/Approvals";
import AutomationsPage from "./pages/app/Automations";
import AutomationDetailPage from "./pages/app/AutomationDetail";
import MonitoringPage from "./pages/app/Monitoring";
import AuditLogsPage from "./pages/app/AuditLogs";
import ReportsPage from "./pages/app/Reports";
import NotificationsPage from "./pages/app/Notifications";
import SettingsPage from "./pages/app/Settings";
import MembersPage from "./pages/app/Members";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground">Loading…</div>;
  if (!user) return <Navigate to="/login" state={{ from: loc }} replace />;
  return <>{children}</>;
}

function RequireOrg({ children }: { children: React.ReactNode }) {
  const { memberships, loading } = useOrg();
  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground">Loading workspace…</div>;
  if (memberships.length === 0) return <Navigate to="/onboarding/start" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/solutions" element={<SolutionsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Route>

      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      <Route
        path="/app"
        element={
          <RequireAuth>
            <RequireOrg>
              <AppLayout />
            </RequireOrg>
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="onboarding" element={<OnboardingPage />} />
        <Route path="integrations" element={<IntegrationsPage />} />
        <Route path="data" element={<DataPage />} />
        <Route path="demo-documents" element={<DemoDocumentsPage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="assessments/:id" element={<AssessmentDetailPage />} />
        <Route path="workflows" element={<WorkflowsPage />} />
        <Route path="workflows/:id" element={<WorkflowDetailPage />} />
        <Route path="recommendations" element={<RecommendationsPage />} />
        <Route path="recommendations/:id" element={<RecommendationDetailPage />} />
        <Route path="approvals" element={<ApprovalsPage />} />
        <Route path="automations" element={<AutomationsPage />} />
        <Route path="automations/:id" element={<AutomationDetailPage />} />
        <Route path="monitoring" element={<MonitoringPage />} />
        <Route path="audit" element={<AuditLogsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="members" element={<MembersPage />} />
      </Route>

      <Route
        path="/onboarding/start"
        element={
          <RequireAuth>
            <OnboardingStart />
          </RequireAuth>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function OnboardingStart() {
  return <OnboardingPage startMode />;
}
