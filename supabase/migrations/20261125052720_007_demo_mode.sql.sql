/*
# Demo Mode support

1. Plain-English summary
Demo Mode lets anyone explore OpsLane with realistic sample data and simulated AI
responses, without paying for an AI provider. A user can create a dedicated
"Demo workspace" with one click. That workspace is a normal organisation row
flagged with `is_demo = true`, so all existing RLS, membership and audit rules
apply unchanged — demo data stays fully isolated from real workspaces.

2. Modified tables
- `organisations`: new column `is_demo boolean NOT NULL DEFAULT false`.
  Existing rows keep `false`. Demo workspaces set it to `true`.

3. New function
- `create_demo_workspace()` (SECURITY DEFINER): creates a new organisation named
  "Demo Workspace — <Industry Distribution>", a business profile describing a
  realistic Nigerian distribution business, an owner membership for the calling
  user, and then reuses the existing `seed_demo_business(uuid)` function to fill
  in customers, products, inventory, an order, an assessment, findings, a
  workflow map, a recommendation, an automation and an approval policy.
  Returns the new organisation id (jsonb).

4. Security changes
- RLS on `organisations` already allows members to update their org; the new
  column needs no policy change.
- `create_demo_workspace` is revoked from PUBLIC/anon and granted to
  `authenticated` only. It stamps `created_by`-style ownership through the
  normal memberships table with role `owner`, so the caller manages the demo
  workspace like any other.

5. Notes
- Nothing is deleted or dropped. Safe to re-run.
*/

ALTER TABLE organisations ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION create_demo_workspace()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_org uuid;
  v_name text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- One demo workspace per user: reuse if it already exists
  SELECT o.id INTO v_org
  FROM organisations o
  JOIN memberships m ON m.organisation_id = o.id AND m.user_id = v_user
  WHERE o.is_demo = true
  LIMIT 1;

  IF v_org IS NOT NULL THEN
    PERFORM seed_demo_business(v_org);
    RETURN jsonb_build_object('organisation_id', v_org, 'created', false);
  END IF;

  v_name := 'Demo Workspace';
  INSERT INTO organisations (name, industry, country, size_band, description, is_demo)
  VALUES (
    v_name,
    'Distribution',
    'Nigeria',
    '11-50',
    'Sample distribution business for exploring OpsLane. All data is simulated.',
    true
  )
  RETURNING id INTO v_org;

  INSERT INTO memberships (user_id, organisation_id, role)
  VALUES (v_user, v_org, 'owner');

  INSERT INTO business_profiles (
    organisation_id, industry, location, business_size, employee_count,
    main_products, departments, process_description, operational_info, status
  ) VALUES (
    v_org,
    'Distribution',
    'Lagos, Nigeria',
    '11-50',
    25,
    'Household consumables distributed to retail stores',
    '["Sales","Warehouse","Finance","Management"]'::jsonb,
    'Orders arrive by WhatsApp and phone calls. Sales staff write them into a shared spreadsheet, the warehouse checks stock by hand, and finance prepares invoices in Excel. Payments are recorded in the same spreadsheet.',
    '{
      "order_handling": "Customers send orders via WhatsApp and phone calls; a sales rep types them into a spreadsheet.",
      "inventory_handling": "Warehouse staff count stock physically and update an Excel sheet at the end of each day.",
      "invoicing": "Finance copies order lines into an Excel invoice template and emails the PDF.",
      "payment_handling": "Payments are confirmed by bank alert and recorded in the spreadsheet.",
      "supplier_handling": "Purchase orders are placed by phone with suppliers twice a week.",
      "reporting": "The owner compiles a monthly sales summary by hand."
    }'::jsonb,
    'completed'
  );

  PERFORM seed_demo_business(v_org);

  RETURN jsonb_build_object('organisation_id', v_org, 'created', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION create_demo_workspace() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION create_demo_workspace() TO authenticated;
