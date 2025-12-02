/**
 * Model abstraction layer for OpenAI-compatible APIs
 * Supports Ollama and OpenAI via environment configuration
 */

import type { ChatModel, ChatMessage } from "./types.js";

interface ChatCompletionResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
  error?: {
    message: string;
    type?: string;
  };
}

export class GenericModel implements ChatModel {
  private provider: string;
  private modelName: string;
  private baseUrl: string;
  private apiKey?: string;

  constructor() {
    this.provider = process.env.MODEL_PROVIDER || "ollama";
    this.modelName = process.env.MODEL_NAME || "llama3.1";
    
    // Set base URL based on provider
    if (this.provider === "openai") {
      this.baseUrl = process.env.MODEL_BASE_URL || "https://api.openai.com/v1";
      this.apiKey = process.env.OPENAI_API_KEY;
      
      if (!this.apiKey) {
        throw new Error(
          "OPENAI_API_KEY is required when MODEL_PROVIDER=openai"
        );
      }
    } else {
      // Default to Ollama
      // Use 127.0.0.1 instead of localhost for Node.js fetch compatibility
      this.baseUrl = process.env.MODEL_BASE_URL || "http://127.0.0.1:11434/v1";
    }
  }

  async chat(
    messages: ChatMessage[],
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<string> {
    const url = `${this.baseUrl}/chat/completions`;
    
    const body: Record<string, any> = {
      model: this.modelName,
      messages: messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      temperature: options?.temperature ?? 0.7,
    };

    // Add max_tokens if specified (some models use max_tokens, others use max_completion_tokens)
    if (options?.maxTokens !== undefined) {
      body.max_tokens = options.maxTokens;
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // Add Authorization header for OpenAI
    if (this.provider === "openai" && this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minute timeout

      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `API request failed: ${response.status} ${response.statusText}\n${errorText}`
        );
      }

      const data: ChatCompletionResponse = await response.json();

      // Check for API-level errors
      if (data.error) {
        throw new Error(`API error: ${data.error.message || "Unknown error"}`);
      }

      if (!data.choices || data.choices.length === 0) {
        throw new Error("API response has no choices");
      }

      const content = data.choices[0].message.content;
      
      if (!content) {
        throw new Error("API response has no content");
      }

      return content;
    } catch (error) {
      if (error instanceof Error) {
        // Provide more context for connection errors
        if (error.name === 'AbortError') {
          throw new Error(`Request timeout: The model took too long to respond. URL: ${url}`);
        }
        if (error.message.includes('fetch failed') || error.message.includes('ECONNREFUSED')) {
          throw new Error(
            `Connection failed: Could not connect to ${url}. ` +
            `Make sure Ollama is running (try: ollama serve) and accessible at ${this.baseUrl}`
          );
        }
        throw new Error(`Model chat error: ${error.message}`);
      }
      throw new Error(`Model chat error: ${String(error)}`);
    }
  }
}

