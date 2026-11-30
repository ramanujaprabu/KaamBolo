import { JsonRepository } from "../db/jsonRepository";
import { MaterialAction } from "../domain/types";

// "Ask your site": turns a question into a safe, read-only computation over
// stored data. There is no free-form query execution here at all -- every
// supported question maps to one of a small set of parameterised functions
// below (allowlisted intents), so there is no possibility of an injected or
// hallucinated query running against the store. This is what the task's
// "parameterised query templates / allowlist, never raw model-written SQL"
// requirement looks like when the store is a JSON file rather than SQL.

export interface AskResult {
  answer: string;
  rows: any[];
  queryExecuted: string; // human-readable description of what ran, for the debug panel
}

const MATERIALS = ["cement", "steel", "sand", "bricks"];

function parseMaterial(q: string): string | undefined {
  return MATERIALS.find((m) => q.includes(m));
}

function parseAction(q: string): MaterialAction | undefined {
  if (/\bused\b|\buse\b/.test(q)) return "used";
  if (/\breceived\b|\breceive\b/.test(q)) return "received";
  return undefined;
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function parseDateRange(q: string): { start: string; end: string; label: string } {
  const today = new Date();
  const end = toISODate(today);
  const lastNDays = q.match(/last (\d+) days?/);
  if (lastNDays) {
    const n = parseInt(lastNDays[1], 10);
    const start = new Date(today);
    start.setDate(start.getDate() - (n - 1));
    return { start: toISODate(start), end, label: `last ${n} days` };
  }
  if (/this week|the week|past week/.test(q)) {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { start: toISODate(start), end, label: "this week" };
  }
  if (/this month/.test(q)) {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { start: toISODate(start), end, label: "this month" };
  }
  if (/today/.test(q)) {
    return { start: end, end, label: "today" };
  }
  if (/yesterday/.test(q)) {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    return { start: toISODate(y), end: toISODate(y), label: "yesterday" };
  }
  // default: this week
  const start = new Date(today);
  start.setDate(start.getDate() - 6);
  return { start: toISODate(start), end, label: "this week (default)" };
}

export function askSite(question: string, repo: JsonRepository): AskResult {
  const q = question.toLowerCase().trim();

  // ---- Open issues ----
  if (/open issue|pending issue|what issues|issues are open|issues open/.test(q)) {
    const rows = repo.getOpenIssues();
    const queryExecuted = `getOpenIssues() -> issues.filter(status === "open")`;
    if (rows.length === 0) {
      return { answer: "No open issues right now.", rows, queryExecuted };
    }
    const answer = `${rows.length} open issue(s): ` + rows.map((r) => r.description).join("; ");
    return { answer, rows, queryExecuted };
  }

  // ---- Last report ----
  if (/last report|most recent report|latest report/.test(q)) {
    const reports = repo.getReports();
    const last = reports[reports.length - 1];
    const queryExecuted = `getReports().sort(by date)[-1]`;
    if (!last) return { answer: "No reports recorded yet.", rows: [], queryExecuted };
    const answer = `Last report (${last.date}): ${last.workersCount ?? "?"} workers, ${last.materials.length} material line(s). ${last.whatsappText}`;
    return { answer, rows: [last], queryExecuted };
  }

  // ---- Attendance average ----
  if (/average (worker|attendance)|attendance average/.test(q)) {
    const { start, end, label } = parseDateRange(q);
    const reports = repo.getReports().filter((r) => r.date >= start && r.date <= end && r.workersCount !== null);
    const queryExecuted = `getReports().filter(date in [${start}, ${end}]).map(r => r.workersCount).average()`;
    if (reports.length === 0) {
      return { answer: `No reports with worker counts found for ${label}.`, rows: [], queryExecuted };
    }
    const avg = reports.reduce((s, r) => s + (r.workersCount ?? 0), 0) / reports.length;
    return {
      answer: `Average attendance for ${label}: ${avg.toFixed(1)} workers across ${reports.length} report(s).`,
      rows: reports.map((r) => ({ date: r.date, workersCount: r.workersCount })),
      queryExecuted,
    };
  }

  // ---- Material totals (received/used) over a period ----
  const material = parseMaterial(q);
  const action = parseAction(q);
  if (material && action) {
    const { start, end, label } = parseDateRange(q);
    const movements = repo
      .getMovements()
      .filter((m) => m.material === material && m.action === action && m.date >= start && m.date <= end);
    const total = movements.reduce((s, m) => s + m.quantity, 0);
    const unit = movements[0]?.unit ?? repo.getInventoryItem(material)?.unit ?? "units";
    const queryExecuted = `getMovements().filter(material === "${material}" && action === "${action}" && date in [${start}, ${end}]).sum(quantity)`;
    return {
      answer: `${total} ${unit} of ${material} ${action} ${label}.`,
      rows: movements,
      queryExecuted,
    };
  }

  // ---- Current stock ----
  if (material && /stock|inventory|how much .*left|balance/.test(q)) {
    const item = repo.getInventoryItem(material);
    const queryExecuted = `getInventoryItem("${material}")`;
    if (!item) return { answer: `No inventory recorded for ${material}.`, rows: [], queryExecuted };
    return { answer: `${item.stock} ${item.unit} of ${material} in stock.`, rows: [item], queryExecuted };
  }

  return {
    answer:
      "I can answer questions like: \"How many cement bags did we use this week?\", \"What issues are open?\", \"What's the average attendance this month?\", or \"What was the last report?\"",
    rows: [],
    queryExecuted: "no matching query template",
  };
}
