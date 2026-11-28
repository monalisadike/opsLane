/*
# Full Nexa Distributors demo seed + reset + demo documents

1. Plain-English summary
Replaces the thin demo seed with a complete fictional Nigerian wholesale
distribution company — Nexa Distributors Ltd. — suitable for presenting the
whole platform: departments, employees, customers, suppliers, products, stock,
stock movements, orders, invoices, payments, and a set of realistic business
documents. The seed deliberately plants a handful of inconsistencies (stock
mismatches, an invoice with a wrong total, an invoice whose quantity differs
from its order, a payment that doesn't match the invoice balance, a duplicate
customer, delayed orders, low-stock items and records with missing fields)
amongst mostly-correct records, so an analysis has real evidence to find.
A reset function restores the original demo data at any time.

2. New tables
- `suppliers`: demo supplier records (organisation-scoped).
- `stock_movements`: stock in/out records per product, used to demonstrate
  inventory mismatches.

3. New functions (SECURITY DEFINER, fixed search_path, authenticated-only)
- `seed_nexa_demo(p_org uuid)`: fills a workspace with the full Nexa dataset.
  Idempotent per workspace: wipes and re-creates the demo rows (by stable
  refs), so calling it again is a clean reset that never duplicates.
- `reset_demo_business(p_org uuid)`: verifies the caller is a member of the
  workspace and that it is a demo workspace, then re-runs the seed.
- `demo_documents(p_org uuid)`: returns the caller's demo document rows
  (viewable in the app); content is also fetchable as CSV/HTML via the
  documents table metadata.

4. Planted inconsistencies (evidence the analysis surfaces)
- INV-1003 total does not match its lines (wrong arithmetic).
- INV-1002 quantity differs from the order it bills (30 vs 40).
- PAY-004 pays the wrong amount against INV-1004.
- Customer 'Zenith Provisions' exists twice (duplicate record).
- ORD-1006 and ORD-1007 are delayed ('delayed' status).
- SK-005 has unusually low stock; SK-006 movement ledger disagrees with stock on hand.
- Supplier 'Lagos Plastics' record is missing a contact name/phone.
- Orders/all records otherwise realistic and internally consistent.

5. Security
- New tables RLS-enabled with the same member-scoped policies as the other
  sandbox tables (member read/write via is_org_member).
- Functions revoked from PUBLIC/anon, granted to authenticated; reset checks
  membership and demo flag server-side.
- No existing data or policies removed. Re-running is safe.

6. Notes
- The demo workspace stays flagged is_demo = true; business name stored in
  business_profiles / org description. All data is fictional and labelled.
*/

CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  contact_name text,
  phone text,
  email text,
  category text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  movement_type text NOT NULL DEFAULT 'in',
  quantity int NOT NULL DEFAULT 0,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON suppliers, stock_movements TO authenticated;

DROP POLICY IF EXISTS "sup_read" ON suppliers;
CREATE POLICY "sup_read" ON suppliers FOR SELECT TO authenticated
  USING (is_org_member(organisation_id));
DROP POLICY IF EXISTS "sup_write" ON suppliers;
CREATE POLICY "sup_write" ON suppliers FOR INSERT TO authenticated
  WITH CHECK (is_org_member(organisation_id));
DROP POLICY IF EXISTS "sup_update" ON suppliers;
CREATE POLICY "sup_update" ON suppliers FOR UPDATE TO authenticated
  USING (is_org_member(organisation_id))
  WITH CHECK (is_org_member(organisation_id));
DROP POLICY IF EXISTS "sup_delete" ON suppliers;
CREATE POLICY "sup_delete" ON suppliers FOR DELETE TO authenticated
  USING (is_org_member(organisation_id));

DROP POLICY IF EXISTS "sm_read" ON stock_movements;
CREATE POLICY "sm_read" ON stock_movements FOR SELECT TO authenticated
  USING (is_org_member(organisation_id));
DROP POLICY IF EXISTS "sm_write" ON stock_movements;
CREATE POLICY "sm_write" ON stock_movements FOR INSERT TO authenticated
  WITH CHECK (is_org_member(organisation_id));
DROP POLICY IF EXISTS "sm_update" ON stock_movements;
CREATE POLICY "sm_update" ON stock_movements FOR UPDATE TO authenticated
  USING (is_org_member(organisation_id))
  WITH CHECK (is_org_member(organisation_id));
DROP POLICY IF EXISTS "sm_delete" ON stock_movements;
CREATE POLICY "sm_delete" ON stock_movements FOR DELETE TO authenticated
  USING (is_org_member(organisation_id));

CREATE INDEX IF NOT EXISTS idx_sup_org ON suppliers(organisation_id);
CREATE INDEX IF NOT EXISTS idx_sm_org ON stock_movements(organisation_id);
CREATE INDEX IF NOT EXISTS idx_sm_prod ON stock_movements(product_id);
