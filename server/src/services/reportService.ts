import { v4 as uuid } from "uuid";
import { JsonRepository } from "../db/jsonRepository";
import { extractOffline } from "../pipeline/extractors/offlineExtractor";
import { extractWithLLM } from "../pipeline/extractors/llmExtractor";
import { validateExtraction } from "../pipeline/validation";
import { generateWhatsAppText } from "../pipeline/whatsapp";
import { createLLMClient, LLMClient } from "../llm/LLMClient";
import { ExtractionResult, ExtractorName, Report, ValidationFlag } from "../domain/types";

export class ReportService {
  private repo: JsonRepository;
  private llmClient: LLMClient | null;

  constructor(repo: JsonRepository) {
    this.repo = repo;
    this.llmClient = createLLMClient();
  }

  llmAvailable(): boolean {
    return this.llmClient !== null;
  }

  async extract(text: string): Promise<{
    extraction: ExtractionResult;
    extractorUsed: ExtractorName;
    flags: ValidationFlag[];
  }> {
    let extraction: ExtractionResult;
    let extractorUsed: ExtractorName;
    if (this.llmClient) {
      extraction = await extractWithLLM(text, this.llmClient);
      extractorUsed = "llm";
    } else {
      extraction = extractOffline(text);
      extractorUsed = "offline-rules";
    }

    const inventory = this.repo.getInventory();
    const recentAverages = this.getRecentAverages();
    const flags = validateExtraction(extraction, inventory, recentAverages);

    return { extraction, extractorUsed, flags };
  }

  revalidate(extraction: ExtractionResult): ValidationFlag[] {
    const inventory = this.repo.getInventory();
    const recentAverages = this.getRecentAverages();
    return validateExtraction(extraction, inventory, recentAverages);
  }

  private getRecentAverages(): Record<string, number> {
    const movements = this.repo.getMovements();
    const groups: Record<string, number[]> = {};
    for (const m of movements) {
      const key = `${m.material}:${m.action}`;
      groups[key] = groups[key] || [];
      groups[key].push(m.quantity);
    }
    const averages: Record<string, number> = {};
    for (const [key, values] of Object.entries(groups)) {
      const recent = values.slice(-5);
      averages[key] = recent.reduce((s, v) => s + v, 0) / recent.length;
    }
    return averages;
  }

  confirmAndPersist(
    extraction: ExtractionResult,
    rawTranscript: string,
    language: string,
    extractorUsed: ExtractorName
  ): { report: Report; whatsappText: string } {
    const reportId = uuid();
    const createdAt = new Date().toISOString();

    // Side effects: inventory + movements
    for (const line of extraction.materials) {
      const delta = line.action === "received" ? line.quantity : -line.quantity;
      this.repo.upsertInventory(line.material, line.unit, delta);
      this.repo.addMovement({
        id: uuid(),
        reportId,
        date: extraction.date,
        material: line.material,
        action: line.action,
        quantity: line.quantity,
        unit: line.unit,
      });
    }

    // New issues open; existing open issues are carried forward automatically
    // (they simply remain in the open list until closed by voice/tap).
    this.repo.carryForwardOpenIssues(reportId);
    const newIssueIds: string[] = [];
    for (const issueLine of extraction.issues) {
      const existing = this.repo.findOpenIssueByKeyword(keyOf(issueLine.description));
      if (existing) {
        newIssueIds.push(existing.id);
        continue;
      }
      const id = uuid();
      this.repo.addIssue({
        id,
        description: issueLine.description,
        status: "open",
        openedDate: extraction.date,
        closedDate: null,
        reportId,
        carriedForwardCount: 0,
      });
      newIssueIds.push(id);
    }

    const openIssues = this.repo.getOpenIssues();
    const whatsappText = generateWhatsAppText(extraction.date, extraction.workersCount, extraction.materials, openIssues);

    const report: Report = {
      id: reportId,
      date: extraction.date,
      createdAt,
      language,
      rawTranscript,
      extractorUsed,
      workersCount: extraction.workersCount,
      materials: extraction.materials,
      issueIds: newIssueIds,
      whatsappText,
    };
    this.repo.addReport(report);

    return { report, whatsappText };
  }

  closeIssueByKeyword(keyword: string): boolean {
    const issue = this.repo.findOpenIssueByKeyword(keyword);
    if (!issue) return false;
    this.repo.closeIssue(issue.id, new Date().toISOString().slice(0, 10));
    return true;
  }
}

function keyOf(description: string): string {
  // crude keyword for de-duplicating issues across reports, e.g. pulls
  // "steel" out of "Second-floor slab delayed - steel hasn't arrived".
  const words = description.toLowerCase().split(/\s+/);
  const materials = ["cement", "steel", "sand", "bricks"];
  return words.find((w) => materials.includes(w)) ?? description.toLowerCase();
}
