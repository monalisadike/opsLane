import { supabase } from "./supabase";
import { useOrg } from "./org-context";

export const DEMO_ORG_NAME = "Demo Workspace";

export function isDemoOrg(org: { name?: string | null } | null | undefined): boolean {
  return !!org && org.name === DEMO_ORG_NAME;
}

export function useIsDemoOrg(): boolean {
  const { memberships, activeOrgId } = useOrg();
  const org = memberships.find((m) => m.organisation.id === activeOrgId)?.organisation;
  return isDemoOrg(org);
}

/**
 * Creates (or reuses) the caller's demo workspace and seeds it with sample
 * business data. Returns the organisation id.
 */
export async function createDemoWorkspace(): Promise<string> {
  const { data, error } = await supabase.rpc("create_demo_workspace");
  if (error) throw error;
  const orgId = (data as { organisation_id?: string } | null)?.organisation_id;
  if (!orgId) throw new Error("Demo workspace could not be created");
  return orgId;
}

/** Ensures the current org is the demo workspace and (re)seeds full Nexa data. */
export async function seedNexaDemo(orgId: string): Promise<void> {
  const { error } = await supabase.rpc("seed_nexa_demo", { p_org: orgId });
  if (error) throw error;
}

/** Resets the demo workspace to its original seeded state. */
export async function resetDemoBusiness(orgId: string): Promise<void> {
  const { error } = await supabase.rpc("reset_demo_business", { p_org: orgId });
  if (error) throw error;
}

