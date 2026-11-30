import { ExtractionResult } from "../../domain/types";
import { LLMClient } from "../../llm/LLMClient";
import { ExtractionResultSchema } from "../schema";
import { extractOffline } from "./offlineExtractor";

const SYSTEM_PROMPT = `You extract structured data from a construction site supervisor's spoken daily
report. The report may be in English, Hindi, Tamil, Telugu, or a mix.

Rules:
- Extraction only. NEVER invent a value that is not stated or clearly implied.
- If a field is not mentioned, leave it empty/null -- do not guess.
- "materials[].action" is "received" or "used".
- "date" defaults to today's date (YYYY-MM-DD) if not mentioned.
- Respond with ONLY a single JSON object, no prose, matching exactly:
{
  "date": "YYYY-MM-DD",
  "workersCount": number | null,
  "materials": [{"material": string, "action": "received"|"used", "quantity": number, "unit": string}],
  "issues": [{"description": string, "status": "open"}],
  "notes": [string]
}`;

export async function extractWithLLM(text: string, client: LLMClient): Promise<ExtractionResult> {
  const prompt = `${SYSTEM_PROMPT}\n\nTranscript:\n"""${text}"""\n\nJSON:`;
  let raw: string;
  try {
    raw = await client.complete(prompt);
  } catch (err) {
    console.error("LLM call failed, falling back to offline extractor:", err);
    return extractOffline(text);
  }

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error("LLM response had no JSON, falling back to offline extractor:", raw);
    return extractOffline(text);
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    const validated = ExtractionResultSchema.parse(parsed);
    return validated;
  } catch (err) {
    console.error("LLM output failed schema validation, falling back to offline extractor:", err);
    return extractOffline(text);
  }
}
