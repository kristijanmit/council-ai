"use client";

import { useState } from "react";
import Link from "next/link";
import { submitIdea } from "./api";
import type { BrainstormResponse } from "./types";
import AgentCard from "./components/AgentCard";
import VoteTallyDisplay from "./components/VoteTally";
import ModeratorSummary from "./components/ModeratorSummary";

export default function Home() {
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BrainstormResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await submitIdea(idea.trim());
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-2">
            <h1 className="text-4xl font-bold text-gray-900">Council AI</h1>
            <Link
              href="/discussion"
              className="text-blue-600 hover:text-blue-700 font-medium text-sm px-3 py-1 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
            >
              Discussion
            </Link>
            <Link
              href="/settings"
              className="text-blue-600 hover:text-blue-700 font-medium text-sm px-3 py-1 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
            >
              Settings
            </Link>
          </div>
          <p className="text-lg text-gray-600">
            Multi-agent brainstorming & decision-support system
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
                Describe your idea
              </label>
              <textarea
                id="idea"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Enter your idea here..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-black"
                rows={4}
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading || !idea.trim()}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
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
                  Analyzing with the council...
                </span>
              ) : (
                "Submit Idea"
              )}
            </button>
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

        {/* Results */}
        {result && (
          <div className="space-y-6">
            {/* Idea Display */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                Idea Analyzed
              </h2>
              <p className="text-gray-700 text-lg">{result.idea}</p>
            </div>

            {/* Vote Tally */}
            <VoteTallyDisplay tally={result.voteTally} />

            {/* Agent Opinions */}
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Individual Agent Opinions
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {result.agentOutputs.map((agent) => (
                  <AgentCard key={agent.agentId} agent={agent} />
                ))}
              </div>
            </div>

            {/* Moderator Summary */}
            <ModeratorSummary content={result.moderatorResponse} />
          </div>
        )}
      </div>
    </div>
  );
}
