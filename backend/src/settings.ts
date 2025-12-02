/**
 * Settings management for agent configurations and response customization
 */

import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { AGENTS } from "./agents.js";
import type { AgentConfig } from "./types.js";
import { DEFAULT_RESPONSE_SCHEMA, type ResponseSchemaConfig } from "./responseSchema.js";
import { stripSchemaFromPrompt } from "./schemaUtils.js";

const SETTINGS_FILE = join(process.cwd(), "settings.json");

export interface ResponseSettings {
  agentTemperature: number;
  moderatorTemperature: number;
  responseFormat: "json" | "markdown";
}

export interface Settings {
  agents: AgentConfig[];
  responseSettings: ResponseSettings;
  responseSchema: ResponseSchemaConfig;
}

const DEFAULT_RESPONSE_SETTINGS: ResponseSettings = {
  agentTemperature: 0.7,
  moderatorTemperature: 0.8,
  responseFormat: "json",
};

/**
 * Loads settings from file, or returns defaults
 */
export function loadSettings(): Settings {
  if (existsSync(SETTINGS_FILE)) {
    try {
      const content = readFileSync(SETTINGS_FILE, "utf-8");
      const settings = JSON.parse(content) as Settings;
      
      // Validate and merge with defaults
      // Clean up any agents that might have embedded schemas
      const cleanedAgents = settings.agents && settings.agents.length > 0
        ? settings.agents.map(agent => ({
            ...agent,
            systemPrompt: stripSchemaFromPrompt(agent.systemPrompt),
          }))
        : AGENTS;

      return {
        agents: cleanedAgents,
        responseSettings: {
          ...DEFAULT_RESPONSE_SETTINGS,
          ...(settings.responseSettings || {}),
        },
        responseSchema: {
          ...DEFAULT_RESPONSE_SCHEMA,
          ...(settings.responseSchema || {}),
        },
      };
    } catch (error) {
      console.error("Error loading settings:", error);
      return getDefaultSettings();
    }
  }
  
  return getDefaultSettings();
}

/**
 * Saves settings to file
 */
export function saveSettings(settings: Settings): void {
  try {
    // Validate settings
    if (!settings.agents || settings.agents.length === 0) {
      throw new Error("At least one agent is required");
    }

    // Clean agents by stripping any embedded schemas before saving
    const cleanedAgents = settings.agents.map(agent => ({
      ...agent,
      systemPrompt: stripSchemaFromPrompt(agent.systemPrompt),
    }));

    // Validate each agent
    for (const agent of cleanedAgents) {
      if (!agent.id || !agent.name || !agent.systemPrompt) {
        throw new Error("Each agent must have id, name, and systemPrompt");
      }
    }

    // Save with cleaned agents
    const cleanedSettings: Settings = {
      ...settings,
      agents: cleanedAgents,
    };

    writeFileSync(SETTINGS_FILE, JSON.stringify(cleanedSettings, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving settings:", error);
    throw error;
  }
}

/**
 * Returns default settings
 */
export function getDefaultSettings(): Settings {
  return {
    agents: AGENTS,
    responseSettings: DEFAULT_RESPONSE_SETTINGS,
    responseSchema: DEFAULT_RESPONSE_SCHEMA,
  };
}

