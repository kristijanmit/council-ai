/**
 * Response schema configuration for agent outputs
 * This defines the JSON structure that agents must return
 */

export interface ResponseSchemaConfig {
  instructions: string;
  schema: string;
  example: string;
}

export const DEFAULT_RESPONSE_SCHEMA: ResponseSchemaConfig = {
  instructions: `CRITICAL: You MUST respond with ONLY a valid JSON object. Do not include any explanatory text, comments, or markdown code fences before or after the JSON. Start your response directly with { and end with }.`,
  schema: `{
  "analysis": "string (3-6 sentences overall analysis)",
  "pros": ["string", "..."],
  "cons": ["string", "..."],
  "risks": ["string", "..."],
  "opportunities": ["string", "..."],
  "vote": "go" | "caution" | "no" | "unsure",
  "confidence": number (0-100)
}`,
  example: `{"analysis": "This is a solid idea with good potential.", "pros": ["Benefit 1"], "cons": ["Challenge 1"], "risks": [], "opportunities": [], "vote": "go", "confidence": 75}`,
};

/**
 * Formats the response schema into a prompt string
 */
export function formatResponseSchema(config: ResponseSchemaConfig): string {
  return `${config.instructions}

Your response must match this exact schema:
${config.schema}

Example of correct format:
${config.example}`;
}

