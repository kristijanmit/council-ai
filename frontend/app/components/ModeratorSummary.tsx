"use client";

import { useMemo } from "react";

interface ModeratorSummaryProps {
  content: string;
}

export default function ModeratorSummary({ content }: ModeratorSummaryProps) {
  // Simple markdown rendering
  const formattedContent = useMemo(() => {
    const lines = content.split("\n");
    const elements: JSX.Element[] = [];
    let currentParagraph: string[] = [];
    let listItems: string[] = [];
    let inList = false;
    let keyCounter = 0;

    const flushParagraph = () => {
      if (currentParagraph.length > 0) {
        const text = currentParagraph.join(" ");
        // Simple bold text replacement
        const parts: (string | JSX.Element)[] = [];
        let lastIndex = 0;
        const boldRegex = /\*\*(.+?)\*\*/g;
        let match;

        while ((match = boldRegex.exec(text)) !== null) {
          if (match.index > lastIndex) {
            parts.push(text.substring(lastIndex, match.index));
          }
          parts.push(
            <strong key={`bold-${keyCounter++}`} className="font-semibold text-gray-900">
              {match[1]}
            </strong>
          );
          lastIndex = match.index + match[0].length;
        }
        if (lastIndex < text.length) {
          parts.push(text.substring(lastIndex));
        }

        elements.push(
          <p key={keyCounter++} className="mb-4 text-gray-700 leading-relaxed">
            {parts.length > 0 ? parts : text}
          </p>
        );
        currentParagraph = [];
      }
    };

    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={keyCounter++} className="list-disc list-inside mb-4 space-y-2 text-gray-700">
            {listItems.map((item, idx) => (
              <li key={idx}>{item.replace(/^[-*]\s*/, "")}</li>
            ))}
          </ul>
        );
        listItems = [];
      }
      inList = false;
    };

    lines.forEach((line) => {
      const trimmed = line.trim();

      if (!trimmed) {
        flushList();
        flushParagraph();
        return;
      }

      // Headers
      if (trimmed.startsWith("# ")) {
        flushList();
        flushParagraph();
        elements.push(
          <h2 key={keyCounter++} className="text-2xl font-bold text-gray-900 mt-6 mb-4">
            {trimmed.substring(2)}
          </h2>
        );
      } else if (trimmed.startsWith("## ")) {
        flushList();
        flushParagraph();
        elements.push(
          <h3 key={keyCounter++} className="text-xl font-semibold text-gray-900 mt-4 mb-3">
            {trimmed.substring(3)}
          </h3>
        );
      } else if (trimmed.startsWith("### ")) {
        flushList();
        flushParagraph();
        elements.push(
          <h4 key={keyCounter++} className="text-lg font-semibold text-gray-800 mt-3 mb-2">
            {trimmed.substring(4)}
          </h4>
        );
      }
      // List items
      else if (trimmed.match(/^[-*]\s+/)) {
        flushParagraph();
        inList = true;
        listItems.push(trimmed);
      }
      // Regular paragraph
      else {
        if (inList) {
          flushList();
        }
        currentParagraph.push(trimmed);
      }
    });

    flushList();
    flushParagraph();

    return elements;
  }, [content]);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <h3 className="text-xl font-semibold text-gray-900 mb-4">Moderator Summary & Next Actions</h3>
      <div className="prose prose-sm max-w-none">{formattedContent}</div>
    </div>
  );
}

