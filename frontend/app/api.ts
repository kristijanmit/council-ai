/**
 * API client for communicating with the backend
 */

import type { BrainstormResponse, Settings, DiscussionResponse, DiscussionMessage } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export async function submitIdea(idea: string): Promise<BrainstormResponse> {
  const response = await fetch(`${API_BASE_URL}/api/brainstorm`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ idea }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export async function getSettings(): Promise<Settings> {
  const response = await fetch(`${API_BASE_URL}/api/settings`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

export async function updateSettings(settings: Settings): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/settings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(settings),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }
}

export function startDiscussion(
  idea: string,
  onMessage: (message: DiscussionMessage) => void,
  onSummary: (summary: string) => void,
  onError: (error: string) => void,
  onComplete: () => void,
  onSessionId?: (sessionId: string) => void
): () => void {
  // Use EventSource-like approach with fetch for POST request
  // Since EventSource only supports GET, we'll use fetch with streaming
  let abortController: AbortController | null = null;

  const runStream = async () => {
    abortController = new AbortController();

    try {
      const response = await fetch(`${API_BASE_URL}/api/discussion`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ idea }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: "Unknown error" }));
        onError(error.error || `HTTP error! status: ${response.status}`);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        onError("No response body");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || ""; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              
              switch (data.type) {
                case "message":
                  onMessage(data.data);
                  break;
                case "summary":
                  onSummary(data.data);
                  break;
                case "error":
                  onError(data.data);
                  break;
                case "complete":
                  onComplete();
                  break;
                case "sessionId":
                  if (onSessionId) {
                    onSessionId(data.data);
                  }
                  break;
              }
            } catch (e) {
              console.error("Error parsing SSE data:", e);
            }
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        // Aborted, do nothing
        return;
      }
      onError(error instanceof Error ? error.message : "Unknown error");
    }
  };

  runStream();

  // Return abort function
  return () => {
    if (abortController) {
      abortController.abort();
    }
  };
}

export function sendUserMessage(
  sessionId: string,
  message: string,
  onMessage: (message: DiscussionMessage) => void,
  onError: (error: string) => void,
  onComplete: () => void
): () => void {
  let abortController: AbortController | null = null;

  const runStream = async () => {
    abortController = new AbortController();

    try {
      const response = await fetch(`${API_BASE_URL}/api/discussion/user-message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sessionId, message }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: "Unknown error" }));
        onError(error.error || `HTTP error! status: ${response.status}`);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        onError("No response body");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              
              switch (data.type) {
                case "message":
                  onMessage(data.data);
                  break;
                case "error":
                  onError(data.data);
                  break;
                case "userMessageComplete":
                  onComplete();
                  break;
              }
            } catch (e) {
              console.error("Error parsing SSE data:", e);
            }
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      onError(error instanceof Error ? error.message : "Unknown error");
    }
  };

  runStream();

  return () => {
    if (abortController) {
      abortController.abort();
    }
  };
}

