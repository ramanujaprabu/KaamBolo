import { z } from "zod";

// Shared schema used to validate BOTH extractor outputs before they ever
// reach validation/persistence -- the LLM extractor's raw response is parsed
// against this, and any structurally invalid output is rejected outright
// (never silently coerced), falling back to a "please repeat" style error.

export const MaterialLineSchema = z.object({
  material: z.string().min(1),
  action: z.enum(["received", "used"]),
  quantity: z.number().finite().nonnegative(),
  unit: z.string().min(1),
  flagged: z.string().optional(),
});

export const IssueLineSchema = z.object({
  description: z.string().min(1),
  status: z.enum(["open", "closed"]),
});

export const ExtractionResultSchema = z.object({
  date: z.string(),
  workersCount: z.number().int().nonnegative().nullable(),
  materials: z.array(MaterialLineSchema),
  issues: z.array(IssueLineSchema),
  notes: z.array(z.string()),
});

export type ExtractionResultParsed = z.infer<typeof ExtractionResultSchema>;
