# Project memory

## Product intent & audience

- SaaS workspace app for Nigerian distribution businesses: customers, products, inventory, orders, assessments, workflow maps, recommendations, automations.
- Workspaces are the core isolation unit; demo data lives in a separately flagged workspace and never mixes with real business data.
- New users can self-serve an interactive demo from landing/signup (`?demo=1`) to explore without real AI spend or real data.

## Brand personality & voice

- Transparent and precise about what is simulated vs. real; never presents simulated AI as a real execution.
- Success/status messages explicitly state when a run or action was simulated.

## Visual design & UX direction

- Demo Mode indicators layered across the UI: yellow pill in the top header ("Demo Mode — simulated AI & sample data"), "Demo" tag next to workspace name in the sidebar switcher, and a dismissible explanatory banner.
- Simulated labels applied contextually: agent run modal, agent task history, and pending approval cards.
- Landing page final CTA includes a "Try the interactive demo" button leading to signup in demo mode.
- Prefers deterministic, owner-gated, authenticated-only seeding for demo/sample data.

## Decisions, constraints & rationale

- Framework: vite-react; backend on Supabase (edge functions, database, auth).
- AI engine refactored into a modular provider system:
  - Simulated provider: default, free, deterministic.
  - OpenAI-compatible provider: enabled automatically when `AI_PROVIDER_KEY` and `AI_PROVIDER_URL` secrets are set; same response shape/UI, no rebuild needed.
  - Real-provider errors are reported clearly rather than silently faking success.
- Edge function for AI analysis is deployed separately and must be redeployed on changes.
- Builds are verified before reporting done; DB security check is reviewed for new issues, allowing intentional pre-existing owner-gated demo-seeding functions.
- Demo Mode was implemented incrementally across migration, provider refactor, demo helper, layout indicator, demo entry point, and simulated-action labels.

## Open questions & assumptions

- Full demo flow has not been click-tested end-to-end; a manual pass through "Try the interactive demo" is recommended.
- Assumes signup with `?demo=1` reliably triggers demo workspace creation after account creation.
- Assumes OpenAI-compatible provider response shape stays aligned with the simulated provider as both evolve.