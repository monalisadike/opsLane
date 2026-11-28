import { Link } from "react-router-dom";
import { ArrowRight, ShoppingCart, Package, FileText, Truck, CreditCard, BarChart3, Bell, Building2 } from "lucide-react";

const ops = [
  { icon: ShoppingCart, title: "Order processing", text: "Extract order details, validate customers and quantities, and prepare records for approval." },
  { icon: Package, title: "Inventory updates", text: "Check stock levels and update inventory after approved orders — without manual spreadsheet re-entry." },
  { icon: FileText, title: "Invoice generation", text: "Generate invoices from approved orders with a controlled numbering scheme." },
  { icon: Truck, title: "Supplier coordination", text: "Prepare and queue supplier communications based on stock thresholds and orders." },
  { icon: CreditCard, title: "Payment tracking", text: "Match payments to invoices and flag shortfalls for review." },
  { icon: BarChart3, title: "Operational reporting", text: "Compile daily order, inventory and fulfilment summaries from live records." },
  { icon: Bell, title: "Customer order notifications", text: "Notify customers when orders are confirmed and dispatched." },
];

export default function SolutionsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <div className="text-center max-w-2xl mx-auto">
        <span className="badge-primary mb-3">Solutions</span>
        <h1 className="text-4xl font-semibold tracking-tight">Automation for distribution businesses</h1>
        <p className="text-muted-foreground mt-4">
          Our initial focus is distribution — wholesalers and distributors moving
          products to retailers. Here are the automation opportunities we tackle first.
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-12">
        {ops.map((o) => (
          <div key={o.title} className="card p-5">
            <div className="grid place-items-center w-10 h-10 rounded-lg bg-primary/10 text-primary mb-3">
              <o.icon className="w-5 h-5" />
            </div>
            <div className="font-medium">{o.title}</div>
            <p className="text-sm text-muted-foreground mt-2">{o.text}</p>
          </div>
        ))}
      </div>

      <div className="card p-8 mt-12">
        <div className="flex items-start gap-4">
          <div className="grid place-items-center w-12 h-12 rounded-lg bg-primary/10 text-primary shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Beyond distribution</h2>
            <p className="text-muted-foreground mt-2">
              The platform is built to expand into logistics, banking, insurance,
              manufacturing and other sectors. If your industry shares the pattern
              of repetitive, cross-system operational tasks, OpsLane can be adapted
              to it. Talk to us about your use case.
            </p>
            <Link to="/contact" className="btn-outline mt-4 inline-flex">
              Talk to us <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
