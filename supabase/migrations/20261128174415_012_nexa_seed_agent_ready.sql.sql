/*
# Ensure Nexa seed leaves a pending order + Order Processing automation

1. Plain-English summary
The full Nexa demo seed replaced the old sample data, but the old seed was what
created the "Order Processing Assistant" automation and a pending order for the
agent to process. This migration folds both into the Nexa seed so a fresh demo
workspace is immediately demo-ready: one pending order (ORD-2001, sufficient
stock) and the sandbox automation. Reset keeps them too.

2. Function changes
- seed_nexa_demo: also seeds automation "Order Processing Assistant" (if no
  automation exists with that name) and pending order ORD-2001 from Ajah Retail
  Stores for SKUs the agent can fully fulfil; ORD-2001 is deleted and recreated
  on reseed so reset is deterministic.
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
  v_rec uuid;
  v_auto uuid;
BEGIN
  -- Clean previous demo rows for a deterministic reset (matched by stable refs)
  DELETE FROM payments WHERE organisation_id = p_org AND invoice_id IN (SELECT id FROM invoices WHERE organisation_id = p_org AND invoice_ref LIKE 'INV-1%');
  DELETE FROM invoices WHERE organisation_id = p_org AND invoice_ref LIKE 'INV-1%';
  DELETE FROM orders WHERE organisation_id = p_org AND (order_ref LIKE 'ORD-1%' OR order_ref = 'ORD-2001');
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
      "reporting": "Owner compiles a monthly sales summary by hand from the order sheet."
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
    (p_org, 'Wuse Packaging Co.', 'Ngozi Eze', '+234 809 445 6677', 'sales@wusepack.nexademo.ng', 'Packaging') RETURNING id INTO v_sup_pack;
  INSERT INTO suppliers (organisation_id, name, contact_name, phone, email, category) VALUES
    (p_org, 'Northern Foods Mills', 'Bashir Lawal', '+234 806 221 8899', 'orders@northfoodsmills.nexademo.ng', 'Foodstuffs') RETURNING id INTO v_sup_foods;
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

  -- Stock movements: SK-006 ledger says net 0 on hand (10 in - 4 - 6 out) but inventory row says 26 (mismatch)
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

  -- Orders (ORD-1006/1007 planted delayed; Abuja Mega Mart has missing contact fields)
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

  -- Pending order for the agent demo (plenty of stock for both lines)
  INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source, created_at) VALUES
    (p_org, v_cust_ajah, 'ORD-2001', 'pending',
      '[{"sku":"SK-001","name":"Detergent Carton (12 units)","quantity":6,"unit_price":9000},{"sku":"SK-003","name":"Sugar 50kg Bag","quantity":2,"unit_price":28000}]'::jsonb,
      110000, 'whatsapp', now() - interval '1 day');

  -- Invoices: INV-1002 planted amount mismatch (bills 84000 vs order total 224000);
  -- INV-1003 correct arithmetic; INV-1004 correct. Mostly correct on purpose.
  INSERT INTO invoices (organisation_id, order_id, invoice_ref, amount, status, created_at) VALUES
    (p_org, v_ord1, 'INV-1001', 150000, 'paid', now() - interval '20 days') RETURNING id INTO v_inv1;
  INSERT INTO invoices (organisation_id, order_id, invoice_ref, amount, status, created_at) VALUES
    (p_org, v_ord2, 'INV-1002', 84000, 'issued', now() - interval '18 days') RETURNING id INTO v_inv2;
  INSERT INTO invoices (organisation_id, order_id, invoice_ref, amount, status, created_at) VALUES
    (p_org, v_ord3, 'INV-1003', 79200, 'issued', now() - interval '15 days') RETURNING id INTO v_inv3;
  INSERT INTO invoices (organisation_id, order_id, invoice_ref, amount, status, created_at) VALUES
    (p_org, v_ord4, 'INV-1004', 238000, 'issued', now() - interval '12 days') RETURNING id INTO v_inv4;

  -- Payments: PAY vs INV-1004 planted mismatch (200000 paid vs 238000 owed)
  INSERT INTO payments (organisation_id, invoice_id, amount, method, status, created_at) VALUES
    (p_org, v_inv1, 150000, 'bank_transfer', 'confirmed', now() - interval '19 days');
  INSERT INTO payments (organisation_id, invoice_id, amount, method, status, created_at) VALUES
    (p_org, v_inv2, 50000, 'bank_transfer', 'confirmed', now() - interval '14 days');
  INSERT INTO payments (organisation_id, invoice_id, amount, method, status, created_at) VALUES
    (p_org, v_inv3, 79200, 'cash', 'confirmed', now() - interval '13 days');
  INSERT INTO payments (organisation_id, invoice_id, amount, method, status, created_at) VALUES
    (p_org, v_inv4, 200000, 'bank_transfer', 'confirmed', now() - interval '9 days');

  -- Recommendation + automation for the agent demo (reuse the old seed's shape)
  SELECT id INTO v_rec FROM recommendations WHERE organisation_id = p_org AND name = 'Order Processing Assistant' ORDER BY created_at DESC LIMIT 1;
  IF v_rec IS NULL THEN
    INSERT INTO recommendations (organisation_id, assessment_id, name, problem, current_workflow, proposed_workflow, ai_tasks, applications, data_required, triggers, expected_result, approval_required, risks, failure_conditions, estimated_time_savings, complexity, status)
    VALUES (
      p_org, NULL, 'Order Processing Assistant',
      'Orders are received manually and re-keyed across spreadsheets, with inventory and invoicing handled by hand.',
      'WhatsApp order -> manual spreadsheet entry -> physical inventory check -> manual approval -> hand-made invoice -> manual payment record -> manual dispatch log -> customer notification.',
      '1. Receive new order. 2. Extract order details. 3. Validate customer. 4. Check inventory. 5. Validate quantities. 6. Calculate total. 7. Prepare invoice. 8. Request human approval. 9. On approval, record order and update inventory. 10. Report completion.',
      '["extract_order","validate_customer","check_inventory","validate_quantities","calculate_total","prepare_invoice","request_approval","record_order","update_inventory","report_completion"]'::jsonb,
      '["Sandbox Inventory","Sandbox Orders","Sandbox Invoices"]'::jsonb,
      '["customers","products","inventory","orders"]'::jsonb,
      '["new_order_received"]'::jsonb,
      'A confirmed order record, a draft invoice, and reduced inventory — all created only after human approval.',
      true,
      '["Incorrect product matching","Inventory data out of date"]'::jsonb,
      '["Customer not found","Insufficient inventory","Approval rejected"]'::jsonb,
      'Estimated 30-45 minutes per order (estimate, not measured).',
      'Medium',
      'proposed'
    ) RETURNING id INTO v_rec;
  END IF;

  SELECT id INTO v_auto FROM automations WHERE organisation_id = p_org AND name = 'Order Processing Assistant' ORDER BY created_at DESC LIMIT 1;
  IF v_auto IS NULL THEN
    INSERT INTO automations (organisation_id, recommendation_id, name, description, config, status)
    VALUES (p_org, v_rec, 'Order Processing Assistant', 'Sandbox automation that processes a new order end-to-end with a human approval checkpoint before recording.',
      '{"requires_approval":true,"approval_action":"record_order","forbidden_actions":["financial_transfer","delete_record"]}'::jsonb,
      'active') RETURNING id INTO v_auto;
  END IF;

  RETURN jsonb_build_object('status', 'seeded', 'organisation', p_org);
END;
$$;
