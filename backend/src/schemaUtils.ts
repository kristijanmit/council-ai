/**
 * Utilities for handling response schema in agent prompts
 */

/**
 * Removes the response schema section from an agent's system prompt
 * This is used to clean up prompts that may have the schema embedded
 */
export function stripSchemaFromPrompt(prompt: string): string {
  let cleaned = prompt;

  // Remove "Answer strictly in JSON using the given schema" line (with variations)
  cleaned = cleaned.replace(
    /Answer strictly in JSON using the given schema\.?\s*\n?/gi,
    ""
  );

  // Remove the CRITICAL instruction block (multi-line)
  cleaned = cleaned.replace(
    /CRITICAL: You MUST respond with ONLY a valid JSON object[\s\S]*?Start your response directly with \{ and end with \}\.?\s*\n?/gi,
    ""
  );

  // Remove "Your response must match this exact schema:" and everything until the example
  // This handles multi-line schema definitions
  cleaned = cleaned.replace(
    /Your response must match this exact schema:[\s\S]*?Example of correct format:/gi,
    ""
  );

  // Remove remaining schema definition if it starts with {
  cleaned = cleaned.replace(
    /\{\s*"analysis"[\s\S]*?\}\s*\n?/gi,
    ""
  );

  // Remove example section (standalone)
  cleaned = cleaned.replace(
    /Example of correct format:[\s\S]*?\{[\s\S]*?\}\s*\n?/gi,
    ""
  );

  // Clean up extra whitespace and newlines
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n");
  cleaned = cleaned.replace(/[ \t]+$/gm, ""); // Remove trailing spaces
  cleaned = cleaned.trim();

  return cleaned;
}

