import type { AnalysisProvider, AnalysisResult, Finding, WorkflowStep } from "./providers.ts";

// Real AI provider for any OpenAI-compatible chat completions API.
//
// Configuration (edge function secrets, optional):
//   AI_PROVIDER_URL  e.g. https://api.openai.com/v1/chat/completions
//   AI_PROVIDER_KEY  the API key for that endpoint
//   AI_PROVIDER_MODEL optional model name, default "gpt-4o-mini"
//
// When both URL and KEY are present the function uses this provider; otherwise
// the caller falls back to the simulated provider. Adding credentials later
// therefore switches the app to real AI without any code change.

const DEFAULT_MODEL = "gpt-4o-mini";

const SYSTEM_PROMPT = `You are a business process analyst for OpsLane, a platform that
helps small and medium distribution-type businesses find inefficiencies and propose
AI automations with human approval. You are given a business profile as JSON.
Return ONLY valid JSON (no markdown) matching this shape:
{
  "summary": string,
  "findings": [{ "title": string, "department": string, "existing_process": string,
    "problem": string, "evidence": string, "inefficiency_reason": string,
    "proposed_improvement": string, "suggested_automation": string,
    "expected_benefits": string, "complexity": "Low"|"Medium"|"High",
    "risks": string, "confidence": "low"|"medium"|"high", "status": "possible"|"confirmed" }],
  "workflow": { "name": string, "description": string, "steps": [{ "step_order": number,
    "name": string, "department": string, "role": string, "inputs": string,
    "outputs": string, "current_software": string, "is_automated": boolean,
    "requires_approval": boolean, "is_bottleneck": boolean }] },
  "recommendation": { "name": string, "problem": string, "current_workflow": string,
    "proposed_workflow": string, "ai_tasks": string[], "applications": string[],
    "data_required": string[], "triggers": string[], "expected_result": string,
    "approval_required": boolean, "risks": string[], "failure_conditions": string[],
    "estimated_time_savings": string, "complexity": "Low"|"Medium"|"High" }
}
Produce 2-4 findings and 5-9 workflow steps. Every benefit statement must be an
estimate, not a measured result.`;

type ChatCompletionResponse = {
  choices?: { message?: { content?: string } }[];
};

async function analyse(
  profile: Record<string, any>,
  existingFindings: unknown[],
): Promise<AnalysisResult> {
  const url = Deno.env.get("AI_PROVIDER_URL")!;
  const key = Deno.env.get("AI_PROVIDER_KEY")!;
  const model = Deno.env.get("AI_PROVIDER_MODEL") ?? DEFAULT_MODEL;

  const userContent = JSON.stringify({
    business_profile: profile,
    previously_identified_findings: existingFindings,
  });

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContent },
      ],
      temperature: 0.4,
      response_format: { type: "json_object" },
    }),
  });

  if (!resp.ok) {
    throw new Error(`AI provider request failed (${resp.status})`);
  }

  const data: ChatCompletionResponse = await resp.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("AI provider returned an empty response");

  let parsed: AnalysisResult;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("AI provider returned malformed JSON");
  }

  if (!Array.isArray(parsed.findings) || !parsed.workflow || !parsed.recommendation) {
    throw new Error("AI provider response is missing required sections");
  }
  return parsed;
}

function validFindings(result: AnalysisResult): Finding[] {
  return Array.isArray(result.findings) ? result.findings : [];
}

export const openaiProvider: AnalysisProvider = {
  name: "openai",
  available: () => !!(Deno.env.get("AI_PROVIDER_URL") && Deno.env.get("AI_PROVIDER_KEY")),
  analyse: async (profile, existingFindings) => {
    const result = await analyse(profile, existingFindings);
    return { ...result, findings: validFindings(result) } as AnalysisResult;
  },
};

export type { WorkflowStep as OpenAiWorkflowStep };
