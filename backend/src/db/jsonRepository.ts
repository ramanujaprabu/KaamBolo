import fs from "fs";
import path from "path";
import {
  StoreShape,
  emptyStore,
  Report,
  MaterialMovement,
  InventoryItem,
  Issue,
} from "../domain/types";

// A file-backed store behind a Repository interface. Chosen over a native
// SQLite binding because this project must build reliably on slim Docker
// images with zero native-compile dependencies. Swap this file for a SQL
// implementation of the same Repository type without touching routes or
// the pipeline.
export class JsonRepository {
  private filePath: string;
  private data: StoreShape;

  constructor(filePath: string) {
    this.filePath = filePath;
    this.data = this.load();
  }

  private load(): StoreShape {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf-8");
        return { ...emptyStore(), ...JSON.parse(raw) };
      }
    } catch (err) {
      console.error("Failed to load store, starting fresh:", err);
    }
    return emptyStore();
  }

  private persist() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), "utf-8");
  }

  isEmpty(): boolean {
    return this.data.reports.length === 0;
  }

  // ---- Reports ----
  addReport(report: Report): void {
    this.data.reports.push(report);
    this.persist();
  }

  getReports(): Report[] {
    return [...this.data.reports].sort((a, b) => a.date.localeCompare(b.date));
  }

  // ---- Movements ----
  addMovement(movement: MaterialMovement): void {
    this.data.movements.push(movement);
    this.persist();
  }

  getMovements(): MaterialMovement[] {
    return [...this.data.movements];
  }

  // ---- Inventory ----
  getInventory(): InventoryItem[] {
    return [...this.data.inventory].sort((a, b) => a.material.localeCompare(b.material));
  }

  getInventoryItem(material: string): InventoryItem | undefined {
    return this.data.inventory.find((i) => i.material === material);
  }

  upsertInventory(material: string, unit: string, deltaStock: number): InventoryItem {
    let item = this.data.inventory.find((i) => i.material === material);
    if (!item) {
      item = { material, unit, stock: 0 };
      this.data.inventory.push(item);
    }
    item.stock += deltaStock;
    if (item.stock < 0) item.stock = 0;
    this.persist();
    return item;
  }

  // ---- Issues ----
  addIssue(issue: Issue): void {
    this.data.issues.push(issue);
    this.persist();
  }

  getIssues(): Issue[] {
    return [...this.data.issues].sort((a, b) => a.openedDate.localeCompare(b.openedDate));
  }

  getOpenIssues(): Issue[] {
    return this.data.issues.filter((i) => i.status === "open");
  }

  findOpenIssueByKeyword(keyword: string): Issue | undefined {
    const kw = keyword.toLowerCase();
    return this.data.issues.find(
      (i) => i.status === "open" && i.description.toLowerCase().includes(kw)
    );
  }

  closeIssue(id: string, closedDate: string): Issue | undefined {
    const issue = this.data.issues.find((i) => i.id === id);
    if (issue) {
      issue.status = "closed";
      issue.closedDate = closedDate;
      this.persist();
    }
    return issue;
  }

  carryForwardOpenIssues(newReportId: string): void {
    for (const issue of this.data.issues) {
      if (issue.status === "open") {
        issue.carriedForwardCount += 1;
      }
    }
    this.persist();
  }

  // For tests / reset
  reset(): void {
    this.data = emptyStore();
    this.persist();
  }
}
