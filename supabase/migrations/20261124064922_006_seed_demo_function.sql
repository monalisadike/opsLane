/*
# Seed helper: load demo distribution business data for an organisation

Creates a SECURITY DEFINER function `seed_demo_business(org_uuid)` that inserts a
deterministic set of customers, products, inventory, an order, an assessment,
findings, a workflow with steps, a recommendation, an automation, and an approval
policy for the given organisation. Idempotent: it checks for existing rows by
stable names/SKUs before inserting.

This lets a new user click "Load demo data" in the app to populate their workspace
with a realistic distribution-business scenario for the Order Processing Assistant.
*/

CREATE OR REPLACE FUNCTION seed_demo_business(p_org uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile jsonb;
  v_customer1 uuid;
  v_customer2 uuid;
  v_prod1 uuid;
  v_prod2 uuid;
  v_prod3 uuid;
  v_order uuid;
  v_asmt uuid;
  v_wf uuid;
  v_rec uuid;
  v_auto uuid;
  v_count int;
BEGIN
  -- customers (idempotent by email + org)
  SELECT id INTO v_customer1 FROM customers WHERE organisation_id = p_org AND email = 'retail.ajah@gmail.com' LIMIT 1;
  IF v_customer1 IS NULL THEN
    INSERT INTO customers (organisation_id, name, email, phone, credit_status)
    VALUES (p_org, 'Ajah Retail Stores', 'retail.ajah@gmail.com', '+234 802 113 4455', 'active')
    RETURNING id INTO v_customer1;
  END IF;

  SELECT id INTO v_customer2 FROM customers WHERE organisation_id = p_org AND email = 'kano.mart@yahoo.com' LIMIT 1;
  IF v_customer2 IS NULL THEN
    INSERT INTO customers (organisation_id, name, email, phone, credit_status)
    VALUES (p_org, 'Kano Mart Ltd', 'kano.mart@yahoo.com', '+234 803 552 7788', 'active')
    RETURNING id INTO v_customer2;
  END IF;

  -- products (idempotent by sku + org)
  SELECT id INTO v_prod1 FROM products WHERE organisation_id = p_org AND sku = 'SK-001' LIMIT 1;
  IF v_prod1 IS NULL THEN
    INSERT INTO products (organisation_id, sku, name, unit_price)
    VALUES (p_org, 'SK-001', 'Detergent Carton (12 units)', 9000)
    RETURNING id INTO v_prod1;
  END IF;

  SELECT id INTO v_prod2 FROM products WHERE organisation_id = p_org AND sku = 'SK-002' LIMIT 1;
  IF v_prod2 IS NULL THEN
    INSERT INTO products (organisation_id, sku, name, unit_price)
    VALUES (p_org, 'SK-002', 'Cooking Oil 5L (Carton)', 12000)
    RETURNING id INTO v_prod2;
  END IF;

  SELECT id INTO v_prod3 FROM products WHERE organisation_id = p_org AND sku = 'SK-003' LIMIT 1;
  IF v_prod3 IS NULL THEN
    INSERT INTO products (organisation_id, sku, name, unit_price)
    VALUES (p_org, 'SK-003', 'Sugar 50kg Bag', 28000)
    RETURNING id INTO v_prod3;
  END IF;

  -- inventory (idempotent by product)
  SELECT count(*) INTO v_count FROM inventory WHERE organisation_id = p_org AND product_id = v_prod1;
  IF v_count = 0 THEN
    INSERT INTO inventory (organisation_id, product_id, quantity_on_hand) VALUES (p_org, v_prod1, 40);
  END IF;
  SELECT count(*) INTO v_count FROM inventory WHERE organisation_id = p_org AND product_id = v_prod2;
  IF v_count = 0 THEN
    INSERT INTO inventory (organisation_id, product_id, quantity_on_hand) VALUES (p_org, v_prod2, 15);
  END IF;
  SELECT count(*) INTO v_count FROM inventory WHERE organisation_id = p_org AND product_id = v_prod3;
  IF v_count = 0 THEN
    INSERT INTO inventory (organisation_id, product_id, quantity_on_hand) VALUES (p_org, v_prod3, 8);
  END IF;

  -- assessment + findings (idempotent by title)
  SELECT id INTO v_asmt FROM assessments WHERE organisation_id = p_org AND status = 'completed' ORDER BY created_at DESC LIMIT 1;
  IF v_asmt IS NULL THEN
    INSERT INTO assessments (organisation_id, status, summary, ai_metadata)
    VALUES (p_org, 'completed', 'Initial operational assessment identified three inefficiencies in order processing, inventory reconciliation and invoice generation.',
      '{"mode":"demo","generated_at":"2026-11-01"}'::jsonb)
    RETURNING id INTO v_asmt;

    INSERT INTO findings (organisation_id, assessment_id, title, department, existing_process, problem, evidence, inefficiency_reason, proposed_improvement, suggested_automation, expected_benefits, complexity, risks, confidence, status)
    VALUES
      (p_org, v_asmt, 'Manual order entry across spreadsheets', 'Sales', 'Sales staff receive orders via WhatsApp and re-enter them into a sales spreadsheet.', 'Duplicate data entry leads to transcription errors and delayed order confirmation.', 'Staff reported re-keying the same order into two spreadsheets. Inferred from operational info: no shared order system.', 'Manual re-entry wastes time and introduces errors that propagate to invoicing.', 'Introduce a single order intake form that feeds downstream steps automatically.', 'Order intake automation that extracts order details and validates them against inventory.', 'Estimated 30-45 minutes saved per order; fewer invoicing errors. Figures are estimates.', 'Low', 'Requires accurate product matching; staff training needed.', 'medium', 'confirmed'),
      (p_org, v_asmt, 'Inventory checked manually before every invoice', 'Warehouse', 'Warehouse staff physically count stock and phone sales to confirm availability.', 'Delays order confirmation while staff walk the warehouse.', 'Inferred from operational info: inventory tracked in a spreadsheet updated at end of day.', 'Real-time inventory is not available to sales, causing promises that cannot be met.', 'Connect order intake to live inventory so availability is checked instantly.', 'Inventory check automation that reads current stock and flags shortfalls before approval.', 'Faster order confirmation; fewer failed fulfilment promises. Estimate.', 'Medium', 'Inventory data must be kept current; partial orders need policy.', 'medium', 'possible'),
      (p_org, v_asmt, 'Invoices generated by hand in Excel', 'Finance', 'Finance copies order lines into an Excel invoice template and emails the PDF.', 'Inconsistent invoice numbering and occasional line-item errors.', 'Inferred from operational info: no dedicated invoicing system.', 'Manual invoice creation is slow and error-prone, and numbering is not controlled.', 'Generate invoices automatically from approved orders with a controlled numbering scheme.', 'Invoice generation automation that produces an invoice from an approved order record.', 'Faster invoicing; consistent numbering; fewer disputes. Estimate.', 'Low', 'Invoice template must match local tax requirements; review before sending.', 'high', 'confirmed');
  END IF;

  -- workflow + steps (idempotent by workflow name)
  SELECT id INTO v_wf FROM workflows WHERE organisation_id = p_org AND name = 'Customer Order to Cash' ORDER BY version DESC LIMIT 1;
  IF v_wf IS NULL THEN
    INSERT INTO workflows (organisation_id, name, description, source, version)
    VALUES (p_org, 'Customer Order to Cash', 'End-to-end order receipt to payment recording.', 'ai', 1)
    RETURNING id INTO v_wf;

    INSERT INTO workflow_steps (workflow_id, organisation_id, step_order, name, department, role, inputs, outputs, current_software, is_automated, requires_approval, is_bottleneck, notes) VALUES
      (v_wf, p_org, 1, 'Receive order', 'Sales', 'Sales Rep', 'Customer message / call', 'Order details', 'WhatsApp / phone', false, false, false, 'Manual intake via messaging'),
      (v_wf, p_org, 2, 'Check inventory', 'Warehouse', 'Warehouse Clerk', 'Order lines', 'Availability confirmation', 'Excel spreadsheet', false, false, true, 'Requires physical walk to verify'),
      (v_wf, p_org, 3, 'Approve order', 'Sales', 'Sales Manager', 'Order + availability', 'Approval decision', 'Verbal / email', false, true, false, NULL),
      (v_wf, p_org, 4, 'Generate invoice', 'Finance', 'Finance Officer', 'Approved order', 'Invoice', 'Excel template', false, false, true, 'Manual numbering prone to error'),
      (v_wf, p_org, 5, 'Record payment', 'Finance', 'Finance Officer', 'Invoice + payment', 'Payment record', 'Excel', false, false, false, NULL),
      (v_wf, p_org, 6, 'Dispatch order', 'Warehouse', 'Warehouse Clerk', 'Approved order', 'Dispatch confirmation', 'Paper log', false, false, false, NULL),
      (v_wf, p_org, 7, 'Notify customer', 'Sales', 'Sales Rep', 'Dispatch confirmation', 'Customer notification', 'WhatsApp', false, false, false, NULL);
  END IF;

  -- recommendation (idempotent by name)
  SELECT id INTO v_rec FROM recommendations WHERE organisation_id = p_org AND name = 'Order Processing Assistant' ORDER BY created_at DESC LIMIT 1;
  IF v_rec IS NULL THEN
    INSERT INTO recommendations (organisation_id, assessment_id, name, problem, current_workflow, proposed_workflow, ai_tasks, applications, data_required, triggers, expected_result, approval_required, risks, failure_conditions, estimated_time_savings, complexity, status)
    VALUES (
      p_org, v_asmt, 'Order Processing Assistant',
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
    );
  END IF;

  -- automation (idempotent by name)
  SELECT id INTO v_auto FROM automations WHERE organisation_id = p_org AND name = 'Order Processing Assistant' ORDER BY created_at DESC LIMIT 1;
  IF v_auto IS NULL THEN
    INSERT INTO automations (organisation_id, recommendation_id, name, description, config, status)
    VALUES (p_org, v_rec, 'Order Processing Assistant', 'Sandbox automation that processes a new order end-to-end with a human approval checkpoint before recording.',
      '{"requires_approval":true,"approval_action":"record_order","forbidden_actions":["financial_transfer","delete_record"]}'::jsonb,
      'active');
  END IF;

  -- approval policy (idempotent by name)
  SELECT count(*) INTO v_count FROM approval_policies WHERE organisation_id = p_org AND name = 'Default Policy';
  IF v_count = 0 THEN
    INSERT INTO approval_policies (organisation_id, name, requires_approval_actions, auto_actions, forbidden_actions, financial_limit, required_roles, escalation_rules)
    VALUES (
      p_org, 'Default Policy',
      '["record_order","prepare_invoice","update_inventory"]'::jsonb,
      '["extract_order","validate_customer","check_inventory","calculate_total"]'::jsonb,
      '["financial_transfer","delete_record","modify_payment"]'::jsonb,
      500000,
      '["owner","admin","manager"]'::jsonb,
      '{"if_rejected":"notify_requester"}'::jsonb
    );
  END IF;

  -- a sample pending order for the agent to process (idempotent by order_ref)
  SELECT id INTO v_order FROM orders WHERE organisation_id = p_org AND order_ref = 'ORD-DEMO-001' LIMIT 1;
  IF v_order IS NULL THEN
    INSERT INTO orders (organisation_id, customer_id, order_ref, status, lines, total, source)
    VALUES (p_org, v_customer1, 'ORD-DEMO-001', 'pending',
      '[{"sku":"SK-001","name":"Detergent Carton (12 units)","quantity":5,"unit_price":9000},{"sku":"SK-003","name":"Sugar 50kg Bag","quantity":2,"unit_price":28000}]'::jsonb,
      101000, 'manual');
  END IF;

  RETURN jsonb_build_object(
    'customers', 2,
    'products', 3,
    'inventory', 3,
    'orders', 1,
    'assessment', v_asmt,
    'workflow', v_wf,
    'recommendation', v_rec,
    'automation', v_auto
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION seed_demo_business(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION seed_demo_business(uuid) TO authenticated;
