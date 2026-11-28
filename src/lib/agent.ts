import { supabase } from "./supabase";
import { logAudit, notifyOrg } from "./actions";

// Sandbox agent execution engine for the Order Processing Assistant.
// Each step is explicitly defined, logged, and gated by approval.
// The agent interacts with structured sandbox tables, never external systems.

export type AgentStep = {
  name: string;
  status: "pending" | "running" | "done" | "failed" | "awaiting_approval";
  detail?: Record<string, unknown>;
};

export type ExecutionResult = {
  taskId: string;
  status: "completed" | "failed" | "requires_intervention";
  steps: AgentStep[];
  result?: Record<string, unknown>;
  error?: string;
};

type LineItem = { sku: string; name?: string; quantity: number; unit_price?: number };

export async function runOrderProcessingAgent(params: {
  organisation_id: string;
  automation_id: string;
  order_id: string;
  actor_id?: string;
}): Promise<ExecutionResult> {
  const { organisation_id, automation_id, order_id, actor_id } = params;
  const steps: AgentStep[] = [];

  // 1. Create agent task
  const { data: task, error: taskErr } = await supabase.from("agent_tasks").insert({
    organisation_id,
    automation_id,
    status: "executing",
    input: { order_id },
    started_at: new Date().toISOString(),
  }).select().single();
  if (taskErr || !task) {
    return { taskId: "", status: "failed", steps, error: "Failed to create agent task" };
  }

  const logStep = async (step: AgentStep) => {
    steps.push(step);
    await supabase.from("agent_execution_logs").insert({
      agent_task_id: task.id,
      organisation_id,
      step_name: step.name,
      status: step.status,
      detail: step.detail ?? null,
    });
  };

  try {
    // Load the order
    const { data: order } = await supabase
      .from("orders")
      .select("*, customer:customers(id, name, email, credit_status)")
      .eq("id", order_id)
      .eq("organisation_id", organisation_id)
      .maybeSingle();

    if (!order) {
      await logStep({ name: "load_order", status: "failed", detail: { reason: "Order not found" } });
      await failTask(task.id, organisation_id, "Order not found");
      return { taskId: task.id, status: "failed", steps, error: "Order not found" };
    }

    // Step 1: Extract order details
    await logStep({ name: "extract_order", status: "running" });
    const lines = (order.lines ?? []) as LineItem[];
    await logStep({ name: "extract_order", status: "done", detail: { lines: lines.length, order_ref: order.order_ref } });

    // Step 2: Validate customer
    await logStep({ name: "validate_customer", status: "running" });
    if (!order.customer) {
      await logStep({ name: "validate_customer", status: "failed", detail: { reason: "Customer not found" } });
      await failTask(task.id, organisation_id, "Customer not found on order");
      return { taskId: task.id, status: "failed", steps, error: "Customer not found" };
    }
    if (order.customer.credit_status !== "active") {
      await logStep({ name: "validate_customer", status: "failed", detail: { reason: "Customer credit not active", credit_status: order.customer.credit_status } });
      await failTask(task.id, organisation_id, "Customer credit status is not active");
      return { taskId: task.id, status: "failed", steps, error: "Customer credit not active" };
    }
    await logStep({ name: "validate_customer", status: "done", detail: { customer: order.customer.name } });

    // Step 3: Check inventory + validate quantities
    await logStep({ name: "check_inventory", status: "running" });
    const inventoryChecks: { sku: string; requested: number; available: number; ok: boolean }[] = [];
    let allAvailable = true;
    for (const line of lines) {
      const { data: product } = await supabase
        .from("products")
        .select("id, sku, name, unit_price")
        .eq("organisation_id", organisation_id)
        .eq("sku", line.sku)
        .maybeSingle();
      if (!product) {
        inventoryChecks.push({ sku: line.sku, requested: line.quantity, available: 0, ok: false });
        allAvailable = false;
        continue;
      }
      const { data: inv } = await supabase
        .from("inventory")
        .select("id, quantity_on_hand")
        .eq("organisation_id", organisation_id)
        .eq("product_id", product.id)
        .maybeSingle();
      const available = inv?.quantity_on_hand ?? 0;
      const ok = available >= line.quantity;
      if (!ok) allAvailable = false;
      inventoryChecks.push({ sku: line.sku, requested: line.quantity, available, ok });
    }
    await logStep({ name: "check_inventory", status: allAvailable ? "done" : "failed", detail: { checks: inventoryChecks } });

    if (!allAvailable) {
      // Update order status to reflect failure
      await supabase.from("orders").update({ status: "failed" }).eq("id", order.id);
      await failTask(task.id, organisation_id, "Insufficient inventory for one or more items");
      await logAudit({ organisation_id, actor_id: actor_id ?? null, actor_kind: "agent", action: "agent_execute", target_type: "order", target_id: order.id, result: "failed", metadata: { reason: "insufficient_inventory", checks: inventoryChecks } });
      await notifyOrg(organisation_id, { title: "Agent task failed", body: "Insufficient inventory for order " + order.order_ref, type: "agent_failed", link: `/app/automations` });
      return { taskId: task.id, status: "failed", steps, error: "Insufficient inventory — the agent will not process the order as if stock were available." };
    }

    // Step 4: Calculate total
    await logStep({ name: "calculate_total", status: "running" });
    let total = 0;
    for (const line of lines) {
      const check = inventoryChecks.find((c) => c.sku === line.sku);
      const unit = line.unit_price ?? 0;
      total += unit * line.quantity;
    }
    await logStep({ name: "calculate_total", status: "done", detail: { total } });

    // Step 5: Prepare invoice (creates a draft invoice record)
    await logStep({ name: "prepare_invoice", status: "running" });
    const invoiceRef = "INV-" + Date.now().toString().slice(-6);
    const { data: invoice } = await supabase.from("invoices").insert({
      organisation_id,
      order_id: order.id,
      invoice_ref: invoiceRef,
      amount: total,
      status: "draft",
    }).select().single();
    await logStep({ name: "prepare_invoice", status: invoice ? "done" : "failed", detail: { invoice_ref: invoiceRef, amount: total } });

    if (!invoice) {
      await failTask(task.id, organisation_id, "Failed to prepare invoice");
      return { taskId: task.id, status: "failed", steps, error: "Failed to prepare invoice" };
    }

    // Step 6: Request human approval
    await logStep({ name: "request_approval", status: "awaiting_approval", detail: { invoice_ref: invoiceRef, total } });
    const { data: approval } = await supabase.from("approval_requests").insert({
      organisation_id,
      agent_task_id: task.id,
      title: `Approve order ${order.order_ref} — ₦${total.toLocaleString()}`,
      description: `The agent has validated customer "${order.customer.name}", confirmed inventory for ${lines.length} line(s), and prepared invoice ${invoiceRef}. Approve to record the order and update inventory.`,
      payload: {
        order_id: order.id,
        invoice_id: invoice.id,
        invoice_ref: invoiceRef,
        total,
        lines: lines,
        customer: order.customer.name,
      },
      status: "awaiting_approval",
    }).select().single();

    // Pause the task — awaiting approval
    await supabase.from("agent_tasks").update({
      status: "requires_intervention",
      plan: { steps: steps.map((s) => ({ name: s.name, status: s.status })) },
    }).eq("id", task.id);

    await logAudit({ organisation_id, actor_id: actor_id ?? null, actor_kind: "agent", action: "agent_request_approval", target_type: "order", target_id: order.id, metadata: { approval_id: approval?.id, total } });
    await notifyOrg(organisation_id, { title: "Approval required", body: `Order ${order.order_ref} needs approval (₦${total.toLocaleString()})`, type: "approval", link: `/app/approvals` });

    return { taskId: task.id, status: "requires_intervention", steps, result: { approval_id: approval?.id, order_ref: order.order_ref, invoice_ref: invoiceRef, total } };
  } catch (err) {
    await failTask(task.id, organisation_id, (err as Error).message);
    return { taskId: task.id, status: "failed", steps, error: (err as Error).message };
  }
}

