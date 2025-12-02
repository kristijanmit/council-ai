"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { startDiscussion, sendUserMessage } from "../api";
import type { DiscussionResponse, DiscussionMessage } from "../types";

export default function DiscussionPage() {
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<DiscussionMessage[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentIdea, setCurrentIdea] = useState<string | null>(null);
  const [abortFn, setAbortFn] = useState<(() => void) | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [userInput, setUserInput] = useState("");
  const [sendingUserMessage, setSendingUserMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) return;

    // Abort any existing discussion
    if (abortFn) {
      abortFn();
    }

    setLoading(true);
    setError(null);
    setMessages([]);
    setSummary(null);
    setCurrentIdea(idea.trim());

    const abort = startDiscussion(
      idea.trim(),
      (message) => {
        // Add message as it arrives
        setMessages((prev) => [...prev, message]);
      },
      (summaryText) => {
        // Set summary when it arrives
        setSummary(summaryText);
      },
      (errorMsg) => {
        // Handle errors
        setError(errorMsg);
        setLoading(false);
      },
      () => {
        // Discussion complete (but keep session active for user interruptions)
        setLoading(false);
        setAbortFn(null);
      },
      (sid) => {
        // Store session ID for user interruptions
        setSessionId(sid);
      }
    );

    setAbortFn(() => abort);
  };

  const handleUserMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || !sessionId || sendingUserMessage) return;

    const userMessageText = userInput.trim();
    setSendingUserMessage(true);
    setUserInput("");

    // Add user message immediately to UI
    const userMessage: DiscussionMessage = {
      agentId: "user",
      agentName: "You",
      content: userMessageText,
      timestamp: Date.now(),
      round: messages.length > 0 
        ? Math.max(...messages.map(m => m.round))
        : 1,
      isUser: true,
    };
    setMessages((prev) => [...prev, userMessage]);

    const abort = sendUserMessage(
      sessionId,
      userMessageText,
      (message) => {
        // Add agent response as it arrives
        setMessages((prev) => [...prev, message]);
      },
      (errorMsg) => {
        setError(errorMsg);
        setSendingUserMessage(false);
      },
      () => {
        setSendingUserMessage(false);
      }
    );

    // Store abort function if needed
    // For now, we'll let it complete
  };

  // Group messages by round for better visualization
  const messagesByRound = messages.reduce((acc, msg) => {
    if (!acc[msg.round]) {
      acc[msg.round] = [];
    }
    acc[msg.round].push(msg);
    return acc;
  }, {} as Record<number, DiscussionMessage[]>);

  // Get unique agent colors
  const agentColors: Record<string, string> = {};
  const colors = [
    "bg-blue-100 text-blue-800 border-blue-300",
    "bg-green-100 text-green-800 border-green-300",
    "bg-purple-100 text-purple-800 border-purple-300",
    "bg-orange-100 text-orange-800 border-orange-300",
    "bg-pink-100 text-pink-800 border-pink-300",
    "bg-indigo-100 text-indigo-800 border-indigo-300",
  ];

  messages.forEach((msg, idx) => {
    if (!agentColors[msg.agentId] && !msg.isUser) {
      agentColors[msg.agentId] = colors[idx % colors.length];
    }
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-2">
            <h1 className="text-4xl font-bold text-gray-900">Agent Discussion</h1>
            <Link
              href="/"
              className="text-blue-600 hover:text-blue-700 font-medium text-sm px-3 py-1 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
            >
              Home
            </Link>
            <Link
              href="/settings"
              className="text-blue-600 hover:text-blue-700 font-medium text-sm px-3 py-1 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
            >
              Settings
            </Link>
          </div>
          <p className="text-lg text-gray-600">
            Watch AI agents collaborate in real-time to break down ideas and solve problems
          </p>
        </div>

        {/* Input Form */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="idea"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Describe the goal or idea to discuss
              </label>
              <textarea
                id="idea"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Enter a goal or idea that agents should discuss and break down..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-black"
                rows={4}
                disabled={loading}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading || !idea.trim()}
                className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Agents are discussing...
                  </span>
                ) : (
                  "Start Discussion"
                )}
              </button>
              {loading && abortFn && (
                <button
                  type="button"
                  onClick={() => {
                    if (abortFn) {
                      abortFn();
                      setLoading(false);
                      setAbortFn(null);
                    }
                  }}
                  className="px-4 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors"
                >
                  Stop
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-800">
              <strong>Error:</strong> {error}
            </p>
          </div>
        )}

        {/* Discussion Results */}
        {currentIdea && (
          <div className="space-y-6">
            {/* Idea Display */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                Discussion Goal
              </h2>
              <p className="text-gray-700 text-lg">{currentIdea}</p>
            </div>

            {/* Messages */}
            {(messages.length > 0 || loading) && (
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-semibold text-gray-900 mb-6">
                  Discussion {loading && <span className="text-sm text-gray-500 font-normal">(in progress...)</span>}
                </h2>
                <div className="space-y-6">
                  {Object.entries(messagesByRound)
                    .sort(([a], [b]) => Number(a) - Number(b))
                    .map(([round, roundMessages]) => (
                      <div key={round} className="space-y-4">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="h-px flex-1 bg-gray-300"></div>
                          <span className="text-sm font-semibold text-gray-500 px-3">
                            Round {round}
                          </span>
                          <div className="h-px flex-1 bg-gray-300"></div>
                        </div>
                        {roundMessages.map((message, idx) => (
                          <div
                            key={`${message.agentId}-${message.timestamp}-${idx}`}
                            className={`flex gap-4 animate-fade-in ${message.isUser ? "flex-row-reverse" : ""}`}
                          >
                            <div className="flex-shrink-0">
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                                  message.isUser
                                    ? "bg-blue-600 text-white"
                                    : agentColors[message.agentId] || "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {message.isUser ? "👤" : message.agentName.charAt(0)}
                              </div>
                            </div>
                            <div className="flex-1">
                              <div className={`flex items-center gap-2 mb-1 ${message.isUser ? "justify-end" : ""}`}>
                                <span className="font-semibold text-gray-900">
                                  {message.agentName}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {new Date(message.timestamp).toLocaleTimeString()}
                                </span>
                              </div>
                              <div
                                className={`rounded-lg p-4 border ${
                                  message.isUser
                                    ? "bg-blue-50 border-blue-200"
                                    : "bg-gray-50 border-gray-200"
                                }`}
                              >
                                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                                  {message.content}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  {loading && messages.length > 0 && (
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                      <svg
                        className="animate-spin h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Waiting for next agent response...
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>
            )}

            {/* User Input During Discussion */}
            {sessionId && (
              <div className="bg-white rounded-lg shadow-lg p-6 border-2 border-blue-300">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Add Your Perspective
                </h3>
                <p className="text-sm text-gray-600 mb-3">
                  Interrupt the discussion with your thoughts. Agents will respond to your input.
                </p>
                <form onSubmit={handleUserMessage} className="space-y-3">
                  <textarea
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    placeholder="Share your thoughts, concerns, or questions..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-black"
                    rows={3}
                    disabled={sendingUserMessage}
                  />
                  <button
                    type="submit"
                    disabled={!userInput.trim() || sendingUserMessage}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {sendingUserMessage ? (
                      <span className="flex items-center justify-center">
                        <svg
                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        Sending...
                      </span>
                    ) : (
                      "Send Message"
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* Summary */}
            {summary && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg shadow-lg p-6 border border-blue-200">
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                  Discussion Summary
                </h2>
                <div className="prose max-w-none">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {summary}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

