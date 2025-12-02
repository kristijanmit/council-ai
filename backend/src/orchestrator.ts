/**
 * Orchestrates the multi-agent brainstorming process
 * Runs all agents, collects outputs, and calls the moderator
 */

import { GenericModel } from "./model.js";
import { loadSettings } from "./settings.js";
import { formatResponseSchema } from "./responseSchema.js";
import { stripSchemaFromPrompt } from "./schemaUtils.js";
import type {
  AgentOutput,
  AgentConfig,
  VoteTally,
  BrainstormResult,
  ChatMessage,
} from "./types.js";

/**
 * Strips JSON code fences and extracts JSON from text
 */
function stripJsonFences(text: string): string {
  let cleaned = text.trim();
  
  // Remove markdown code fences
  cleaned = cleaned
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/, "")
    .replace(/\s*```$/g, "")
    .trim();
  
  // Try to find JSON object in the text (handles cases where there's text before/after)
  // Look for the first { and last } to extract the JSON object
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  } else {
    // Fallback: try regex match
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleaned = jsonMatch[0];
    }
  }
  
  return cleaned;
}

/**
 * Parses agent response JSON and creates AgentOutput
 */
function parseAgentResponse(
  rawResponse: string,
  agent: AgentConfig
): AgentOutput {
  let cleaned = stripJsonFences(rawResponse);
  
  // Additional cleanup: remove any leading/trailing whitespace or newlines
  cleaned = cleaned.trim();
  
  // If still doesn't start with {, try to find JSON more aggressively
  if (!cleaned.startsWith('{')) {
    // Try to find JSON object more aggressively
    const jsonStart = cleaned.search(/\{/);
    if (jsonStart !== -1) {
      cleaned = cleaned.substring(jsonStart);
      const jsonEnd = cleaned.lastIndexOf('}');
      if (jsonEnd !== -1) {
        cleaned = cleaned.substring(0, jsonEnd + 1);
      }
    }
  }
  
  try {
    const parsed = JSON.parse(cleaned);

    // Validate required fields
    if (!parsed.analysis || !parsed.vote || typeof parsed.confidence !== "number") {
      throw new Error("Missing required fields in agent response");
    }

    // Validate vote
    const validVotes = ["go", "caution", "no", "unsure"];
    if (!validVotes.includes(parsed.vote)) {
      throw new Error(`Invalid vote: ${parsed.vote}`);
    }

    // Ensure arrays exist
    return {
      agentId: agent.id,
      agentName: agent.name,
      analysis: parsed.analysis || "",
      pros: Array.isArray(parsed.pros) ? parsed.pros : [],
      cons: Array.isArray(parsed.cons) ? parsed.cons : [],
      risks: Array.isArray(parsed.risks) ? parsed.risks : [],
      opportunities: Array.isArray(parsed.opportunities)
        ? parsed.opportunities
        : [],
      vote: parsed.vote,
      confidence: Math.max(0, Math.min(100, parsed.confidence || 0)),
    };
  } catch (error) {
    console.error(`\n❌ Failed to parse response from ${agent.name}:`);
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    console.error(`Cleaned response (first 500 chars):\n${cleaned.substring(0, 500)}\n`);
    console.error(`Raw response (first 1000 chars):\n${rawResponse.substring(0, 1000)}\n`);
    throw new Error(
      `Failed to parse agent response from ${agent.name}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Runs all agents and the moderator to analyze an idea
 */
export async function runBrainstorm(
  idea: string
): Promise<BrainstormResult> {
  const model = new GenericModel();
  const settings = loadSettings();
  const agents = settings.agents;
  const responseSchema = formatResponseSchema(settings.responseSchema);
  const agentOutputs: AgentOutput[] = [];

  // Run each agent
  for (const agent of agents) {
    // Strip any existing schema from the prompt and append the current schema
    // This ensures we always use the schema from settings, not embedded ones
    const basePrompt = stripSchemaFromPrompt(agent.systemPrompt);
    const systemPrompt = `${basePrompt}\n\n${responseSchema}`;

    const messages: ChatMessage[] = [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: `Idea to evaluate: ${idea}`,
      },
    ];

    try {
      const response = await model.chat(messages, { 
        temperature: settings.responseSettings.agentTemperature 
      });
      const output = parseAgentResponse(response, agent);
      agentOutputs.push(output);
    } catch (error) {
      console.error(`Error running agent ${agent.name}:`, error);
      throw error;
    }
  }

  // Run moderator
  const moderatorMessages: ChatMessage[] = [
    {
      role: "system",
      content: `You are the Moderator of a decision council.
You receive ${agents.length} structured agent outputs.
Summarize agreements, disagreements, tally votes, give final recommendation and 3-7 concrete next actions.
Respond in Markdown, not JSON.
Be clear, actionable, and concise.`,
    },
    {
      role: "user",
      content: `Here are the agent outputs:\n\n${JSON.stringify(agentOutputs, null, 2)}`,
    },
  ];

  const moderatorResponse = await model.chat(moderatorMessages, {
    temperature: settings.responseSettings.moderatorTemperature,
  });

  return {
    agentOutputs,
    moderatorResponse,
  };
}

/**
 * Tallies votes from agent outputs
 */
export function tallyVotes(agentOutputs: AgentOutput[]): VoteTally {
  const tally: VoteTally = {
    go: 0,
    caution: 0,
    no: 0,
    unsure: 0,
  };

  for (const output of agentOutputs) {
    tally[output.vote]++;
  }

  return tally;
}

