/**
 * Orchestrates agent discussions where agents chat with each other
 * to break down ideas, analyze obstacles, and provide solutions
 */

import { GenericModel } from "./model.js";
import { loadSettings } from "./settings.js";
import type {
  AgentConfig,
  DiscussionMessage,
  DiscussionResult,
  ChatMessage,
} from "./types.js";

const MAX_ROUNDS = 5; // Maximum number of discussion rounds
const MIN_ROUNDS = 3; // Minimum rounds before allowing early exit
const MAX_HISTORY_MESSAGES = 12; // Limit conversation history to prevent prompt bloat
const MAX_RESPONSE_TOKENS = 150; // Maximum tokens for agent responses (enforces brevity)

/**
 * Creates a discussion context prompt for agents
 */
function createDiscussionPrompt(
  agent: AgentConfig,
  idea: string,
  conversationHistory: DiscussionMessage[],
  round: number
): string {
  // Limit history to most recent messages to prevent prompt bloat
  const recentHistory = conversationHistory.slice(-MAX_HISTORY_MESSAGES);
  
  const historyText = recentHistory
    .map(
      (msg) =>
        msg.isUser 
          ? `User: ${msg.content}`
          : `${msg.agentName}: ${msg.content}`
    )
    .join("\n\n");

  const basePrompt = agent.systemPrompt;
  
  return `${basePrompt}

You are participating in a collaborative discussion with other AI agents and a human user to break down an idea and figure out how to accomplish it.

GOAL: ${idea}

CRITICAL RESPONSE LENGTH REQUIREMENT:
- Your response MUST be BRIEF: 2-3 sentences maximum (approximately 50-100 words)
- Do NOT write long paragraphs or detailed explanations
- Be concise and to the point
- Focus on ONE key insight or solution per response

Your task:
1. Analyze the idea and identify potential obstacles, challenges, or concerns
2. Propose concrete solutions or approaches to overcome these obstacles
3. Build on or respond to what others (agents and the user) have said
4. Be specific and actionable - focus on HOW to accomplish the goal
5. Keep your response SHORT - 2-3 sentences only
6. If the user has shared their perspective, acknowledge it briefly and build upon it

${recentHistory.length > 0 
  ? `\nRECENT CONVERSATION:\n${historyText}\n\nNow it's your turn to contribute. Respond naturally as if in a team meeting. Address what the user and other agents have said. Remember: Keep it BRIEF - 2-3 sentences maximum.` 
  : `\nThis is the start of the discussion. Share your initial thoughts on how to accomplish this goal. Keep your response to 2-3 sentences.`}