// After approval, finalize the order: record + update inventory
export async function finalizeApprovedOrder(params: {
  organisation_id: string;
  task_id: string;
  approval_id: string;
  actor_id?: string;
}): Promise<ExecutionResult> {
  const { organisation_id, task_id, approval_id, actor_id } = params;
  const steps: AgentStep[] = [];

  const logStep = async (step: AgentStep) => {
    steps.push(step);
    await supabase.from("agent_execution_logs").insert({
      agent_task_id: task_id,
      organisation_id,
      step_name: step.name,
      status: step.status,
      detail: step.detail ?? null,
    });
  };

  const { data: approval } = await supabase
    .from("approval_requests")
    .select("*")
    .eq("id", approval_id)
    .eq("organisation_id", organisation_id)
    .maybeSingle();
  if (!approval) return { taskId: task_id, status: "failed", steps, error: "Approval not found" };

  const payload = approval.payload as { order_id: string; invoice_id: string; lines: LineItem[]; total: number };
  await supabase.from("agent_tasks").update({ status: "executing" }).eq("id", task_id);

  try {
    // Step 7: Record the order (mark confirmed)
    await logStep({ name: "record_order", status: "running" });
    await supabase.from("orders").update({ status: "confirmed", total: payload.total }).eq("id", payload.order_id);
    await logStep({ name: "record_order", status: "done", detail: { order_id: payload.order_id } });

    // Step 8: Update inventory
    await logStep({ name: "update_inventory", status: "running" });
    for (const line of payload.lines) {
      const { data: product } = await supabase
        .from("products")
        .select("id")
        .eq("organisation_id", organisation_id)
        .eq("sku", line.sku)
        .maybeSingle();
      if (!product) continue;
      const { data: inv } = await supabase
        .from("inventory")
        .select("id, quantity_on_hand")
        .eq("organisation_id", organisation_id)
        .eq("product_id", product.id)
        .maybeSingle();
      if (inv) {
        const newQty = Math.max(0, inv.quantity_on_hand - line.quantity);
        await supabase.from("inventory").update({ quantity_on_hand: newQty, updated_at: new Date().toISOString() }).eq("id", inv.id);
      }
    }
    await logStep({ name: "update_inventory", status: "done", detail: { lines: payload.lines.length } });

    // Step 9: Mark invoice as issued
    await logStep({ name: "issue_invoice", status: "running" });
    await supabase.from("invoices").update({ status: "issued" }).eq("id", payload.invoice_id);
    await logStep({ name: "issue_invoice", status: "done" });

    // Step 10: Report completion
    await logStep({ name: "report_completion", status: "done", detail: { order_id: payload.order_id, invoice_id: payload.invoice_id, total: payload.total } });

    // Finalize task
    await supabase.from("agent_tasks").update({
      status: "completed",
      result: { order_id: payload.order_id, invoice_id: payload.invoice_id, total: payload.total },
      completed_at: new Date().toISOString(),
    }).eq("id", task_id);

    // Bump automation success count
    const { data: task } = await supabase.from("agent_tasks").select("automation_id").eq("id", task_id).maybeSingle();
    if (task?.automation_id) {
      const { data: auto } = await supabase.from("automations").select("success_count").eq("id", task.automation_id).maybeSingle();
      if (auto) {
        await supabase.from("automations").update({
          success_count: (auto.success_count ?? 0) + 1,
          last_run_at: new Date().toISOString(),
        }).eq("id", task.automation_id);
      }
    }

    await logAudit({ organisation_id, actor_id: actor_id ?? null, actor_kind: "agent", action: "agent_execute", target_type: "order", target_id: payload.order_id, result: "completed", metadata: { total: payload.total } });
    await notifyOrg(organisation_id, { title: "Order processed", body: `Order confirmed and invoice issued for ₦${payload.total.toLocaleString()}.`, type: "agent_completed", link: `/app/automations` });

    return { taskId: task_id, status: "completed", steps, result: { order_id: payload.order_id, total: payload.total } };
  } catch (err) {
    await failTask(task_id, organisation_id, (err as Error).message);
    return { taskId: task_id, status: "failed", steps, error: (err as Error).message };
  }
}

async function failTask(taskId: string, orgId: string, reason: string) {
  await supabase.from("agent_tasks").update({
    status: "failed",
    error: reason,
    completed_at: new Date().toISOString(),
  }).eq("id", taskId);
  // bump failure count on automation
  const { data: task } = await supabase.from("agent_tasks").select("automation_id").eq("id", taskId).maybeSingle();
  if (task?.automation_id) {
    const { data: auto } = await supabase.from("automations").select("failure_count, last_run_at").eq("id", task.automation_id).maybeSingle();
    if (auto) {
      await supabase.from("automations").update({
        failure_count: (auto.failure_count ?? 0) + 1,
        last_run_at: new Date().toISOString(),
      }).eq("id", task.automation_id);
    }
  }
}
