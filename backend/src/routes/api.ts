import { Router } from "express";
import { JsonRepository } from "../db/jsonRepository";
import { ReportService } from "../services/reportService";
import { applyCorrection } from "../pipeline/correction";
import { askSite } from "../query/askSite";
import { ExtractionResult } from "../domain/types";

export function buildApiRouter(repo: JsonRepository, reportService: ReportService): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({ ok: true, llmAvailable: reportService.llmAvailable() });
  });

  router.post("/extract", async (req, res) => {
    const { text, language } = req.body as { text?: string; language?: string };
    if (!text || !text.trim()) {
      return res.status(400).json({ error: "empty_transcript", message: "No speech detected. Please try again." });
    }
    try {
      const result = await reportService.extract(text.trim());
      res.json({ ...result, rawTranscript: text.trim(), language: language ?? "en-IN" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "extraction_failed", message: "Something went wrong understanding that. Please try again." });
    }
  });

  router.post("/correct", (req, res) => {
    const { draft, correctionText } = req.body as { draft?: ExtractionResult; correctionText?: string };
    if (!draft || !correctionText) {
      return res.status(400).json({ error: "missing_fields" });
    }
    const { updated, changedFields } = applyCorrection(draft, correctionText);
    const flags = reportService.revalidate(updated);
    res.json({ updated, changedFields, flags });
  });

  router.post("/reports", (req, res) => {
    const { extraction, rawTranscript, language, extractorUsed } = req.body as {
      extraction?: ExtractionResult;
      rawTranscript?: string;
      language?: string;
      extractorUsed?: "offline-rules" | "llm";
    };
    if (!extraction) return res.status(400).json({ error: "missing_extraction" });
    try {
      const result = reportService.confirmAndPersist(
        extraction,
        rawTranscript ?? "",
        language ?? "en-IN",
        extractorUsed ?? "offline-rules"
      );
      res.json(result);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "persist_failed", message: "Could not save the report. Please try again." });
    }
  });

  router.get("/reports", (_req, res) => {
    res.json({ reports: repo.getReports() });
  });

  router.get("/inventory", (_req, res) => {
    res.json({ inventory: repo.getInventory() });
  });

  router.get("/issues", (_req, res) => {
    res.json({ issues: repo.getIssues() });
  });

  router.post("/issues/close", (req, res) => {
    const { keyword } = req.body as { keyword?: string };
    if (!keyword) return res.status(400).json({ error: "missing_keyword" });
    const closed = reportService.closeIssueByKeyword(keyword);
    res.json({ closed });
  });

  router.post("/ask", (req, res) => {
    const { question } = req.body as { question?: string };
    if (!question || !question.trim()) {
      return res.status(400).json({ error: "empty_question" });
    }
    const result = askSite(question.trim(), repo);
    res.json(result);
  });

  return router;
}
