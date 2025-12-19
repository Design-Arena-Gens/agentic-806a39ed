export type AgentTone = "formal" | "friendly" | "analytical" | "casual";

export interface AgentTool {
  id: string;
  name: string;
  description: string;
  mode: "search" | "action" | "calculator" | "custom";
  endpoint?: string;
}

export interface AgentProfile {
  id: string;
  name: string;
  mission: string;
  persona: string;
  strengths: string[];
  knowledgeBase: string;
  tone: AgentTone;
  tools: AgentTool[];
  createdAt: string;
  updatedAt: string;
}

export interface TaskBlueprint {
  id: string;
  title: string;
  context: string;
  objective: string;
  successCriteria: string;
}

export interface SimulationPlanStep {
  id: string;
  title: string;
  detail: string;
  toolSuggestion?: string;
}

export interface SimulationDialogueTurn {
  id: string;
  role: "system" | "agent" | "tool";
  message: string;
}

export interface SimulationResult {
  plan: SimulationPlanStep[];
  dialogue: SimulationDialogueTurn[];
  analysis: string;
  summary: string;
  confidence: number;
  risks: string[];
  followUps: string[];
  executionNotes: string[];
}

export interface SimulationRequestBody {
  agent: AgentProfile;
  task: TaskBlueprint;
  memory: string;
}
