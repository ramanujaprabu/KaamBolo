import { ExtractionResult, ValidationFlag } from "../domain/types";
import { InventoryItem } from "../domain/types";
import { isConfusable } from "./numberWords";

// Deterministic validation, independent of any LLM/extractor. Runs on every
// extraction (offline or LLM) before confirmation. Flags trigger a targeted
// clarification on the Confirm screen; "block" severity should still be
// shown to the user and confirmable (we never silently drop data), but is
// surfaced more insistently.

const MAX_PLAUSIBLE_WORKERS = 200;
const RECENT_HISTORY_MULTIPLIER = 4; // flag quantities > 4x the recent average

export function validateExtraction(
  extraction: ExtractionResult,
  inventory: InventoryItem[],
  recentAverages: Record<string, number>
): ValidationFlag[] {
  const flags: ValidationFlag[] = [];

  if (extraction.workersCount !== null) {
    if (extraction.workersCount <= 0) {
      flags.push({ field: "workersCount", message: "Worker count is zero or missing a value.", severity: "warning" });
    } else if (extraction.workersCount > MAX_PLAUSIBLE_WORKERS) {
      flags.push({ field: "workersCount", message: `${extraction.workersCount} workers is unusually high -- please confirm.`, severity: "warning" });
    }
    if (isConfusable(extraction.workersCount)) {
      flags.push({ field: "workersCount", message: `"${extraction.workersCount}" can sound like a similar number when spoken -- please confirm it's correct.`, severity: "warning" });
    }
  }

  // A draft's own earlier "received" lines are applied before a later "used"
  // line is checked against stock -- a single report saying "received 50,
  // used 30" is valid even if today's starting stock is 0.
  const effectiveStock: Record<string, number> = {};
  for (const item of inventory) effectiveStock[item.material] = item.stock;

  extraction.materials.forEach((line, idx) => {
    const field = `materials[${idx}]`;
    if (!line.unit) {
      flags.push({ field, message: `Missing unit for ${line.material}.`, severity: "warning" });
    }
    if (line.quantity <= 0) {
      flags.push({ field, message: `Quantity for ${line.material} is zero -- please confirm.`, severity: "warning" });
    }
    if (isConfusable(line.quantity)) {
      flags.push({ field, message: `"${line.quantity}" can sound like a similar number when spoken -- please confirm it's correct.`, severity: "warning" });
    }

    const stockBefore = effectiveStock[line.material] ?? 0;
    if (line.action === "used") {
      if (line.quantity > stockBefore) {
        flags.push({
          field,
          message: `Used ${line.quantity} ${line.unit} of ${line.material}, but only ${stockBefore} ${line.unit} in stock.`,
          severity: "block",
        });
      }
      effectiveStock[line.material] = stockBefore - line.quantity;
    } else {
      effectiveStock[line.material] = stockBefore + line.quantity;
    }

    const avg = recentAverages[`${line.material}:${line.action}`];
    if (avg && avg > 0 && line.quantity > avg * RECENT_HISTORY_MULTIPLIER) {
      flags.push({
        field,
        message: `${line.quantity} ${line.unit} of ${line.material} is far above the recent average (${avg.toFixed(0)}) -- please confirm.`,
        severity: "warning",
      });
    }
  });

  return flags;
}
