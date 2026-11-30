import { ExtractionResult } from "../domain/types";
import { findNumbers } from "./numberWords";
import {
  tokenize,
  MATERIAL_KEYWORDS,
  ACTION_KEYWORDS,
  WORKER_KEYWORDS,
} from "./extractors/offlineExtractor";

// Handles corrections spoken/typed on the Confirm screen, e.g. "no, used 50"
// or "no, 12 workers not 20". Rather than re-running full extraction (which
// needs a material word to anchor a quantity), this does a light-weight scan
// of just the correction utterance and patches the single matching field on
// the existing draft. Only changed items need to be re-read aloud by the
// caller.

export interface CorrectionOutcome {
  updated: ExtractionResult;
  changedFields: string[];
}

export function applyCorrection(draft: ExtractionResult, correctionText: string): CorrectionOutcome {
  const words = tokenize(correctionText.replace(/^\s*(no|nahi|nahin|nope)[,]?\s*/i, ""));
  const numbers = findNumbers(words);
  const changedFields: string[] = [];
  const updated: ExtractionResult = {
    ...draft,
    materials: draft.materials.map((m) => ({ ...m })),
    issues: draft.issues.map((i) => ({ ...i })),
  };

  if (numbers.length === 0) {
    return { updated, changedFields };
  }
  const quantity = numbers[0].value;

  const mentionsWorker = words.some((w) => WORKER_KEYWORDS.includes(w));
  const mentionedAction = (Object.keys(ACTION_KEYWORDS) as Array<keyof typeof ACTION_KEYWORDS>).find((action) =>
    ACTION_KEYWORDS[action].some((kw) => words.includes(kw))
  );
  const mentionedMaterial = Object.entries(MATERIAL_KEYWORDS).find(([, kws]) =>
    kws.some((kw) => words.includes(kw))
  )?.[0];

  if (mentionsWorker) {
    updated.workersCount = quantity;
    changedFields.push("workersCount");
    return { updated, changedFields };
  }

  if (mentionedAction) {
    let targetIndex = -1;
    if (mentionedMaterial) {
      targetIndex = updated.materials.findIndex(
        (m) => m.action === mentionedAction && m.material === mentionedMaterial
      );
    }
    if (targetIndex === -1) {
      // fall back to the (hopefully only) line with this action
      const candidates = updated.materials
        .map((m, idx) => ({ m, idx }))
        .filter((x) => x.m.action === mentionedAction);
      if (candidates.length > 0) targetIndex = candidates[candidates.length - 1].idx;
    }
    if (targetIndex !== -1) {
      updated.materials[targetIndex].quantity = quantity;
      delete updated.materials[targetIndex].flagged;
      changedFields.push(`materials[${targetIndex}]`);
    }
    return { updated, changedFields };
  }

  // No action/material keyword at all, but a lone number correction and the
  // draft has exactly one material line -- assume it's correcting that line.
  if (updated.materials.length === 1) {
    updated.materials[0].quantity = quantity;
    delete updated.materials[0].flagged;
    changedFields.push("materials[0]");
  } else if (updated.workersCount !== null) {
    updated.workersCount = quantity;
    changedFields.push("workersCount");
  }

  return { updated, changedFields };
}
