/*
# Sandbox business data: customers, products, inventory, orders, invoices, payments

These tables hold the demo business records the AI agent operates on for the
Order Processing Assistant automation. They are scoped per organisation so the
sandbox demonstrates tenant isolation end-to-end.

1. New Tables
- `customers` — business customers (name, email, phone, credit status).
- `products` — product catalog (sku, name, price).
- `inventory` — stock levels per product.
- `orders` — customer orders (status, total, lines stored as jsonb).
- `invoices` — invoices generated for orders.
- `payments` — payment records against invoices.

2. Security
- RLS-enabled, member read/write (any member can operate sandbox data; approvals gate execution).
*/

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  credit_status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  sku text NOT NULL,
  name text NOT NULL,
  unit_price numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity_on_hand int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  order_ref text,
  status text NOT NULL DEFAULT 'pending',
  lines jsonb NOT NULL DEFAULT '[]',
  total numeric(12,2) NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  invoice_ref text,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES invoices(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  method text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON customers, products, inventory, orders, invoices, payments TO authenticated;

-- Generic member read/write for sandbox tables
DROP POLICY IF EXISTS "cust_read" ON customers;
CREATE POLICY "cust_read" ON customers FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = customers.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "cust_write" ON customers;
CREATE POLICY "cust_write" ON customers FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = customers.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "cust_update" ON customers;
CREATE POLICY "cust_update" ON customers FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = customers.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = customers.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "cust_delete" ON customers;
CREATE POLICY "cust_delete" ON customers FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = customers.organisation_id AND m.user_id = auth.uid()));

DROP POLICY IF EXISTS "prod_read" ON products;
CREATE POLICY "prod_read" ON products FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = products.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "prod_write" ON products;
CREATE POLICY "prod_write" ON products FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = products.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "prod_update" ON products;
CREATE POLICY "prod_update" ON products FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = products.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = products.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "prod_delete" ON products;
CREATE POLICY "prod_delete" ON products FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = products.organisation_id AND m.user_id = auth.uid()));

DROP POLICY IF EXISTS "inv_read" ON inventory;
CREATE POLICY "inv_read" ON inventory FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = inventory.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "inv_write" ON inventory;
CREATE POLICY "inv_write" ON inventory FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = inventory.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "inv_update" ON inventory;
CREATE POLICY "inv_update" ON inventory FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = inventory.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = inventory.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "inv_delete" ON inventory;
CREATE POLICY "inv_delete" ON inventory FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = inventory.organisation_id AND m.user_id = auth.uid()));

DROP POLICY IF EXISTS "ord_read" ON orders;
CREATE POLICY "ord_read" ON orders FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = orders.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ord_write" ON orders;
CREATE POLICY "ord_write" ON orders FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = orders.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ord_update" ON orders;
CREATE POLICY "ord_update" ON orders FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = orders.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = orders.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "ord_delete" ON orders;
CREATE POLICY "ord_delete" ON orders FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = orders.organisation_id AND m.user_id = auth.uid()));

DROP POLICY IF EXISTS "inv2_read" ON invoices;
CREATE POLICY "inv2_read" ON invoices FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = invoices.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "inv2_write" ON invoices;
CREATE POLICY "inv2_write" ON invoices FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = invoices.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "inv2_update" ON invoices;
CREATE POLICY "inv2_update" ON invoices FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = invoices.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = invoices.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "inv2_delete" ON invoices;
CREATE POLICY "inv2_delete" ON invoices FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = invoices.organisation_id AND m.user_id = auth.uid()));

DROP POLICY IF EXISTS "pay_read" ON payments;
CREATE POLICY "pay_read" ON payments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = payments.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "pay_write" ON payments;
CREATE POLICY "pay_write" ON payments FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = payments.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "pay_update" ON payments;
CREATE POLICY "pay_update" ON payments FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = payments.organisation_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = payments.organisation_id AND m.user_id = auth.uid()));
DROP POLICY IF EXISTS "pay_delete" ON payments;
CREATE POLICY "pay_delete" ON payments FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM memberships m WHERE m.organisation_id = payments.organisation_id AND m.user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_cust_org ON customers(organisation_id);
CREATE INDEX IF NOT EXISTS idx_prod_org ON products(organisation_id);
CREATE INDEX IF NOT EXISTS idx_inv_prod ON inventory(product_id);
CREATE INDEX IF NOT EXISTS idx_ord_org ON orders(organisation_id);
CREATE INDEX IF NOT EXISTS idx_inv2_ord ON invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_pay_inv ON payments(invoice_id);
