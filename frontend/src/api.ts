import { ExtractionResult, ExtractorName, Issue, InventoryItem, Report, ValidationFlag } from "./types";

// Empty by default, meaning "same origin as the frontend" -- the case for
// Docker and for an all-in-one Vercel deployment (api/[...path].ts on the
// same domain). Set VITE_API_BASE_URL at build time (e.g. a Render URL like
// https://kaambolo-api.onrender.com) when the frontend and backend are
// deployed separately -- see README "Split deployment".
const API_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "";

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Request failed" }));
    throw new Error(err.message || err.error || "Request failed");
  }
  return res.json();
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

export interface ExtractResponse {
  extraction: ExtractionResult;
  extractorUsed: ExtractorName;
  flags: ValidationFlag[];
  rawTranscript: string;
  language: string;
}

export function extractReport(text: string, language: string) {
  return postJson<ExtractResponse>("/api/extract", { text, language });
}

export interface CorrectResponse {
  updated: ExtractionResult;
  changedFields: string[];
  flags: ValidationFlag[];
}

export function correctReport(draft: ExtractionResult, correctionText: string) {
  return postJson<CorrectResponse>("/api/correct", { draft, correctionText });
}

export interface PersistResponse {
  report: Report;
  whatsappText: string;
}

export function persistReport(extraction: ExtractionResult, rawTranscript: string, language: string, extractorUsed: ExtractorName) {
  return postJson<PersistResponse>("/api/reports", { extraction, rawTranscript, language, extractorUsed });
}

export function getReports() {
  return getJson<{ reports: Report[] }>("/api/reports");
}

export function getInventory() {
  return getJson<{ inventory: InventoryItem[] }>("/api/inventory");
}

export function getIssues() {
  return getJson<{ issues: Issue[] }>("/api/issues");
}

export function closeIssue(keyword: string) {
  return postJson<{ closed: boolean }>("/api/issues/close", { keyword });
}

export interface AskResponse {
  answer: string;
  rows: unknown[];
  queryExecuted: string;
}

export function askSite(question: string) {
  return postJson<AskResponse>("/api/ask", { question });
}

export function getHealth() {
  return getJson<{ ok: boolean; llmAvailable: boolean }>("/api/health");
}
