"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getSettings, updateSettings } from "../api";
import type {
  AgentConfig,
  ResponseSettings,
  ResponseSchemaConfig,
} from "../types";

// Generate agent ID from name: lowercase and replace spaces with hyphens
function generateAgentId(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export default function SettingsPage() {
  const [agents, setAgents] = useState<AgentConfig[]>([]);
  const [responseSettings, setResponseSettings] = useState<ResponseSettings>({
    agentTemperature: 0.7,
    moderatorTemperature: 0.8,
    responseFormat: "json",
  });
  const [responseSchema, setResponseSchema] = useState<ResponseSchemaConfig>({
    instructions: "",
    schema: "",
    example: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    let loadedAgents: AgentConfig[] = [];

    try {
      const settings = await getSettings();
      // Regenerate IDs from names to ensure consistency
      loadedAgents = settings.agents.map((agent) => ({
        ...agent,
        id: generateAgentId(agent.name),
      }));
      setAgents(loadedAgents);
      setResponseSettings(settings.responseSettings);
      setResponseSchema(
        settings.responseSchema || {
          instructions:
            "CRITICAL: You MUST respond with ONLY a valid JSON object. Do not include any explanatory text, comments, or markdown code fences before or after the JSON. Start your response directly with { and end with }.",
          schema: `{
  "analysis": "string (3-6 sentences overall analysis)",
  "pros": ["string", "..."],
  "cons": ["string", "..."],
  "risks": ["string", "..."],
  "opportunities": ["string", "..."],
  "vote": "go" | "caution" | "no" | "unsure",
  "confidence": number (0-100)
}`,
          example:
            '{"analysis": "This is a solid idea with good potential.", "pros": ["Benefit 1"], "cons": ["Challenge 1"], "risks": [], "opportunities": [], "vote": "go", "confidence": 75}',
        }
      );
    } catch (error) {
      console.error("Failed to load settings:", error);
      // Load defaults if API fails
      const API_BASE_URL =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      try {
        const defaultAgents = await fetch(
          `${API_BASE_URL}/api/default-agents`
        ).then((r) => r.json().catch(() => []));
        if (defaultAgents.length > 0) {
          loadedAgents = defaultAgents;
          setAgents(defaultAgents);
        }
      } catch (e) {
        console.error("Failed to load default agents:", e);
      }
    }

    // If we still have no agents, add a default one
    if (loadedAgents.length === 0) {
      const defaultName = "Default Agent";
      setAgents([
        {
          id: generateAgentId(defaultName),
          name: defaultName,
          description: "A default agent persona",
          systemPrompt:
            "You are an agent in a decision council. Evaluate ideas thoughtfully and provide structured feedback.",
        },
      ]);
    }

    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      await updateSettings({
        agents,
        responseSettings,
        responseSchema,
      });
      setSaveMessage("Settings saved successfully!");
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (error) {
      setSaveMessage(
        `Failed to save: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAgentChange = (
    index: number,
    field: keyof AgentConfig,
    value: string
  ) => {
    const updated = [...agents];
    updated[index] = { ...updated[index], [field]: value };

    // Auto-generate ID when name changes
    if (field === "name") {
      updated[index].id = generateAgentId(value);
    }

    setAgents(updated);
  };

  const handleAddAgent = () => {
    const newName = "New Agent";
    setAgents([
      ...agents,
      {
        id: generateAgentId(newName),
        name: newName,
        description: "",
        systemPrompt: "",
      },
    ]);
  };

  const handleRemoveAgent = (index: number) => {
    if (agents.length > 1) {
      setAgents(agents.filter((_, i) => i !== index));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Settings</h1>
            <p className="text-lg text-gray-600">
              Customize agent personas and response behavior
            </p>
          </div>
          <Link
            href="/"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Home
          </Link>
        </div>

        {/* Save Message */}
        {saveMessage && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              saveMessage.includes("Failed")
                ? "bg-red-50 border border-red-200 text-red-800"
                : "bg-green-50 border border-green-200 text-green-800"
            }`}
          >
            {saveMessage}
          </div>
        )}

        {/* Response Schema */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Response Schema
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Define the common JSON schema and format instructions that all
            agents will use. This is automatically appended to each agent's
            system prompt.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Instructions
              </label>
              <textarea
                value={responseSchema.instructions}
                onChange={(e) =>
                  setResponseSchema({
                    ...responseSchema,
                    instructions: e.target.value,
                  })
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none font-mono text-sm text-black"
                rows={3}
                placeholder="Instructions for how agents should format their responses..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Schema Definition
              </label>
              <textarea
                value={responseSchema.schema}
                onChange={(e) =>
                  setResponseSchema({
                    ...responseSchema,
                    schema: e.target.value,
                  })
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none font-mono text-sm text-black"
                rows={10}
                placeholder="JSON schema definition..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Example Response
              </label>
              <textarea
                value={responseSchema.example}
                onChange={(e) =>
                  setResponseSchema({
                    ...responseSchema,
                    example: e.target.value,
                  })
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none font-mono text-sm text-black"
                rows={2}
                placeholder="Example of a correctly formatted response..."
              />
            </div>
          </div>
        </div>

        {/* Response Settings */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Response Customization
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Agent Temperature: {responseSettings.agentTemperature}
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={responseSettings.agentTemperature}
                onChange={(e) =>
                  setResponseSettings({
                    ...responseSettings,
                    agentTemperature: parseFloat(e.target.value),
                  })
                }
                className="w-full text-black"
              />
              <p className="text-xs text-gray-500 mt-1">
                Controls randomness in agent responses (0 = deterministic, 2 =
                very creative)
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Moderator Temperature: {responseSettings.moderatorTemperature}
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={responseSettings.moderatorTemperature}
                onChange={(e) =>
                  setResponseSettings({
                    ...responseSettings,
                    moderatorTemperature: parseFloat(e.target.value),
                  })
                }
                className="w-full text-black"
              />
              <p className="text-xs text-gray-500 mt-1">
                Controls randomness in moderator summary (0 = deterministic, 2 =
                very creative)
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Response Format
              </label>
              <select
                value={responseSettings.responseFormat}
                onChange={(e) =>
                  setResponseSettings({
                    ...responseSettings,
                    responseFormat: e.target.value as "json" | "markdown",
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
              >
                <option value="json">JSON (Structured)</option>
                <option value="markdown">Markdown (Narrative)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Agent Personas */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-gray-900">
              Agent Personas
            </h2>
            <button
              onClick={handleAddAgent}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              + Add Agent
            </button>
          </div>

          <div className="space-y-6">
            {agents.map((agent, index) => (
              <div
                key={agent.id}
                className="border border-gray-200 rounded-lg p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Agent {index + 1}
                  </h3>
                  {agents.length > 1 && (
                    <button
                      onClick={() => handleRemoveAgent(index)}
                      className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Agent Name
                  </label>
                  <input
                    type="text"
                    value={agent.name}
                    onChange={(e) =>
                      handleAgentChange(index, "name", e.target.value)
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                    placeholder="e.g., Visionary Strategist"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={agent.description}
                    onChange={(e) =>
                      handleAgentChange(index, "description", e.target.value)
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                    placeholder="Brief description of this agent's role"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    System Prompt
                  </label>
                  <textarea
                    value={agent.systemPrompt}
                    onChange={(e) =>
                      handleAgentChange(index, "systemPrompt", e.target.value)
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none font-mono text-sm text-black"
                    rows={8}
                    placeholder="Enter the system prompt that defines this agent's personality and behavior..."
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    This prompt defines how the agent thinks and responds. The
                    response schema (defined above) will be automatically
                    appended to this prompt when the agent runs.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}
