import { test } from "node:test";
import assert from "node:assert/strict";
import { validateExtraction } from "./validation";
import { ExtractionResult } from "../domain/types";

function baseExtraction(overrides: Partial<ExtractionResult> = {}): ExtractionResult {
  return {
    date: "2026-01-01",
    workersCount: 10,
    materials: [],
    issues: [],
    notes: [],
    ...overrides,
  };
}

test("flags using more material than is in stock", () => {
  const extraction = baseExtraction({
    materials: [{ material: "cement", action: "used", quantity: 50, unit: "bags" }],
  });
  const flags = validateExtraction(extraction, [{ material: "cement", unit: "bags", stock: 20 }], {});
  assert.ok(flags.some((f) => f.severity === "block" && /only 20/.test(f.message)));
});

test("does not flag stock when a received line in the same report covers it", () => {
  const extraction = baseExtraction({
    materials: [
      { material: "cement", action: "received", quantity: 50, unit: "bags" },
      { material: "cement", action: "used", quantity: 30, unit: "bags" },
    ],
  });
  const flags = validateExtraction(extraction, [{ material: "cement", unit: "bags", stock: 0 }], {});
  assert.ok(!flags.some((f) => f.severity === "block"));
});

test("flags implausibly high worker counts", () => {
  const extraction = baseExtraction({ workersCount: 5000 });
  const flags = validateExtraction(extraction, [], {});
  assert.ok(flags.some((f) => f.field === "workersCount" && /unusually high/.test(f.message)));
});

test("flags quantities far above recent average", () => {
  const extraction = baseExtraction({
    materials: [{ material: "sand", action: "used", quantity: 40, unit: "tonnes" }],
  });
  const flags = validateExtraction(extraction, [{ material: "sand", unit: "tonnes", stock: 100 }], { "sand:used": 5 });
  assert.ok(flags.some((f) => /far above the recent average/.test(f.message)));
});

test("flags missing unit", () => {
  const extraction = baseExtraction({
    materials: [{ material: "bricks", action: "received", quantity: 100, unit: "" }],
  });
  const flags = validateExtraction(extraction, [], {});
  assert.ok(flags.some((f) => /Missing unit/.test(f.message)));
});

test("produces no flags for an unremarkable, well-stocked report", () => {
  const extraction = baseExtraction({
    workersCount: 12,
    materials: [{ material: "cement", action: "used", quantity: 20, unit: "bags" }],
  });
  const flags = validateExtraction(extraction, [{ material: "cement", unit: "bags", stock: 100 }], { "cement:used": 20 });
  assert.equal(flags.length, 0);
});
