import { Issue, Report } from "./types";

// A dense, one-line preview of a report's content -- e.g. "50 bags cement
// in, 30 used, steel not arrived." -- shown above the "Copy WhatsApp text"
// button so a report's content is scannable without reading the full
// itemized list or the WhatsApp text itself.
const MATERIALS = ["cement", "steel", "sand", "bricks"];

function shortenIssue(description: string): string {
  const lower = description.toLowerCase();
  const material = MATERIALS.find((m) => lower.includes(m));
  if (material && /arriv/.test(lower)) return `${material} not arrived`;
  if (material && /delay/.test(lower)) return `${material} delayed`;
  if (material && /pending/.test(lower)) return `${material} pending`;
  return description.length > 40 ? `${description.slice(0, 40)}…` : description;
}

export function buildBriefSummary(report: Report, issuesById: Map<string, Issue>): string {
  const parts: string[] = [];
  let lastMaterial: string | null = null;

  for (const m of report.materials) {
    const verb = m.action === "received" ? "in" : "used";
    if (m.material === lastMaterial) {
      parts.push(`${m.quantity} ${verb}`);
    } else {
      parts.push(`${m.quantity} ${m.unit} ${m.material} ${verb}`);
      lastMaterial = m.material;
    }
  }

  for (const id of report.issueIds) {
    const issue = issuesById.get(id);
    if (issue) parts.push(shortenIssue(issue.description));
  }

  if (parts.length === 0) return "No materials or issues recorded.";
  return `${parts.join(", ")}.`;
}
