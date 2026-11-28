import { Link } from "react-router-dom";
import { ArrowRight, ClipboardList, Search, Sparkles, ShieldCheck, Settings2, Bot, Activity, RefreshCw } from "lucide-react";

const steps = [
  { icon: ClipboardList, title: "Business onboarding", text: "Create your workspace and tell us about your business: industry, size, departments and the software you already use." },
  { icon: Search, title: "Business system assessment", text: "We assess how orders, inventory, invoices and payments flow through your operations — using your data and your descriptions." },
  { icon: Sparkles, title: "Workflow analysis", text: "AI analyses your processes and produces structured findings: existing process, problem, evidence and proposed improvements." },
  { icon: Sparkles, title: "Identification of inefficiencies", text: "The platform distinguishes confirmed inefficiencies from possible ones and flags items needing further investigation." },
  { icon: Bot, title: "AI-generated improvement proposals", text: "For each opportunity, the AI produces a full automation proposal: tasks, data, triggers, risks and approval requirements." },
  { icon: ShieldCheck, title: "Human review and approval", text: "Your team reviews, corrects, rejects or requests changes. No proposal becomes an automation until you approve it." },
  { icon: Settings2, title: "Automation configuration", text: "Approved proposals become configured automations with explicit permissions and approval checkpoints." },
  { icon: Bot, title: "AI execution", text: "The agent executes the approved workflow in a controlled sandbox, pausing for human approval where required." },
  { icon: Activity, title: "Performance monitoring", text: "Track every run, success, failure and intervention. Audit logs keep a tamper-evident record." },
  { icon: RefreshCw, title: "Continuous optimisation", text: "Corrections you authorise feed back into the AI's context, improving future recommendations within your business." },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-4xl font-semibold tracking-tight">How it works</h1>
        <p className="text-muted-foreground mt-4">
          A structured ten-step process from onboarding to continuous optimisation —
          with humans in control throughout.
        </p>
      </div>

      <ol className="relative mt-12 border-l border-border ml-4 space-y-8">
        {steps.map((s, i) => (
          <li key={s.title} className="ml-6">
            <span className="absolute -left-[18px] grid place-items-center w-9 h-9 rounded-full bg-primary text-primary-foreground">
              <s.icon className="w-4 h-4" />
            </span>
            <div className="text-xs text-muted-foreground">Step {i + 1}</div>
            <h3 className="font-medium text-lg mt-0.5">{s.title}</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{s.text}</p>
          </li>
        ))}
      </ol>

      <div className="card p-8 text-center mt-16">
        <h2 className="text-2xl font-semibold">Start with an assessment</h2>
        <p className="text-muted-foreground mt-2 max-w-lg mx-auto">
          Create your workspace and complete a business assessment to see your first analysis.
        </p>
        <Link to="/signup" className="btn-primary mt-6">Get started <ArrowRight className="w-4 h-4" /></Link>
      </div>
    </div>
  );
}
