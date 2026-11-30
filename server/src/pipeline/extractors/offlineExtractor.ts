import { ExtractionResult, MaterialAction, MaterialLine } from "../../domain/types";
import { findNumbers, NumberMatch } from "../numberWords";

// ---------------------------------------------------------------------------
// Offline, rule-based extractor. This is the default path (no LLM key
// needed) and the one the eval script in src/eval/ scores. It is a
// documented BEST EFFORT: it recognises a fixed vocabulary of English plus
// common romanized Hindi, Tamil and Telugu site-report words. Anything
// outside that vocabulary is left blank / added to `notes` rather than
// guessed -- extraction never invents a value.
// ---------------------------------------------------------------------------

export const MATERIAL_KEYWORDS: Record<string, string[]> = {
  cement: ["cement"],
  steel: ["steel", "rod", "rods", "saria", "sariya", "loha"],
  sand: ["sand", "retha", "reta", "manal", "ravva"],
  bricks: ["bricks", "brick", "eent", "eentein", "sed"],
};

const DEFAULT_UNIT_FOR_MATERIAL: Record<string, string> = {
  cement: "bags",
  steel: "kg",
  sand: "tonnes",
  bricks: "pieces",
};

const UNIT_KEYWORDS = new Set([
  "bags", "bag", "kg", "kgs", "tonnes", "tonne", "tons", "ton",
  "pieces", "piece", "rods",
]);

export const ACTION_KEYWORDS: Record<MaterialAction, string[]> = {
  // "aaya"/"aaye" deliberately excluded: those words are ambiguous with the
  // "nahi aaya" (hasn't arrived) issue trigger, so they're only handled
  // there, not as a standalone "received" signal.
  received: ["received", "receive", "mila", "vandhiruchu", "vachindi"],
  used: ["used", "use", "istemaal", "upyog", "payanpaduthinom", "upayogించాం", "laga", "lagaya"],
};

export const WORKER_KEYWORDS = [
  "workers", "worker", "mazdoor", "majdoor", "labour", "labourers",
  "labor", "laborers", "aadmi", "karmikulu", "thozhilali", "coolie", "coolies",
];

// Multi-word / substring issue triggers checked against the raw lowercased
// text (clause-level), since "hasn't arrived" etc. don't tokenize cleanly.
const ISSUE_TRIGGERS: { pattern: RegExp; label: string }[] = [
  { pattern: /nahi(n)? aaya/, label: "hasn't arrived" },
  { pattern: /hasn'?t arrived/, label: "hasn't arrived" },
  { pattern: /has not arrived/, label: "hasn't arrived" },
  { pattern: /not arrived/, label: "hasn't arrived" },
  { pattern: /delayed/, label: "delayed" },
  { pattern: /pending/, label: "pending" },
  { pattern: /ruk(a|i) hu[ai]/, label: "stalled" },
];

export function tokenize(text: string): string[] {
  return text.toLowerCase().split(/\s+/).filter(Boolean).map(stripPunct);
}

function stripPunct(w: string): string {
  return w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "");
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function findKeywordIndexes(words: string[], keywordLists: Record<string, string[]>): { index: number; key: string }[] {
  const hits: { index: number; key: string }[] = [];
  words.forEach((raw, index) => {
    const w = stripPunct(raw);
    for (const [key, list] of Object.entries(keywordLists)) {
      if (list.includes(w)) hits.push({ index, key });
    }
  });
  return hits;
}

export function extractOffline(text: string): ExtractionResult {
  const lower = text.toLowerCase();
  const notes: string[] = [];

  // Sentences are parsed clause-by-clause (split on comma/period) rather
  // than by searching the whole sentence for the "nearest" number to a
  // keyword. Word order between English ("received 50 bags") and Hindi/
  // Tamil/Telugu-order speech ("50 bags received, 30 used") differs enough
  // that a single global nearest-match would pair the wrong number with the
  // wrong action when two action+number pairs sit close together across a
  // clause boundary (e.g. "...received, 30 used..."). A material mentioned
  // with no number/action in its own clause (e.g. "steel nahi aaya" inside
  // an issue clause) correctly produces no material line.
  const clauses = lower.split(/[.,]/).map((c) => c.trim()).filter(Boolean);

  // ---- Issues (substring match against each clause) ----
  const issues: ExtractionResult["issues"] = [];
  for (const clause of clauses) {
    for (const trigger of ISSUE_TRIGGERS) {
      if (trigger.pattern.test(clause)) {
        const description = clause.replace(/nahi(n)? aaya/, "hasn't arrived");
        issues.push({ description: capitalize(description), status: "open" });
        break; // one issue per clause
      }
    }
  }

  let workersCount: number | null = null;
  const materials: MaterialLine[] = [];
  let lastMaterialKey: string | null = null;

  for (const clause of clauses) {
    const words = clause.split(/\s+/).filter(Boolean).map(stripPunct);
    const numbers = findNumbers(words);
    if (numbers.length === 0 && !hasAnyKeyword(words, MATERIAL_KEYWORDS)) continue;

    const workerHit = findKeywordIndexes(words, { worker: WORKER_KEYWORDS })[0];
    if (workerHit && workersCount === null) {
      const match = numbers.find((n) => Math.abs(n.startWordIndex - workerHit.index) <= 2 || Math.abs(n.endWordIndex - workerHit.index) <= 2);
      if (match) {
        workersCount = match.value;
        // Remove the consumed number but keep processing the rest of the
        // clause -- a worker count and a material line can share one
        // comma-free clause (e.g. "12 mazdoor aaj, 40 bags cement used").
        numbers.splice(numbers.indexOf(match), 1);
      }
    }

    const materialHit = findKeywordIndexes(words, MATERIAL_KEYWORDS)[0];
    const receivedHit = findKeywordIndexes(words, { received: ACTION_KEYWORDS.received })[0];
    const usedHit = findKeywordIndexes(words, { used: ACTION_KEYWORDS.used })[0];
    const action: MaterialAction | null = receivedHit ? "received" : usedHit ? "used" : null;

    if (materialHit) lastMaterialKey = materialHit.key;

    if (!action) continue; // issue-only clause, or a bare material mention

    if (numbers.length === 0) {
      notes.push(`Heard "${action}" but no quantity in "${clause}".`);
      continue;
    }

    const materialKey = materialHit?.key ?? lastMaterialKey;
    if (!materialKey) {
      notes.push(`Heard a quantity (${numbers[0].value}) with action "${action}" but could not determine which material it refers to.`);
      continue;
    }

    let unit = DEFAULT_UNIT_FOR_MATERIAL[materialKey] ?? "units";
    for (const w of words) {
      if (UNIT_KEYWORDS.has(w)) {
        unit = normalizeUnit(w);
        break;
      }
    }

    materials.push({ material: materialKey, action, quantity: numbers[0].value, unit });
  }

  if (materials.length === 0 && workersCount === null && issues.length === 0) {
    notes.push("Could not confidently extract any report fields from this text.");
  }

  return {
    date: todayISO(),
    workersCount,
    materials,
    issues,
    notes,
  };
}

function hasAnyKeyword(words: string[], keywordLists: Record<string, string[]>): boolean {
  const all = Object.values(keywordLists).flat();
  return words.some((w) => all.includes(w));
}

function normalizeUnit(u: string): string {
  if (u === "bag") return "bags";
  if (u === "kgs") return "kg";
  if (u === "tonne" || u === "tons" || u === "ton") return "tonnes";
  if (u === "piece") return "pieces";
  if (u === "rod") return "rods";
  return u;
}

function capitalize(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}
