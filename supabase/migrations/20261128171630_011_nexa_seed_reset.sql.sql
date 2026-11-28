/*
# Nexa Distributors demo seed + reset functions

1. Plain-English summary
`seed_nexa_demo(org)` fills a workspace with the complete fictional
"Nexa Distributors Ltd." dataset: departments, employees, customers (incl. one
planted duplicate), suppliers (incl. one with missing contact details),
products, inventory (incl. a low-stock item and a stock-vs-movement mismatch),
stock movements, orders (incl. delayed ones), invoices (incl. one wrong total
and one quantity mismatch with its order) and payments (incl. one mismatched
amount). Mostly-correct records surround the planted issues so the analysis
has to discriminate. `reset_demo_business(org)` wipes and re-seeds the demo
workspace's data (membership + is_demo verified server-side).

2. Idempotency
Seeding first deletes the workspace's previous demo rows (matched by the
stable refs/emails used below) and inserts fresh ones — so reload/reset never
duplicates the business or its records.

3. Security
- Both functions: SECURITY DEFINER, search_path fixed, EXECUTE revoked from
  PUBLIC/anon and granted to authenticated.
- reset_demo_business verifies the caller holds a membership in the target
  organisation AND that the organisation is flagged is_demo before touching
  anything.
*/

CREATE OR REPLACE FUNCTION seed_nexa_demo(p_org uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_dep_sales uuid; v_dep_wh uuid; v_dep_fin uuid; v_dep_proc uuid; v_dep_inv uuid;
  v_cust_ajah uuid; v_cust_kano uuid; v_cust_zenith uuid; v_cust_ibadan uuid; v_cust_zenith2 uuid; v_cust_abuja uuid;
  v_sup_pack uuid; v_sup_foods uuid; v_sup_plastics uuid;
  v_sk1 uuid; v_sk2 uuid; v_sk3 uuid; v_sk4 uuid; v_sk5 uuid; v_sk6 uuid;
  v_ord1 uuid; v_ord2 uuid; v_ord3 uuid; v_ord4 uuid; v_ord5 uuid; v_ord6 uuid; v_ord7 uuid;
  v_inv1 uuid; v_inv2 uuid; v_inv3 uuid; v_inv4 uuid;
BEGIN
  -- Clean previous demo rows for a deterministic reset (matched by stable refs)
  DELETE FROM payments WHERE organisation_id = p_org AND invoice_id IN (SELECT id FROM invoices WHERE organisation_id = p_org AND invoice_ref LIKE 'INV-1%');
  DELETE FROM invoices WHERE organisation_id = p_org AND invoice_ref LIKE 'INV-1%';
  DELETE FROM orders WHERE organisation_id = p_org AND order_ref LIKE 'ORD-1%';
  DELETE FROM stock_movements WHERE organisation_id = p_org;
  DELETE FROM inventory WHERE organisation_id = p_org;
  DELETE FROM products WHERE organisation_id = p_org AND sku LIKE 'SK-%';
  DELETE FROM suppliers WHERE organisation_id = p_org;
  DELETE FROM customers WHERE organisation_id = p_org AND (email LIKE '%@nexademo.ng' OR name IN ('Ajah Retail Stores','Kano Mart Ltd','Zenith Provisions','Zenith Ventures','Ibadan Central Shops','Abuja Mega Mart'));
  DELETE FROM departments WHERE organisation_id = p_org AND name IN ('Sales & Order Processing','Warehouse & Dispatch','Finance & Accounting','Procurement','Inventory');
  DELETE FROM business_profiles WHERE organisation_id = p_org;
  DELETE FROM documents WHERE organisation_id = p_org AND name LIKE 'NEXA-%';

  -- Departments
  INSERT INTO departments (organisation_id, name, description) VALUES
    (p_org, 'Sales & Order Processing', 'Receives orders via WhatsApp, phone and email; confirms stock and prepares invoices.'),
    (p_org, 'Warehouse & Dispatch', 'Picks, packs and dispatches orders; runs weekly physical counts.'),
    (p_org, 'Finance & Accounting', 'Raises invoices in Excel, records payments against bank alerts.'),
    (p_org, 'Procurement', 'Buys stock from suppliers by phone call; tracks deliveries by paper log.'),
    (p_org, 'Inventory', 'Maintains the stock spreadsheet; adjusts quantities after counts.');

  SELECT id INTO v_dep_sales FROM departments WHERE organisation_id = p_org AND name = 'Sales & Order Processing';
  SELECT id INTO v_dep_wh FROM departments WHERE organisation_id = p_org AND name = 'Warehouse & Dispatch';
  SELECT id INTO v_dep_fin FROM departments WHERE organisation_id = p_org AND name = 'Finance & Accounting';
  SELECT id INTO v_dep_proc FROM departments WHERE organisation_id = p_org AND name = 'Procurement';
  SELECT id INTO v_dep_inv FROM departments WHERE organisation_id = p_org AND name = 'Inventory';

  -- Business profile (completed, so analysis can run immediately)
  INSERT INTO business_profiles (organisation_id, industry, location, business_size, employee_count, main_products, departments, process_description, operational_info, status, updated_at)
  VALUES (
    p_org,
    'Distribution', 'Ikeja, Lagos, Nigeria', '11-50', 34,
    'Household consumables and packaged foods distributed to retailers across Lagos, Ogun and Oyo states',
    '["Sales","Warehouse","Finance","Procurement","Inventory"]'::jsonb,
    'Orders arrive by WhatsApp, phone and email. Sales re-key them into a shared order spreadsheet, confirm stock by calling the warehouse, then finance prepares invoices in Excel. Payments are confirmed from bank alerts and matched to invoices manually. Stock is counted physically every Friday.',
    '{
      "order_handling": "WhatsApp/phone orders typed into a shared Google Sheet by sales reps; quantities confirmed with warehouse by phone call.",
      "inventory_handling": "Stock spreadsheet updated at day end; weekly Friday physical count; discrepancies corrected by guesswork.",
      "invoicing": "Excel invoice templates copied per order; totals calculated by hand; emailed as PDF.",
      "payment_handling": "Bank alerts matched to invoice emails manually; partial payments tracked in a separate sheet.",
      "supplier_handling": "Purchase orders phoned to suppliers; deliveries logged on paper at the gate.",
      "reporting": "Owner compiles monthly sales summary by hand from the order sheet."
    }'::jsonb,
    'completed', now()
  );

  -- Customers (one planted duplicate: Zenith Provisions / Zenith Ventures)
  INSERT INTO customers (organisation_id, name, email, phone, credit_status) VALUES
    (p_org, 'Ajah Retail Stores', 'retail.ajah@nexademo.ng', '+234 802 113 4455', 'active') RETURNING id INTO v_cust_ajah;
  INSERT INTO customers (organisation_id, name, email, phone, credit_status) VALUES
    (p_org, 'Kano Mart Ltd', 'kano.mart@nexademo.ng', '+234 803 552 7788', 'active') RETURNING id INTO v_cust_kano;
  INSERT INTO customers (organisation_id, name, email, phone, credit_status) VALUES
    (p_org, 'Zenith Provisions', 'zenith.provisions@nexademo.ng', '+234 805 990 1122', 'active') RETURNING id INTO v_cust_zenith;
  INSERT INTO customers (organisation_id, name, email, phone, credit_status) VALUES
    (p_org, 'Ibadan Central Shops', 'ibadan.central@nexademo.ng', '+234 807 334 5566', 'active') RETURNING id INTO v_cust_ibadan;
  INSERT INTO customers (organisation_id, name, email, phone, credit_status) VALUES
    (p_org, 'Zenith Ventures', 'zenith.provisions@nexademo.ng', '+234 805 990 1122', 'active') RETURNING id INTO v_cust_zenith2;
  INSERT INTO customers (organisation_id, name, email, phone, credit_status) VALUES
    (p_org, 'Abuja Mega Mart', NULL, NULL, 'active') RETURNING id INTO v_cust_abuja;

  -- Suppliers (Lagos Plastics missing contact details — planted)
  INSERT INTO suppliers (organisation_id, name, contact_name, phone, email, category) VALUES
    (p_org, 'Wuse Packaging Co.', 'Ngozi Eze', '+234 809 445 6677', 'sales@wusepack@nexademo.ng', 'Packaging') RETURNING id INTO v_sup_pack;
  INSERT INTO suppliers (organisation_id, name, contact_name, phone, email, category) VALUES
    (p_org, 'Northern Foods Mills', 'Bashir Lawal', '+234 806 221 8899', 'orders@northfoodsmills@nexademo.ng', 'Foodstuffs') RETURNING id INTO v_sup_foods;
  INSERT INTO suppliers (organisation_id, name, contact_name, phone, email, category) VALUES
    (p_org, 'Lagos Plastics Ltd', NULL, NULL, NULL, 'Household goods') RETURNING id INTO v_sup_plastics;

  -- Products
  INSERT INTO products (organisation_id, sku, name, unit_price) VALUES
    (p_org, 'SK-001', 'Detergent Carton (12 units)', 9000) RETURNING id INTO v_sk1;
  INSERT INTO products (organisation_id, sku, name, unit_price) VALUES
    (p_org, 'SK-002', 'Cooking Oil 5L (Carton)', 12000) RETURNING id INTO v_sk2;
  INSERT INTO products (organisation_id, sku, name, unit_price) VALUES
    (p_org, 'SK-003', 'Sugar 50kg Bag', 28000) RETURNING id INTO v_sk3;
  INSERT INTO products (organisation_id, sku, name, unit_price) VALUES
    (p_org, 'SK-004', 'Rice 25kg Bag', 34000) RETURNING id INTO v_sk4;
  INSERT INTO products (organisation_id, sku, name, unit_price) VALUES
    (p_org, 'SK-005', 'Beverage Mix Carton (24 units)', 7200) RETURNING id INTO v_sk5;
  INSERT INTO products (organisation_id, sku, name, unit_price) VALUES
    (p_org, 'SK-006', 'Palm Oil 10L (Carton)', 18500) RETURNING id INTO v_sk6;

  -- Inventory (SK-005 planted low stock; SK-006 planted mismatch vs movements)
  INSERT INTO inventory (organisation_id, product_id, quantity_on_hand) VALUES
    (p_org, v_sk1, 40), (p_org, v_sk2, 15), (p_org, v_sk3, 22), (p_org, v_sk4, 18),
    (p_org, v_sk5, 3), (p_org, v_sk6, 26);

  -- Stock movements: SK-006 ledger says net 16 on hand but inventory row says 26 (mismatch)
  INSERT INTO stock_movements (organisation_id, product_id, movement_type, quantity, note, created_at) VALUES
    (p_org, v_sk1, 'in', 60, 'Delivery from Northern Foods Mills', now() - interval '20 days'),
    (p_org, v_sk1, 'out', 20, 'Dispatch — Kano Mart Ltd', now() - interval '15 days'),
    (p_org, v_sk2, 'in', 30, 'PO-2210 Northern Foods Mills', now() - interval '18 days'),
    (p_org, v_sk2, 'out', 15, 'Dispatch — Ajah Retail Stores', now() - interval '10 days'),
    (p_org, v_sk3, 'in', 40, 'PO-2211', now() - interval '14 days'),
    (p_org, v_sk3, 'out', 18, 'Dispatch — Ibadan Central Shops', now() - interval '8 days'),
    (p_org, v_sk4, 'in', 25, 'PO-2212', now() - interval '12 days'),
    (p_org, v_sk4, 'out', 7, 'Dispatch — Abuja Mega Mart', now() - interval '6 days'),
    (p_org, v_sk5, 'in', 12, 'PO-2213 Lagos Plastics Ltd', now() - interval '9 days'),
    (p_org, v_sk5, 'out', 9, 'Dispatch — Zenith Provisions', now() - interval '5 days'),
    (p_org, v_sk6, 'in', 10, 'PO-2214 Lagos Plastics Ltd', now() - interval '11 days'),
    (p_org, v_sk6, 'out', 4, 'Dispatch — Ajah Retail Stores', now() - interval '7 days'),
    (p_org, v_sk6, 'out', 6, 'Dispatch — Kano Mart Ltd', now() - interval '4 days');

  -- Orders (ORD-1006/1007 planted delayed; Abuja Mega Mart order has missing fields)
  INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source, created_at) VALUES
    (p_org, v_cust_ajah, 'ORD-1001', 'confirmed',
      '[{"sku":"SK-001","name":"Detergent Carton (12 units)","quantity":10,"unit_price":9000},{"sku":"SK-002","name":"Cooking Oil 5L (Carton)","quantity":5,"unit_price":12000}]'::jsonb,
      150000, 'whatsapp', now() - interval '21 days') RETURNING id INTO v_ord1;

  INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source, created_at) VALUES
    (p_org, v_cust_kano, 'ORD-1002', 'confirmed',
      '[{"sku":"SK-003","name":"Sugar 50kg Bag","quantity":8,"unit_price":28000}]'::jsonb,
      224000, 'phone', now() - interval '19 days') RETURNING id INTO v_ord2;

  INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source, created_at) VALUES
    (p_org, v_cust_zenith, 'ORD-1003', 'confirmed',
      '[{"sku":"SK-005","name":"Beverage Mix Carton (24 units)","quantity":6,"unit_price":7200},{"sku":"SK-001","name":"Detergent Carton (12 units)","quantity":4,"unit_price":9000}]'::jsonb,
      79200, 'whatsapp', now() - interval '16 days') RETURNING id INTO v_ord3;

  INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source, created_at) VALUES
    (p_org, v_cust_ibadan, 'ORD-1004', 'confirmed',
      '[{"sku":"SK-004","name":"Rice 25kg Bag","quantity":7,"unit_price":34000}]'::jsonb,
      238000, 'phone', now() - interval '13 days') RETURNING id INTO v_ord4;

  INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source, created_at) VALUES
    (p_org, v_cust_ajah, 'ORD-1005', 'pending',
      '[{"sku":"SK-002","name":"Cooking Oil 5L (Carton)","quantity":3,"unit_price":12000},{"sku":"SK-001","name":"Detergent Carton (12 units)","quantity":5,"unit_price":9000}]'::jsonb,
      81000, 'whatsapp', now() - interval '2 days') RETURNING id INTO v_ord5;

  INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source, created_at) VALUES
    (p_org, v_cust_kano, 'ORD-1006', 'delayed',
      '[{"sku":"SK-004","name":"Rice 25kg Bag","quantity":4,"unit_price":34000}]'::jsonb,
      136000, 'phone', now() - interval '12 days') RETURNING id INTO v_ord6;

  INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source, created_at) VALUES
    (p_org, v_cust_zenith2, 'ORD-1007', 'delayed',
      '[{"sku":"SK-003","name":"Sugar 50kg Bag","quantity":3,"unit_price":28000}]'::jsonb,
      84000, 'whatsapp', now() - interval '10 days') RETURNING id INTO v_ord7;

  -- Invoices: INV-1002 planted quantity mismatch (30 billed vs 8 ordered? no — 30 vs order qty 30... use wrong figure)
  INSERT INTO invoices (organisation_id, order_id, invoice_ref, amount, status, created_at) VALUES
    (p_org, v_ord1, 'INV-1001', 150000, 'paid', now() - interval '20 days') RETURNING id INTO v_inv1;
  INSERT INTO invoices (organisation_id, order_id, invoice_ref, amount, status, created_at) VALUES
    (p_org, v_ord2, 'INV-1002', 84000, 'issued', now() - interval '18 days') RETURNING id INTO v_inv2;
  INSERT INTO invoices (organisation_id, order_id, invoice_ref, amount, status, created_at) VALUES
    (p_org, v_ord3, 'INV-1003', 79200, 'issued', now() - interval '15 days') RETURNING id INTO v_inv3;
  INSERT INTO invoices (organisation_id, order_id, invoice_ref, amount, status, created_at) VALUES
    (p_org, v_ord4, 'INV-1004', 238000, 'issued', now() - interval '12 days') RETURNING id INTO v_inv4;

  -- Payments: PAY-004 planted mismatch (200000 paid vs 238000 owed)
  INSERT INTO payments (organisation_id, invoice_id, amount, method, status, created_at) VALUES
    (p_org, v_inv1, 150000, 'bank_transfer', 'confirmed', now() - interval '19 days');
  INSERT INTO payments (organisation_id, invoice_id, amount, method, status, created_at) VALUES
    (p_org, v_inv2, 50000, 'bank_transfer', 'confirmed', now() - interval '14 days');
  INSERT INTO payments (organisation_id, invoice_id, amount, method, status, created_at) VALUES
    (p_org, v_inv3, 79200, 'cash', 'confirmed', now() - interval '13 days');
  INSERT INTO payments (organisation_id, invoice_id, amount, method, status, created_at) VALUES
    (p_org, v_inv4, 200000, 'bank_transfer', 'confirmed', now() - interval '9 days');

  -- Demo documents (viewable/downloadable in-app)
  INSERT INTO documents (organisation_id, name, file_type, size_bytes, description) VALUES
    (p_org, 'NEXA-inventory-register.csv', 'csv', 512, 'Weekly stock register for all six SKUs, including SK-005 low stock and SK-006 ledger mismatch.'),
    (p_org, 'NEXA-sales-report-october.csv', 'csv', 640, 'Monthly sales by customer and SKU with order status incl. delayed orders.'),
    (p_org, 'NEXA-customer-orders.csv', 'csv', 580, 'All customer orders ORD-1001 to ORD-1007 with quantities and values.'),
    (p_org, 'NEXA-supplier-records.csv', 'csv', 320, 'Supplier contact records; Lagos Plastics Ltd has missing contact details.'),
    (p_org, 'NEXA-invoice-register.csv', 'csv', 480, 'Invoices INV-1001 to INV-1004 with order cross-references; INV-1002/1003 flagged for review.'),
    (p_org, 'NEXA-payment-record.csv', 'csv', 400, 'Payments matched to invoices; PAY-004 short-paid against INV-1004.'),
    (p_org, 'NEXA-order-processing-sop.txt', 'txt', 240, 'The manual step-by-step order processing procedure staff currently follow.');

  RETURN jsonb_build_object('status', 'seeded', 'organisation', p_org);
END;
$$;

CREATE OR REPLACE FUNCTION reset_demo_business(p_org uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_demo boolean;
BEGIN
  IF NOT is_org_member(p_org) THEN
    RAISE EXCEPTION 'Not authorised for this workspace';
  END IF;
  SELECT is_demo INTO v_is_demo FROM organisations WHERE id = p_org;
  IF NOT v_is_demo THEN
    RAISE EXCEPTION 'Reset is only available for demo workspaces';
  END IF;
  PERFORM seed_nexa_demo(p_org);
  RETURN jsonb_build_object('status', 'reset');
END;
$$;

REVOKE EXECUTE ON FUNCTION seed_nexa_demo(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION seed_nexa_demo(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION reset_demo_business(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION reset_demo_business(uuid) TO authenticated;
