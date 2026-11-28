// AI business analysis edge function.
//
// Provider selection is centralised here: the simulated provider runs by default
// (Demo Mode, zero cost, deterministic sample output). When AI_PROVIDER_URL and
// AI_PROVIDER_KEY secrets are configured, the OpenAI-compatible provider takes
// over automatically — no code change needed to switch to real AI.
//
// The response always includes `mode` ("demo" or "provider") so the UI can label
// results honestly.

import type { AnalysisProvider } from "./providers.ts";
import { simulatedProvider } from "./simulated-provider.ts";
import { openaiProvider } from "./openai-provider.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function selectProvider(): AnalysisProvider {
  if (openaiProvider.available()) return openaiProvider;
  return simulatedProvider;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { organisation_id, business_profile, existing_findings = [] } = await req.json();

    if (!organisation_id) {
      return new Response(JSON.stringify({ error: "organisation_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const provider = selectProvider();
    let result;
    try {
      result = await provider.analyse(business_profile ?? {}, existing_findings);
    } catch (providerErr) {
      // A real provider failing must not look like a successful analysis. Report
      // the failure; the caller can retry or fix credentials.
      return new Response(
        JSON.stringify({
          error: `AI provider "${provider.name}" failed: ${(providerErr as Error).message}`,
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const isDemo = provider.name === "simulated";

    return new Response(
      JSON.stringify({
        mode: isDemo ? "demo" : "provider",
        provider: provider.name,
        organisation_id,
        summary: result.summary,
        findings: result.findings,
        workflow: result.workflow,
        recommendation: result.recommendation,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message || "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
