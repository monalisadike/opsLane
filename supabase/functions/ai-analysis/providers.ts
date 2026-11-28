// Provider-independent AI analysis engine.
//
// A "provider" turns a business profile into { summary, findings, workflow,
// recommendation }. Providers are selected in index.ts:
//
//  - simulated: deterministic sample analysis, always available, zero cost.
//    Used for Demo Mode and whenever no provider credentials are configured.
//  - openai: real LLM analysis via an OpenAI-compatible chat completions API.
//    Activates automatically when AI_PROVIDER_URL and AI_PROVIDER_KEY are set.
//
// Adding another provider later means appending one factory here — no changes
// to the caller or the UI.

export type Finding = {
  title: string;
  department: string;
  existing_process: string;
  problem: string;
  evidence: string;
  inefficiency_reason: string;
  proposed_improvement: string;
  suggested_automation: string;
  expected_benefits: string;
  complexity: string;
  risks: string;
  confidence: string;
  status: string;
};

export type WorkflowStep = {
  step_order: number;
  name: string;
  department: string;
  role: string;
  inputs: string;
  outputs: string;
  current_software: string;
  is_automated: boolean;
  requires_approval: boolean;
  is_bottleneck: boolean;
};

export type AnalysisResult = {
  summary: string;
  findings: Finding[];
  workflow: { name: string; description: string; steps: WorkflowStep[] };
  recommendation: Record<string, unknown>;
};

export type AnalysisProvider = {
  name: string;
  /** False when required credentials are missing, so the caller can fall back. */
  available: () => boolean;
  analyse: (profile: Record<string, any>, existingFindings: unknown[]) => Promise<AnalysisResult>;
};

export type { Finding as ProviderFinding };
export type { WorkflowStep as ProviderWorkflowStep };