Round ${round} of ${MAX_ROUNDS}.`;
}

/**
 * Gets the next agent response after a user message or in normal flow
 */
export async function getNextAgentResponse(
  idea: string,
  conversationHistory: DiscussionMessage[],
  round: number,
  onMessage?: (message: DiscussionMessage) => void
): Promise<DiscussionMessage | null> {
  const model = new GenericModel();
  const settings = loadSettings();
  const agents = settings.agents;

  if (agents.length === 0) {
    return null;
  }

  // Determine which agent should speak next
  // If last message was from user, pick next agent in rotation
  // Otherwise, continue normal rotation
  const lastMessage = conversationHistory[conversationHistory.length - 1];
  let agentIndex = 0;
  
  if (lastMessage?.isUser) {
    // User just spoke, pick next agent
    const lastAgentIndex = conversationHistory
      .slice()
      .reverse()
      .findIndex(msg => !msg.isUser && msg.agentId);
    
    if (lastAgentIndex >= 0) {
      const lastAgentId = conversationHistory[conversationHistory.length - 1 - lastAgentIndex].agentId;
      const foundIndex = agents.findIndex(a => a.id === lastAgentId);
      agentIndex = foundIndex >= 0 ? (foundIndex + 1) % agents.length : 0;
    }
  } else {
    // Continue normal rotation
    agentIndex = (round - 2) % agents.length;
  }

  const agent = agents[agentIndex];
  const prompt = createDiscussionPrompt(agent, idea, conversationHistory, round);

  const chatMessages: ChatMessage[] = [
    {
      role: "system",
      content: prompt,
    },
    {
      role: "user",
      content: lastMessage?.isUser
        ? "The user just shared their perspective. Please respond to their input and continue the discussion."
        : round === 1
        ? "Share your initial thoughts on how to accomplish this goal, including potential obstacles and solutions."
        : "Continue the discussion. Respond to what others have said and add your insights.",
    },
  ];

  try {
    const response = await model.chat(chatMessages, {
      temperature: settings.responseSettings.agentTemperature,
      maxTokens: MAX_RESPONSE_TOKENS,
    });

    const message: DiscussionMessage = {
      agentId: agent.id,
      agentName: agent.name,
      content: response.trim(),
      timestamp: Date.now(),
      round,
      isUser: false,
    };

    if (onMessage) {
      onMessage(message);
    }

    console.log(`${agent.name}: ${response.substring(0, 100)}...`);
    return message;
  } catch (error) {
    console.error(`Error getting response from ${agent.name}:`, error);
    return null;
  }
}

/**
 * Runs a discussion between agents about an idea
 */
export async function runDiscussion(
  idea: string,
  onMessage?: (message: DiscussionMessage) => void,
  existingHistory?: DiscussionMessage[]
): Promise<DiscussionResult> {
  const model = new GenericModel();
  const settings = loadSettings();
  const agents = settings.agents;

  if (agents.length < 2) {
    throw new Error("At least 2 agents are required for discussion");
  }

  const messages: DiscussionMessage[] = existingHistory ? [...existingHistory] : [];
  const conversationHistory: DiscussionMessage[] = existingHistory ? [...existingHistory] : [];

  // Determine starting round
  const startRound = existingHistory && existingHistory.length > 0
    ? Math.max(...existingHistory.map(m => m.round)) + 1
    : 1;

  // Initial round: Each agent gives their opening thoughts
  if (startRound === 1) {
    console.log(`\n💬 Starting discussion about: ${idea}\n`);
  } else {
    console.log(`\n💬 Continuing discussion from round ${startRound}\n`);
  }
  
  for (let round = startRound; round <= MAX_ROUNDS; round++) {
    console.log(`\n--- Round ${round} ---\n`);

    // In round 1, all agents speak. In subsequent rounds, agents take turns
    const agentsToSpeak = round === 1 
      ? agents 
      : [agents[(round - 2) % agents.length]]; // Rotate through agents

    for (const agent of agentsToSpeak) {
      const prompt = createDiscussionPrompt(
        agent,
        idea,
        conversationHistory,
        round
      );

      const chatMessages: ChatMessage[] = [
        {
          role: "system",
          content: prompt,
        },
        {
          role: "user",
          content: round === 1
            ? "Share your initial thoughts on how to accomplish this goal, including potential obstacles and solutions."
            : "Continue the discussion. Respond to what others have said and add your insights.",
        },
      ];

      try {
        const response = await model.chat(chatMessages, {
          temperature: settings.responseSettings.agentTemperature,
          maxTokens: MAX_RESPONSE_TOKENS,
        });

        const message: DiscussionMessage = {
          agentId: agent.id,
          agentName: agent.name,
          content: response.trim(),
          timestamp: Date.now(),
          round,
          isUser: false,
        };

        messages.push(message);
        conversationHistory.push(message);

        // Callback for real-time updates
        if (onMessage) {
          onMessage(message);
        }

        console.log(`${agent.name}: ${response.substring(0, 100)}...`);
      } catch (error) {
        console.error(`Error getting response from ${agent.name}:`, error);
        // Continue with other agents even if one fails
        const errorMessage: DiscussionMessage = {
          agentId: agent.id,
          agentName: agent.name,
          content: `[Error: Could not generate response]`,
          timestamp: Date.now(),
          round,
          isUser: false,
        };
        messages.push(errorMessage);
        conversationHistory.push(errorMessage);
      }
    }

    // After minimum rounds, check if we should continue
    if (round >= MIN_ROUNDS && round < MAX_ROUNDS) {
      // Could add logic here to check if discussion is complete
      // For now, we'll continue to MAX_ROUNDS
    }
  }

  // Generate a summary of the discussion
  const summaryPrompt = `Summarize the following discussion about accomplishing a goal.

Goal: ${idea}

Discussion:
${messages.map(m => `${m.agentName} (Round ${m.round}): ${m.content}`).join('\n\n')}

Provide a concise summary (3-5 sentences) of:
1. Key obstacles identified
2. Main solutions proposed
3. Overall approach recommended`;

  let summary = "";
  try {
    const summaryMessages: ChatMessage[] = [
      {
        role: "system",
        content: "You are a discussion moderator. Summarize conversations clearly and concisely.",
      },
      {
        role: "user",
        content: summaryPrompt,
      },
    ];

    summary = await model.chat(summaryMessages, {
      temperature: settings.responseSettings.moderatorTemperature,
    });
  } catch (error) {
    console.error("Error generating summary:", error);
    summary = "Summary generation failed.";
  }

  return {
    idea,
    messages,
    summary,
  };
}

