import { Link } from "react-router-dom";
import {
  ArrowRight,
  Search,
  Sparkles,
  ShieldCheck,
  Bot,
  Network,
  FileSpreadsheet,
  Building2,
  Truck,
  Banknote,
  Factory,
  ShoppingCart,
  CheckCircle2,
  Eye,
  PenLine,
  PlayCircle,
  FlaskConical,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-primary/5 to-transparent" />
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <span className="badge-primary mb-4">Managed AI automation service</span>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-tight">
                Understand your business. Optimise your processes.{" "}
                <span className="text-primary">Let AI do the work.</span>
              </h1>
              <p className="text-lg text-muted-foreground mt-5 max-w-xl">
                We help businesses identify operational inefficiencies and deploy
                intelligent AI agents that execute approved tasks across their
                existing systems.
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-8">
                <Link to="/signup" className="btn-primary">
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/signup?demo=1" className="btn-outline">
                  <FlaskConical className="w-4 h-4" /> Try the interactive demo
                </Link>
                <Link to="/how-it-works" className="btn-outline">
                  <PlayCircle className="w-4 h-4" /> See how it works
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-8 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-success" /> Human-in-the-loop</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-success" /> Works with your existing tools</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-success" /> Sandbox-first</span>
              </div>
            </div>
            <HeroPreview />
          </div>
        </div>
      </section>

      <HowItWorks />
      <AnalysisSection />
      <AutomationSection />
      <SupervisionSection />
      <SupportedOps />
      <IndustriesSection />
      <BenefitsSection />
      <CTASection />
    </div>
  );
}

