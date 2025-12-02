/**
 * Type definitions for the multi-agent brainstorming system
 */

export type Role = "system" | "user" | "assistant";

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface ChatModel {
  chat(
    messages: ChatMessage[],
    options?: { temperature?: number }
  ): Promise<string>;
}

export type AgentVote = "go" | "caution" | "no" | "unsure";

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
}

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

export interface BrainstormResult {
  agentOutputs: AgentOutput[];
  moderatorResponse: string;
}

export interface DiscussionMessage {
  agentId: string;
  agentName: string;
  content: string;
  timestamp: number;
  round: number;
  isUser?: boolean; // True if this is a user message
}

export interface DiscussionResult {
  idea: string;
  messages: DiscussionMessage[];
  summary?: string;
}

