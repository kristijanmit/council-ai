"use client";

import type { AgentOutput } from "../types";

interface AgentCardProps {
  agent: AgentOutput;
}

const voteColors = {
  go: "bg-green-100 text-green-800 border-green-300",
  caution: "bg-yellow-100 text-yellow-800 border-yellow-300",
  no: "bg-red-100 text-red-800 border-red-300",
  unsure: "bg-gray-100 text-gray-800 border-gray-300",
};

const voteLabels = {
  go: "GO",
  caution: "CAUTION",
  no: "NO",
  unsure: "UNSURE",
};

export default function AgentCard({ agent }: AgentCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{agent.agentName}</h3>
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${voteColors[agent.vote]}`}
          >
            {voteLabels[agent.vote]}
          </span>
          <span className="text-sm text-gray-500">{agent.confidence}%</span>
        </div>
      </div>

      <p className="text-gray-700 mb-4 leading-relaxed">{agent.analysis}</p>

      {agent.pros.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-green-700 mb-2">Pros</h4>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
            {agent.pros.map((pro, idx) => (
              <li key={idx}>{pro}</li>
            ))}
          </ul>
        </div>
      )}

      {agent.cons.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-red-700 mb-2">Cons</h4>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
            {agent.cons.map((con, idx) => (
              <li key={idx}>{con}</li>
            ))}
          </ul>
        </div>
      )}

      {agent.risks.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-orange-700 mb-2">Risks</h4>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
            {agent.risks.map((risk, idx) => (
              <li key={idx}>{risk}</li>
            ))}
          </ul>
        </div>
      )}

      {agent.opportunities.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-blue-700 mb-2">Opportunities</h4>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
            {agent.opportunities.map((opp, idx) => (
              <li key={idx}>{opp}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

