import { v4 as uuid } from "uuid";
import { JsonRepository } from "./db/jsonRepository";
import { generateWhatsAppText } from "./pipeline/whatsapp";
import { MaterialLine } from "./domain/types";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

// Seeds 5 days of realistic history (days -5 through -1) so "Ask your site"
// and anomaly checks have something to work with immediately, without
// touching today -- today is left for the live demo flow.
export function seedIfEmpty(repo: JsonRepository): void {
  if (!repo.isEmpty()) return;

  const plan: { daysBack: number; workers: number; materials: MaterialLine[]; issue?: string; closeIssue?: boolean }[] = [
    {
      daysBack: 5,
      workers: 10,
      materials: [
        { material: "cement", action: "received", quantity: 100, unit: "bags" },
        { material: "cement", action: "used", quantity: 20, unit: "bags" },
        { material: "sand", action: "received", quantity: 5, unit: "tonnes" },
      ],
    },
    {
      daysBack: 4,
      workers: 11,
      materials: [
        { material: "cement", action: "used", quantity: 25, unit: "bags" },
        { material: "bricks", action: "received", quantity: 2000, unit: "pieces" },
        { material: "bricks", action: "used", quantity: 400, unit: "pieces" },
      ],
      issue: "Second-floor slab delayed - steel hasn't arrived",
    },
    {
      daysBack: 3,
      workers: 9,
      materials: [
        { material: "cement", action: "used", quantity: 18, unit: "bags" },
        { material: "sand", action: "used", quantity: 2, unit: "tonnes" },
      ],
    },
    {
      daysBack: 2,
      workers: 12,
      materials: [
        { material: "steel", action: "received", quantity: 500, unit: "kg" },
        { material: "cement", action: "used", quantity: 22, unit: "bags" },
      ],
      closeIssue: true,
    },
    {
      daysBack: 1,
      workers: 10,
      materials: [
        { material: "bricks", action: "used", quantity: 300, unit: "pieces" },
        { material: "cement", action: "used", quantity: 15, unit: "bags" },
      ],
    },
  ];

  for (const day of plan) {
    const date = daysAgo(day.daysBack);
    const reportId = uuid();

    for (const line of day.materials) {
      const delta = line.action === "received" ? line.quantity : -line.quantity;
      repo.upsertInventory(line.material, line.unit, delta);
      repo.addMovement({ id: uuid(), reportId, date, material: line.material, action: line.action, quantity: line.quantity, unit: line.unit });
    }

    repo.carryForwardOpenIssues(reportId);

    const issueIds: string[] = [];
    if (day.issue) {
      const id = uuid();
      repo.addIssue({ id, description: day.issue, status: "open", openedDate: date, closedDate: null, reportId, carriedForwardCount: 0 });
      issueIds.push(id);
    }
    if (day.closeIssue) {
      const openSteel = repo.findOpenIssueByKeyword("steel");
      if (openSteel) repo.closeIssue(openSteel.id, date);
    }

    const openIssues = repo.getOpenIssues();
    const whatsappText = generateWhatsAppText(date, day.workers, day.materials, openIssues);

    repo.addReport({
      id: reportId,
      date,
      createdAt: `${date}T09:00:00.000Z`,
      language: "en-IN",
      rawTranscript: `[seed data] ${day.workers} workers today.`,
      extractorUsed: "offline-rules",
      workersCount: day.workers,
      materials: day.materials,
      issueIds,
      whatsappText,
    });
  }
}
