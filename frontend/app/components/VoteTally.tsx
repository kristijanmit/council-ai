"use client";

import type { VoteTally } from "../types";

interface VoteTallyProps {
  tally: VoteTally;
}

export default function VoteTallyDisplay({ tally }: VoteTallyProps) {
  const total = tally.go + tally.caution + tally.no + tally.unsure;
  const goPercent = total > 0 ? (tally.go / total) * 100 : 0;
  const cautionPercent = total > 0 ? (tally.caution / total) * 100 : 0;
  const noPercent = total > 0 ? (tally.no / total) * 100 : 0;
  const unsurePercent = total > 0 ? (tally.unsure / total) * 100 : 0;

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <h3 className="text-xl font-semibold text-gray-900 mb-4">Vote Tally</h3>
      <div className="space-y-4">
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm font-medium text-green-700">Go</span>
            <span className="text-sm text-gray-600">
              {tally.go} ({goPercent.toFixed(0)}%)
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all"
              style={{ width: `${goPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm font-medium text-yellow-700">Caution</span>
            <span className="text-sm text-gray-600">
              {tally.caution} ({cautionPercent.toFixed(0)}%)
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-yellow-500 h-2 rounded-full transition-all"
              style={{ width: `${cautionPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm font-medium text-red-700">No</span>
            <span className="text-sm text-gray-600">
              {tally.no} ({noPercent.toFixed(0)}%)
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-red-500 h-2 rounded-full transition-all"
              style={{ width: `${noPercent}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm font-medium text-gray-700">Unsure</span>
            <span className="text-sm text-gray-600">
              {tally.unsure} ({unsurePercent.toFixed(0)}%)
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-gray-500 h-2 rounded-full transition-all"
              style={{ width: `${unsurePercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

