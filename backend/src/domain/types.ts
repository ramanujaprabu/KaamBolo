// Core domain model for KaamBolo. Storage-agnostic: the JSON file repository
// in db/jsonRepository.ts is one implementation of StoreShape below; a SQL
// store could implement the same Repository interface without touching
// routes or the pipeline.

export type MaterialAction = "received" | "used";

export interface MaterialLine {
  material: string; // normalised, lowercase e.g. "cement"
  action: MaterialAction;
  quantity: number;
  unit: string; // e.g. "bags", "kg", "tonnes"
  flagged?: string; // validation note, e.g. "exceeds available stock"
}

export interface IssueLine {
  description: string;
  status: "open" | "closed";
}

export interface ExtractionResult {
  date: string; // YYYY-MM-DD, defaults to today
  workersCount: number | null;
  materials: MaterialLine[];
  issues: IssueLine[];
  notes: string[]; // anything the extractor could not place confidently
}

export type ExtractorName = "offline-rules" | "llm";

export interface ValidationFlag {
  field: string; // e.g. "materials[0].quantity"
  message: string;
  severity: "warning" | "block";
}

export interface Report {
  id: string;
  date: string;
  createdAt: string;
  language: string;
  rawTranscript: string;
  extractorUsed: ExtractorName;
  workersCount: number | null;
  materials: MaterialLine[];
  issueIds: string[];
  whatsappText: string;
}

export interface MaterialMovement {
  id: string;
  reportId: string;
  date: string;
  material: string;
  action: MaterialAction;
  quantity: number;
  unit: string;
}

export interface InventoryItem {
  material: string;
  unit: string;
  stock: number;
}

export interface Issue {
  id: string;
  description: string;
  status: "open" | "closed";
  openedDate: string;
  closedDate: string | null;
  reportId: string;
  carriedForwardCount: number;
}

export interface StoreShape {
  reports: Report[];
  movements: MaterialMovement[];
  inventory: InventoryItem[];
  issues: Issue[];
}

export function emptyStore(): StoreShape {
  return { reports: [], movements: [], inventory: [], issues: [] };
}
