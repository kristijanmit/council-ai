/**
 * Express API server for the council AI backend
 */

import "dotenv/config";
import express from "express";
import cors from "cors";
import { runBrainstorm, tallyVotes } from "./orchestrator.js";
import { runDiscussion } from "./discussion.js";
import type { BrainstormResult, DiscussionResult, DiscussionMessage } from "./types.js";
import { loadSettings, saveSettings, getDefaultSettings } from "./settings.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Get settings endpoint
app.get("/api/settings", (req, res) => {
  try {
    const settings = loadSettings();
    res.json(settings);
  } catch (error) {
    console.error("Error loading settings:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
});

// Update settings endpoint
app.post("/api/settings", (req, res) => {
  try {
    const settings = req.body;
    saveSettings(settings);
    res.json({ success: true });
  } catch (error) {
    console.error("Error saving settings:", error);
    res.status(400).json({
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
});

// Get default agents endpoint (for frontend initialization)
app.get("/api/default-agents", (req, res) => {
  try {
    const defaultSettings = getDefaultSettings();
    res.json(defaultSettings.agents);
  } catch (error) {
    console.error("Error getting default agents:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
});

// Brainstorm endpoint
app.post("/api/brainstorm", async (req, res) => {
  try {
    const { idea } = req.body;

    if (!idea || typeof idea !== "string" || idea.trim().length === 0) {
      return res.status(400).json({
        error: "Idea is required and must be a non-empty string",
      });
    }

    console.log(`\n🤔 Analyzing idea: ${idea}\n`);

    // Run brainstorming
    const result: BrainstormResult = await runBrainstorm(idea.trim());

    // Calculate vote tally
    const tally = tallyVotes(result.agentOutputs);

    // Return result
    res.json({
      idea: idea.trim(),
      agentOutputs: result.agentOutputs,
      moderatorResponse: result.moderatorResponse,
      voteTally: tally,
    });
  } catch (error) {
    console.error("Error in brainstorm endpoint:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
});

// Store active discussions in memory (in production, use Redis or similar)
const activeDiscussions = new Map<string, {
  idea: string;
  messages: DiscussionMessage[];
  onMessage?: (message: DiscussionMessage) => void;
}>();

// Discussion endpoint with Server-Sent Events for real-time streaming
app.post("/api/discussion", async (req, res) => {
  try {
    const { idea, sessionId } = req.body;

    if (!idea || typeof idea !== "string" || idea.trim().length === 0) {
      return res.status(400).json({
        error: "Idea is required and must be a non-empty string",
      });
    }

    const discussionId = sessionId || `discussion-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    console.log(`\n💬 Starting discussion about: ${idea}\n`);

    // Set up SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    // Send initial idea and session ID
    res.write(`data: ${JSON.stringify({ type: "idea", data: idea.trim() })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: "sessionId", data: discussionId })}\n\n`);

    // Store discussion state
    const messages: DiscussionMessage[] = [];
    activeDiscussions.set(discussionId, {
      idea: idea.trim(),
      messages,
      onMessage: (message) => {
        messages.push(message);
        res.write(`data: ${JSON.stringify({ type: "message", data: message })}\n\n`);
      },
    });

    // Run discussion with callback for real-time updates
    const result: DiscussionResult = await runDiscussion(idea.trim(), (message) => {
      messages.push(message);
      res.write(`data: ${JSON.stringify({ type: "message", data: message })}\n\n`);
    });

    // Send summary when complete
    if (result.summary) {
      res.write(`data: ${JSON.stringify({ type: "summary", data: result.summary })}\n\n`);
    }

    // Send completion signal
    res.write(`data: ${JSON.stringify({ type: "complete" })}\n\n`);
    res.end();
    
    // Keep discussion active for user interruptions (don't delete immediately)
    // Clean up after a longer delay (5 minutes) to allow user messages
    setTimeout(() => {
      activeDiscussions.delete(discussionId);
    }, 300000); // Keep for 5 minutes after completion
  } catch (error) {
    console.error("Error in discussion endpoint:", error);
    // Send error via SSE
    res.write(`data: ${JSON.stringify({ 
      type: "error", 
      data: error instanceof Error ? error.message : "Internal server error" 
    })}\n\n`);
    res.end();
  }
});

// Endpoint to inject user message into ongoing discussion
app.post("/api/discussion/user-message", async (req, res) => {
  try {
    const { sessionId, message } = req.body;

    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({
        error: "Session ID is required",
      });
    }

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return res.status(400).json({
        error: "Message is required and must be a non-empty string",
      });
    }

    const discussion = activeDiscussions.get(sessionId);
    if (!discussion) {
      return res.status(404).json({
        error: "Discussion session not found",
      });
    }

    // Create user message
    const userMessage: DiscussionMessage = {
      agentId: "user",
      agentName: "You",
      content: message.trim(),
      timestamp: Date.now(),
      round: discussion.messages.length > 0 
        ? Math.max(...discussion.messages.map(m => m.round))
        : 1,
      isUser: true,
    };

    // Add user message to history
    discussion.messages.push(userMessage);

    // Set up SSE headers for response
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");

    // Send user message (frontend already shows it, but send for consistency)
    res.write(`data: ${JSON.stringify({ type: "message", data: userMessage })}\n\n`);

    // Get next agent response
    const { getNextAgentResponse } = await import("./discussion.js");
    const nextRound = userMessage.round;
    
    const agentResponse = await getNextAgentResponse(
      discussion.idea,
      discussion.messages,
      nextRound,
      (msg) => {
        discussion.messages.push(msg);
        res.write(`data: ${JSON.stringify({ type: "message", data: msg })}\n\n`);
      }
    );

    if (agentResponse) {
      discussion.messages.push(agentResponse);
    }

    res.write(`data: ${JSON.stringify({ type: "userMessageComplete" })}\n\n`);
    res.end();
  } catch (error) {
    console.error("Error in user message endpoint:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log(`   Brainstorm API: POST http://localhost:${PORT}/api/brainstorm`);
  console.log(`   Discussion API: POST http://localhost:${PORT}/api/discussion`);
});

