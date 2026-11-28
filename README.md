# OpsLane — AI-Powered Business Analysis & Automation Platform

OpsLane helps businesses understand how they operate, identify inefficiencies, and deploy intelligent AI agents that execute approved tasks under human supervision.

## What this is

A functional MVP of a managed AI business analysis and automation platform, initially targeting distribution businesses. It includes:

- **Public website** — landing, how it works, solutions, about, and a functional contact form.
- **Authentication** — signup, login, logout, multi-workspace support.
- **Business onboarding** — structured collection of business and operational information.
- **Integrations** — clearly-labelled simulated integrations with sandbox data.
- **Business data** — customers, products, inventory, orders, invoices, payments. CSV/Excel upload supported.
- **AI analysis** — an edge function that analyses business info and produces structured findings, a workflow map, and an automation recommendation. Runs in **demo mode** by default (deterministic responses).
- **Workflow mapping** — visual flow of process steps with bottlenecks and approval requirements.
- **Recommendations** — full automation proposals with accept/reject/correct/save actions.
- **Approval centre** — review, approve, reject or comment on AI-proposed actions before they execute.
- **Corrections** — structured feedback when the AI gets something wrong.
- **Sandbox agent execution** — an Order Processing Assistant that processes an order end-to-end: validates customer, checks inventory, calculates totals, prepares an invoice, requests approval, then records the order and updates inventory.
- **Monitoring** — live execution logs with step-by-step detail.
- **Audit logs** — tamper-evident record of every important action.
- **Reports** — generate and download operational reports.
- **Notifications** — in-app notifications for approvals, completions and failures.
- **Role-based access control** — owner, admin, manager, staff, consultant roles enforced by database policies.
- **Tenant isolation** — every business-owned record is scoped to an organisation and enforced by Row Level Security.

## Tech stack

- **Frontend:** Vite + React + TypeScript + Tailwind CSS + Recharts + Lucide icons
- **Backend/Database:** Supabase (PostgreSQL with Row Level Security)
- **AI layer:** Supabase Edge Function (Deno) with demo-mode fallback
- **File parsing:** SheetJS (xlsx) for CSV/Excel uploads

## Getting started

### Prerequisites

- Node.js 18+
- npm

### Install and run

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

### Environment variables

The Supabase connection is pre-configured in `.env`:

```
VITE_SUPABASE_URL=<your-supabase-url>
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

### AI provider (optional)

The AI analysis runs in **demo mode** by default — it produces deterministic, realistic example responses without any external API key. To connect a real LLM provider, set these edge function secrets in Supabase:

- `AI_PROVIDER_URL` — your LLM provider endpoint
- `AI_PROVIDER_KEY` — your API key

When both are set, the edge function will route to the provider. Without them, demo mode is used and clearly labelled in the UI.

## How to try the full demo

1. **Sign up** — create an account with your name, email and company name.
2. **Load demo data** — on the welcome screen, click "Load demo business" to populate your workspace with a distribution business scenario (customers, products, inventory, a sample order, an assessment, a workflow map and a ready automation).
3. **Explore the dashboard** — see overview stats, charts and the action centre.
4. **Review the assessment** — under Assessments, see the AI findings and workflow map.
5. **Review the recommendation** — under Recommendations, see the Order Processing Assistant proposal.
6. **Run the agent** — under Automations, open the Order Processing Assistant and click "Run agent". Select the pending demo order.
7. **Approve the action** — the agent will pause at the approval checkpoint. Go to Approvals, review the proposed action, and approve it.
8. **See the result** — the order is recorded, inventory is updated, and an invoice is issued. Check Monitoring for the step-by-step log and the Dashboard for updated stats.
9. **Try a failure** — create an order with a quantity exceeding inventory, run the agent, and see it fail safely with a clear reason.

## Features that are simulated vs genuinely integrated

| Feature | Status |
|---------|--------|
| Authentication (Supabase Auth) | Genuinely integrated |
| Database & RLS (Supabase Postgres) | Genuinely integrated |
| CSV/Excel upload & parsing | Genuinely integrated |
| AI analysis edge function | Demo mode (deterministic); provider-ready |
| Sandbox integrations (Inventory, Orders, etc.) | Simulated — operate on sandbox tables only |
| Order Processing Assistant agent | Functional sandbox execution on sandbox tables |
| Audit logs, notifications, reports | Genuinely integrated |
| External system integrations (accounting, inventory software) | Not connected — extensible interfaces only |

## Architecture

```
src/
  components/     — shared UI components (layout, cards, badges, modal)
  lib/            — supabase client, auth context, org context, agent engine, helpers
  pages/
    public/       — landing, how-it-works, solutions, about, contact
    auth/         — login, signup
    app/          — dashboard, onboarding, integrations, data, assessments,
                    workflows, recommendations, approvals, automations,
                    monitoring, audit, reports, notifications, settings, members
supabase/
  functions/      — edge functions (ai-analysis)
  migrations/     — SQL migrations applied to the database
```

## Security

- Row Level Security on every table, enforced in PostgreSQL.
- Tenant isolation: all queries are scoped to the authenticated user's organisation memberships.
- Role-based access control: owner, admin, manager, staff, consultant.
- No credentials stored in plaintext. No passwords collected for integrations.
- AI agents only access sandbox data within the organisation's workspace.
- Financial transfers and deletions are never executed autonomously.

## License

Proprietary. © OpsLane.
