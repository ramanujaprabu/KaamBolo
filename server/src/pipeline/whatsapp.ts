import { MaterialLine, Issue } from "../domain/types";

export function generateWhatsAppText(
  date: string,
  workersCount: number | null,
  materials: MaterialLine[],
  openIssues: Issue[]
): string {
  const lines: string[] = [];
  lines.push(`*KaamBolo Site Report - ${date}*`);
  if (workersCount !== null) {
    lines.push(`Workers present: ${workersCount}`);
  }
  if (materials.length > 0) {
    lines.push("", "Materials:");
    for (const m of materials) {
      const verb = m.action === "received" ? "Received" : "Used";
      lines.push(`- ${verb} ${m.quantity} ${m.unit} of ${capitalize(m.material)}`);
    }
  }
  if (openIssues.length > 0) {
    lines.push("", "Open issues:");
    for (const issue of openIssues) {
      const age = issue.carriedForwardCount > 0 ? ` (carried forward ${issue.carriedForwardCount}x)` : "";
      lines.push(`- ${capitalize(issue.description)}${age}`);
    }
  } else {
    lines.push("", "No open issues.");
  }
  lines.push("", "_Sent via KaamBolo_");
  return lines.join("\n");
}

function capitalize(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}