function HeroPreview() {
  return (
    <div className="card p-4 shadow-xl">
      <div className="flex items-center gap-2 mb-3">
        <span className="grid place-items-center w-7 h-7 rounded-md bg-primary/10 text-primary"><Bot className="w-4 h-4" /></span>
        <div className="text-sm font-medium">Order Processing Assistant</div>
        <span className="badge-success ml-auto">Approved</span>
      </div>
      <div className="space-y-2.5 text-sm">
        {[
          { label: "Extract order details", state: "done" },
          { label: "Validate customer", state: "done" },
          { label: "Check inventory", state: "done" },
          { label: "Calculate total", state: "done" },
          { label: "Prepare invoice", state: "awaiting" },
          { label: "Request approval", state: "pending" },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-2">
            {s.state === "done" && <CheckCircle2 className="w-4 h-4 text-success" />}
            {s.state === "awaiting" && <ShieldCheck className="w-4 h-4 text-warning" />}
            {s.state === "pending" && <div className="w-4 h-4 rounded-full border-2 border-border" />}
            <span className={s.state === "pending" ? "text-muted-foreground" : ""}>{s.label}</span>
            {s.state === "awaiting" && <span className="badge-warning ml-auto">Approval</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Search, title: "Assess", text: "We map how your business actually operates today — departments, tools, and workflows." },
    { icon: Sparkles, title: "Analyse", text: "AI identifies inefficiencies, bottlenecks and automation opportunities with evidence." },
    { icon: ShieldCheck, title: "Approve", text: "Your team reviews, corrects and approves every proposal before anything runs." },
    { icon: Bot, title: "Execute", text: "Approved AI agents carry out tasks across your systems in a controlled sandbox." },
    { icon: Network, title: "Monitor", text: "Track every execution, intervention and outcome. Continuously improve." },
  ];
  return (
    <section className="border-b border-border py-16">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-3xl font-semibold tracking-tight text-center">How the platform works</h2>
        <p className="text-muted-foreground text-center mt-3 max-w-2xl mx-auto">
          A structured process that keeps humans in control at every step.
        </p>
        <div className="grid md:grid-cols-5 gap-4 mt-10">
          {steps.map((s, i) => (
            <div key={s.title} className="card p-5">
              <div className="grid place-items-center w-10 h-10 rounded-lg bg-primary/10 text-primary mb-3">
                <s.icon className="w-5 h-5" />
              </div>
              <div className="text-xs text-muted-foreground">Step {i + 1}</div>
              <div className="font-medium mt-0.5">{s.title}</div>
              <p className="text-sm text-muted-foreground mt-2">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AnalysisSection() {
  return (
    <section className="border-b border-border py-16">
      <div className="mx-auto max-w-6xl px-4 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <span className="badge-primary mb-3">Business workflow analysis</span>
          <h2 className="text-3xl font-semibold tracking-tight">Understand how your business really operates</h2>
          <p className="text-muted-foreground mt-4">
            Before proposing anything, the platform gathers how orders, inventory,
            invoices and payments actually flow through your business. AI then
            produces structured findings — each with the existing process, the
            problem, evidence, and a proposed improvement.
          </p>
          <ul className="mt-5 space-y-2 text-sm">
            {["Identify repetitive manual tasks", "Find delays between departments", "Spot duplicate data entry", "Locate operational bottlenecks"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <div className="text-sm font-medium mb-3">Sample finding</div>
          <div className="text-xs text-muted-foreground">Department: Sales · Confidence: Medium</div>
          <div className="mt-3 text-sm">
            <div className="font-medium">Manual order entry across spreadsheets</div>
            <p className="text-muted-foreground mt-1">
              Sales staff receive orders via WhatsApp and re-enter them into a
              sales spreadsheet. Duplicate data entry leads to transcription
              errors and delayed order confirmation.
            </p>
            <div className="mt-3 text-xs">
              <span className="badge-warning">Possible inefficiency</span>{" "}
              <span className="badge-muted">Inferred by AI</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AutomationSection() {
  return (
    <section className="border-b border-border py-16 bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 grid md:grid-cols-2 gap-10 items-center">
        <div className="order-2 md:order-1 card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Bot className="w-5 h-5 text-primary" />
            <span className="font-medium">Order Processing Assistant</span>
          </div>
          <ol className="text-sm space-y-1.5 list-decimal list-inside text-muted-foreground">
            <li>Receive a new order</li>
            <li>Extract order information</li>
            <li>Validate product quantities</li>
            <li>Check available inventory</li>
            <li>Prepare an invoice</li>
            <li>Request approval where required</li>
            <li>Record the approved order</li>
            <li>Update inventory</li>
            <li>Notify relevant employees</li>
          </ol>
        </div>
        <div className="order-1 md:order-2">
          <span className="badge-primary mb-3">AI-powered automation</span>
          <h2 className="text-3xl font-semibold tracking-tight">AI agents that do the work — not just recommend</h2>
          <p className="text-muted-foreground mt-4">
            Unlike tools that only suggest what to automate, OpsLane agents
            execute approved tasks. Each proposal lists exactly what the AI will
            do, what data it uses, and where human approval is required. Nothing
            runs until you say so.
          </p>
        </div>
      </div>
    </section>
  );
}

function SupervisionSection() {
  const perms = [
    { icon: Eye, title: "Observe", text: "AI can access authorised information and analyse workflows." },
    { icon: PenLine, title: "Propose", text: "AI recommends actions and prepares tasks, but cannot execute them." },
    { icon: PlayCircle, title: "Execute", text: "AI performs explicitly permitted actions, subject to approval policies." },
  ];
  return (
    <section className="border-b border-border py-16">
      <div className="mx-auto max-w-6xl px-4">
        <div className="text-center max-w-2xl mx-auto">
          <span className="badge-primary mb-3">Human supervision & control</span>
          <h2 className="text-3xl font-semibold tracking-tight">You stay in control. Always.</h2>
          <p className="text-muted-foreground mt-3">
            Three permission levels keep the AI within bounds you define. Approve,
            reject, correct or modify anything the AI proposes.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-4 mt-10">
          {perms.map((p) => (
            <div key={p.title} className="card p-5">
              <div className="grid place-items-center w-10 h-10 rounded-lg bg-primary/10 text-primary mb-3">
                <p.icon className="w-5 h-5" />
              </div>
              <div className="font-medium">{p.title}</div>
              <p className="text-sm text-muted-foreground mt-2">{p.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SupportedOps() {
  const ops = [
    "Order processing", "Inventory updates", "Invoice generation",
    "Supplier coordination", "Payment tracking", "Operational reporting", "Customer order notifications",
  ];
  return (
    <section className="border-b border-border py-16 bg-muted/30">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-3xl font-semibold tracking-tight text-center">Supported business operations</h2>
        <p className="text-muted-foreground text-center mt-3 max-w-2xl mx-auto">
          Designed to work alongside your existing software — not replace it.
        </p>
        <div className="flex flex-wrap justify-center gap-2 mt-8">
          {ops.map((op) => (
            <span key={op} className="badge-primary px-3 py-1.5 text-sm">{op}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

function IndustriesSection() {
  const items = [
    { icon: Truck, title: "Distribution", text: "Our initial focus — order processing, inventory, invoicing and supplier coordination.", featured: true },
    { icon: Building2, title: "Logistics", text: "Shipments, dispatch and delivery tracking workflows." },
    { icon: Banknote, title: "Banking", text: "Back-office reconciliation and document processing." },
    { icon: Factory, title: "Manufacturing", text: "Production scheduling and materials coordination." },
    { icon: ShoppingCart, title: "Retail", text: "Reordering, pricing updates and stock reconciliation." },
  ];
  return (
    <section className="border-b border-border py-16">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-3xl font-semibold tracking-tight text-center">Industries we serve</h2>
        <p className="text-muted-foreground text-center mt-3 max-w-2xl mx-auto">
          We start with distribution businesses and expand from there.
        </p>
        <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-4 mt-10">
          {items.map((i) => (
            <div key={i.title} className={`card p-5 ${i.featured ? "ring-1 ring-primary/40" : ""}`}>
              <i.icon className="w-6 h-6 text-primary" />
              <div className="font-medium mt-3">{i.title}</div>
              <p className="text-sm text-muted-foreground mt-1">{i.text}</p>
              {i.featured && <div className="badge-primary mt-3">Current focus</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function BenefitsSection() {
  const benefits = [
    "See exactly how your operations work today",
    "Identify inefficiencies with evidence, not guesswork",
    "Approve every AI action before it runs",
    "Correct the AI when it gets something wrong",
    "Run automations in a safe sandbox first",
    "Track every execution and outcome",
  ];
  return (
    <section className="border-b border-border py-16 bg-muted/30">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-3xl font-semibold tracking-tight text-center">What you get</h2>
        <div className="grid md:grid-cols-2 gap-3 mt-10 max-w-3xl mx-auto">
          {benefits.map((b) => (
            <div key={b} className="flex items-start gap-3 card p-4">
              <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
              <span className="text-sm">{b}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-4xl px-4 text-center">
        <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">
          Ready to understand and optimise your operations?
        </h2>
        <p className="text-muted-foreground mt-4 max-w-xl mx-auto">
          Start by creating your workspace and completing a business assessment, or
          explore first with a demo workspace full of sample data.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
          <Link to="/signup" className="btn-primary">Get Started <ArrowRight className="w-4 h-4" /></Link>
          <Link to="/signup?demo=1" className="btn-outline"><FlaskConical className="w-4 h-4" /> Try the demo</Link>
          <Link to="/contact" className="btn-outline">Request an assessment</Link>
        </div>
      </div>
    </section>
  );
}