/** Generates the CSV content for a named demo document, from live demo rows. */
export async function buildDemoDocument(orgId: string, name: string): Promise<string> {
  const rows: string[][] = [];
  const csv = (header: string[], data: (string | number)[][]) =>
    [header.join(","), ...data.map((r) => r.join(","))].join("\n");

  const money = (v: unknown) => `₦${Number(v ?? 0).toLocaleString()}`;

  if (name === "NEXA-inventory-register.csv") {
    const { data } = await supabase
      .from("inventory")
      .select("quantity_on_hand, product:products(sku, name, unit_price)")
      .eq("organisation_id", orgId);
    const invs = (data ?? []) as { quantity_on_hand: number; product: { sku: string; name: string; unit_price: number } }[];
    return csv(
      ["SKU", "Product", "Unit Price", "Qty On Hand", "Stock Value"],
      invs.map((i) => [i.product.sku, i.product.name, i.product.unit_price, i.quantity_on_hand, i.quantity_on_hand * i.product.unit_price]),
    );
  }
  if (name === "NEXA-sales-report-october.csv") {
    const { data } = await supabase
      .from("orders")
      .select("order_ref, status, total, source, customer:customers(name)")
      .eq("organisation_id", orgId);
    const ords = (data ?? []) as { order_ref: string; status: string; total: number; source: string; customer: { name: string } | null }[];
    return csv(
      ["Order Ref", "Customer", "Channel", "Status", "Total"],
      ords.map((o) => [o.order_ref, o.customer?.name ?? "", o.source, o.status, o.total]),
    );
  }
  if (name === "NEXA-customer-orders.csv") {
    const { data } = await supabase
      .from("orders")
      .select("order_ref, status, lines, total, customer:customers(name)")
      .eq("organisation_id", orgId);
    const ords = (data ?? []) as { order_ref: string; status: string; lines: { sku: string; quantity: number }[]; total: number; customer: { name: string } | null }[];
    return csv(
      ["Order Ref", "Customer", "Items", "Status", "Total"],
      ords.map((o) => [
        o.order_ref,
        o.customer?.name ?? "",
        (o.lines ?? []).map((l) => `${l.sku} x${l.quantity}`).join("; "),
        o.status,
        o.total,
      ]),
    );
  }
  if (name === "NEXA-supplier-records.csv") {
    const { data } = await supabase
      .from("suppliers")
      .select("name, contact_name, phone, email, category")
      .eq("organisation_id", orgId);
    return csv(
      ["Supplier", "Contact", "Phone", "Email", "Category"],
      (data ?? []).map((s: Record<string, string | null>) => [s.name ?? "", s.contact_name ?? "MISSING", s.phone ?? "MISSING", s.email ?? "MISSING", s.category ?? ""]),
    );
  }
  if (name === "NEXA-invoice-register.csv") {
    const { data } = await supabase
      .from("invoices")
      .select("invoice_ref, amount, status, order:orders(order_ref, lines, total)")
      .eq("organisation_id", orgId);
    const invs = (data ?? []) as { invoice_ref: string; amount: number; status: string; order: { order_ref: string; lines: { quantity: number }[]; total: number } | null }[];
    return csv(
      ["Invoice Ref", "Order Ref", "Order Total", "Invoice Amount", "Order Qty", "Status"],
      invs.map((i) => [
        i.invoice_ref,
        i.order?.order_ref ?? "",
        i.order?.total ?? 0,
        i.amount,
        (i.order?.lines ?? []).reduce((a, l) => a + l.quantity, 0),
        i.status,
      ]),
    );
  }
  if (name === "NEXA-payment-record.csv") {
    const { data } = await supabase
      .from("payments")
      .select("amount, method, status, invoice:invoices(invoice_ref, amount)")
      .eq("organisation_id", orgId);
    const pays = (data ?? []) as { amount: number; method: string; status: string; invoice: { invoice_ref: string; amount: number } | null }[];
    return csv(
      ["Invoice Ref", "Invoice Amount", "Paid", "Balance", "Method", "Status"],
      pays.map((p) => [p.invoice?.invoice_ref ?? "", p.invoice?.amount ?? 0, p.amount, (p.invoice?.amount ?? 0) - p.amount, p.method, p.status]),
    );
  }
  if (name === "NEXA-order-processing-sop.txt") {
    return [
      "NEXA DISTRIBUTORS LTD — FICTIONAL DEMONSTRATION DATA",
      "Order Processing Procedure (current, manual)",
      "",
      "1. Order arrives via WhatsApp, phone call or email.",
      "2. Sales rep types the order into the shared order spreadsheet.",
      "3. Sales rep calls the warehouse to confirm stock availability.",
      "4. Finance copies the order into an Excel invoice template and calculates the total by hand.",
      "5. Invoice is emailed to the customer as PDF.",
      "6. Customer pays by bank transfer; finance matches the bank alert to the invoice manually.",
      "7. Warehouse picks and dispatches the order; dispatch is logged on paper.",
      "8. Stock spreadsheet is updated at the end of the day.",
      "",
      "Known pain points: duplicate re-keying, phone-call stock checks, hand-calculated totals, manual payment matching.",
    ].join("\n");
  }

  void rows; void money;
  throw new Error("Unknown document");
}

/** Demo document catalogue shown in the UI. */
export const DEMO_DOCS: { name: string; label: string; description: string }[] = [
  { name: "NEXA-inventory-register.csv", label: "Inventory register", description: "Weekly stock register with quantities and stock values." },
  { name: "NEXA-sales-report-october.csv", label: "Sales report", description: "Sales by customer, channel and status, incl. delayed orders." },
  { name: "NEXA-customer-orders.csv", label: "Customer orders", description: "All orders with items, quantities and values." },
  { name: "NEXA-supplier-records.csv", label: "Supplier records", description: "Supplier contacts — one record has missing details." },
  { name: "NEXA-invoice-register.csv", label: "Invoice register", description: "Invoices cross-referenced to orders and quantities." },
  { name: "NEXA-payment-record.csv", label: "Payment record", description: "Payments matched to invoices with balances." },
  { name: "NEXA-order-processing-sop.txt", label: "Order-processing SOP", description: "The current manual step-by-step procedure staff follow." },
];
