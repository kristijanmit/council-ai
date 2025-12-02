/**
 * Type definitions for the frontend
 */

export type AgentVote = "go" | "caution" | "no" | "unsure";

export interface AgentOutput {
  agentId: string;
  agentName: string;
  analysis: string;
  pros: string[];
  cons: string[];
  risks: string[];
  opportunities: string[];
  vote: AgentVote;
  confidence: number;
}

export interface VoteTally {
  go: number;
  caution: number;
  no: number;
  unsure: number;
}

export interface BrainstormResponse {
  idea: string;
  agentOutputs: AgentOutput[];
  moderatorResponse: string;
  voteTally: VoteTally;
}

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
}

export interface ResponseSettings {
  agentTemperature: number;
  moderatorTemperature: number;
  responseFormat: "json" | "markdown";
}

export interface ResponseSchemaConfig {
  instructions: string;
  schema: string;
  example: string;
}

export interface Settings {
  agents: AgentConfig[];
  responseSettings: ResponseSettings;
  responseSchema: ResponseSchemaConfig;
}

export interface DiscussionMessage {
  agentId: string;
  agentName: string;
  content: string;
  timestamp: number;
  round: number;
  isUser?: boolean; // True if this is a user message
}

export interface DiscussionResponse {
  idea: string;
  messages: DiscussionMessage[];
  summary?: string;
}

