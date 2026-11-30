import { extractOffline } from "../pipeline/extractors/offlineExtractor";
import { MaterialLine } from "../domain/types";

// Evaluation harness for the offline extractor's accuracy across English,
// Hindi, Tamil, Telugu (romanized) and mixed/noisy utterances. This is a
// best-effort scorer, not a certification -- see README "known limits".
// Run with: npm run eval

interface Case {
  name: string;
  text: string;
  expectWorkers?: number | null;
  expectMaterials?: Partial<MaterialLine>[];
  expectIssue?: boolean;
}

const CASES: Case[] = [
  {
    name: "English: full report",
    text: "Today 15 workers came. Received 100 cement bags, used 40.",
    expectWorkers: 15,
    expectMaterials: [
      { material: "cement", action: "received", quantity: 100 },
      { material: "cement", action: "used", quantity: 40 },
    ],
  },
  {
    name: "English: used only, no workers",
    text: "We used 25 bags of cement today.",
    expectMaterials: [{ material: "cement", action: "used", quantity: 25 }],
  },
  {
    name: "English: delayed issue",
    text: "Second-floor slab is delayed because steel hasn't arrived.",
    expectIssue: true,
  },
  {
    name: "Hindi-mixed (digits): demo sentence 2",
    text: "Aaj 12 workers aaye, 50 cement bags received, 30 used, steel nahi aaya.",
    expectWorkers: 12,
    expectMaterials: [
      { material: "cement", action: "received", quantity: 50 },
      { material: "cement", action: "used", quantity: 30 },
    ],
    expectIssue: true,
  },
  {
    name: "Hindi number words",
    text: "Pachaas cement bags received, tees used.",
    expectMaterials: [
      { material: "cement", action: "received", quantity: 50 },
      { material: "cement", action: "used", quantity: 30 },
    ],
  },
  {
    name: "Hindi: worker count + pending material in one sentence",
    text: "12 mazdoor aaj, 40 bags cement used.",
    expectWorkers: 12,
    expectMaterials: [{ material: "cement", action: "used", quantity: 40 }],
  },
  {
    name: "Tamil transliterated: worker count + material",
    text: "Irupathu workers vandhiruchu, muppathu cement bags used.",
    expectWorkers: 20,
    expectMaterials: [{ material: "cement", action: "used", quantity: 30 }],
  },
  {
    name: "Tamil: sand received",
    text: "Pathu sand tonnes received.",
    expectMaterials: [{ material: "sand", action: "received", quantity: 10 }],
  },
  {
    name: "Telugu transliterated: worker count + material",
    text: "Padi workers vachindi, iravai cement bags received.",
    expectWorkers: 10,
    expectMaterials: [{ material: "cement", action: "received", quantity: 20 }],
  },
  {
    name: "Telugu: bricks used",
    text: "Muppai bricks used today.",
    expectMaterials: [{ material: "bricks", action: "used", quantity: 30 }],
  },
  {
    name: "Mixed English/Hindi: steel pending, bricks received",
    text: "Received 500 bricks, steel pending, 10 workers today.",
    expectWorkers: 10,
    expectMaterials: [{ material: "bricks", action: "received", quantity: 500 }],
    expectIssue: true,
  },
  {
    name: "Confusable numbers: fifteen vs fifty",
    text: "Used 15 cement bags today.",
    expectMaterials: [{ material: "cement", action: "used", quantity: 15 }],
  },
  {
    name: "Noisy/filler words around a clean number",
    text: "So uh today we had like 20 workers on site I think.",
    expectWorkers: 20,
  },
  {
    name: "Ambiguous: quantity with no material or action",
    text: "Fifty something happened on site.",
    expectWorkers: null,
    expectMaterials: [],
  },
  {
    name: "Compound number: two hundred bricks",
    text: "Received two hundred bricks.",
    expectMaterials: [{ material: "bricks", action: "received", quantity: 200 }],
  },
];

function materialsMatch(actual: MaterialLine[], expected: Partial<MaterialLine>[] | undefined): boolean {
  if (!expected) return true;
  if (actual.length !== expected.length) return false;
  return expected.every((exp) =>
    actual.some((act) => act.material === exp.material && act.action === exp.action && act.quantity === exp.quantity)
  );
}

function runEval() {
  let passed = 0;
  const results: { name: string; ok: boolean; detail: string }[] = [];

  for (const c of CASES) {
    const result = extractOffline(c.text);
    const checks: string[] = [];
    let ok = true;

    if (c.expectWorkers !== undefined) {
      const match = result.workersCount === c.expectWorkers;
      if (!match) ok = false;
      checks.push(`workers: expected ${c.expectWorkers}, got ${result.workersCount} ${match ? "✓" : "✗"}`);
    }
    if (c.expectMaterials !== undefined) {
      const match = materialsMatch(result.materials, c.expectMaterials);
      if (!match) ok = false;
      checks.push(`materials ${match ? "✓" : "✗"}: expected ${JSON.stringify(c.expectMaterials)}, got ${JSON.stringify(result.materials)}`);
    }
    if (c.expectIssue) {
      const match = result.issues.length > 0;
      if (!match) ok = false;
      checks.push(`issue present: ${match ? "✓" : "✗"}`);
    }

    if (ok) passed++;
    results.push({ name: c.name, ok, detail: checks.join(" | ") });
  }

  console.log(`\nKaamBolo offline extractor eval -- ${passed}/${CASES.length} passed (${((passed / CASES.length) * 100).toFixed(0)}%)\n`);
  for (const r of results) {
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}`);
    if (!r.ok) console.log(`      ${r.detail}`);
  }

  if (passed < CASES.length) {
    process.exitCode = 1;
  }
}

runEval();
