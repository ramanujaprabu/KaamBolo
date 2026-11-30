export type MaterialAction = "received" | "used";

export interface MaterialLine {
  material: string;
  action: MaterialAction;
  quantity: number;
  unit: string;
  flagged?: string;
}

export interface IssueLine {
  description: string;
  status: "open" | "closed";
}

export interface ExtractionResult {
  date: string;
  workersCount: number | null;
  materials: MaterialLine[];
  issues: IssueLine[];
  notes: string[];
}

export type ExtractorName = "offline-rules" | "llm";

export interface ValidationFlag {
  field: string;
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

export interface DebugEntry {
  stage: "transcript" | "extraction" | "validation" | "correction" | "final" | "query";
  label: string;
  data: unknown;
  timestamp: string;
}
