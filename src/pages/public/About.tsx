import { Link } from "react-router-dom";
import { Target, Eye, Compass, ArrowRight } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">About OpsLane</h1>
      <p className="text-muted-foreground mt-4 text-lg">
        We build AI that understands how a business operates — and then carries out
        approved tasks within it, under human supervision.
      </p>

      <div className="grid md:grid-cols-3 gap-4 mt-10">
        <div className="card p-5">
          <Target className="w-6 h-6 text-primary" />
          <div className="font-medium mt-3">Mission</div>
          <p className="text-sm text-muted-foreground mt-1">
            Help businesses understand and improve their operations by combining
            AI-powered analysis with agents that execute approved tasks.
          </p>
        </div>
        <div className="card p-5">
          <Eye className="w-6 h-6 text-primary" />
          <div className="font-medium mt-3">Principle</div>
          <p className="text-sm text-muted-foreground mt-1">
            Humans stay in control. AI proposes; people approve, reject and correct.
            Every action is logged and auditable.
          </p>
        </div>
        <div className="card p-5">
          <Compass className="w-6 h-6 text-primary" />
          <div className="font-medium mt-3">Vision</div>
          <p className="text-sm text-muted-foreground mt-1">
            Begin as a managed service for distribution businesses, then grow into a
            scalable platform businesses use across industries and markets.
          </p>
        </div>
      </div>

      <div className="prose prose-sm mt-10 max-w-none text-muted-foreground">
        <p>
          OpsLane exists because most businesses run on a tangle of spreadsheets,
          messaging apps and legacy software. The people who keep operations
          moving spend hours on repetitive, error-prone tasks that software was
          supposed to solve.
        </p>
        <p>
          We believe AI can do more than recommend improvements. It can carry out
          approved work — safely, transparently, and within boundaries that people
          define. That is what we are building.
        </p>
        <p>
          We start small: distribution businesses that want to streamline order
          processing, inventory and invoicing. From there, the same architecture
          extends to logistics, manufacturing, banking and beyond.
        </p>
      </div>

      <div className="card p-6 mt-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="font-medium">Want to learn more?</div>
          <div className="text-sm text-muted-foreground">Request an assessment and we'll be in touch.</div>
        </div>
        <Link to="/contact" className="btn-primary">Contact us <ArrowRight className="w-4 h-4" /></Link>
      </div>
    </div>
  );
}
