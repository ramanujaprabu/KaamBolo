import { useEffect, useRef, useState } from "react";
import { ExtractionResult, ExtractorName, ValidationFlag } from "../types";
import { SpeechProvider } from "../speech/SpeechProvider";
import { TTSProvider } from "../speech/TTSProvider";

function buildSummary(draft: ExtractionResult): string {
  const parts: string[] = [];
  if (draft.workersCount !== null) parts.push(`${draft.workersCount} workers present`);
  for (const m of draft.materials) {
    const verb = m.action === "received" ? "Received" : "Used";
    parts.push(`${verb} ${m.quantity} ${m.unit} of ${m.material}`);
  }
  for (const issue of draft.issues) {
    parts.push(`Open issue: ${issue.description}`);
  }
  if (parts.length === 0) parts.push("Nothing was understood from that -- please try again.");
  return parts.join(". ");
}

export default function ConfirmScreen({
  draft,
  rawTranscript,
  language,
  extractorUsed,
  flags,
  speechProvider,
  ttsProvider,
  onCorrect,
  onConfirmSave,
  onRedo,
  saving,
}: {
  draft: ExtractionResult;
  rawTranscript: string;
  language: string;
  extractorUsed: ExtractorName;
  flags: ValidationFlag[];
  speechProvider: SpeechProvider;
  ttsProvider: TTSProvider;
  onCorrect: (text: string) => Promise<string[]>;
  onConfirmSave: () => void;
  onRedo: () => void;
  saving: boolean;
}) {
  const [correctionText, setCorrectionText] = useState("");
  const [listening, setListening] = useState(false);
  const spokeFor = useRef<ExtractionResult | null>(null);

  useEffect(() => {
    if (spokeFor.current !== draft) {
      ttsProvider.speak(buildSummary(draft), language);
      spokeFor.current = draft;
    }
  }, [draft, language, ttsProvider]);

  async function submitCorrection(text: string) {
    if (!text.trim()) return;
    const changed = await onCorrect(text.trim());
    setCorrectionText("");
    if (changed.length > 0) {
      ttsProvider.speak(`Updated: ${buildSummary(draft)}`, language);
    }
  }

  function startMicCorrection() {
    if (!speechProvider.isSupported || listening) return;
    setListening(true);
    let finalText = "";
    speechProvider.start(
      language,
      (text, isFinal) => {
        setCorrectionText(text);
        if (isFinal) finalText = text;
      },
      () => {
        setListening(false);
        if (finalText.trim()) submitCorrection(finalText.trim());
      }
    );
  }

  const blockers = flags.filter((f) => f.severity === "block");

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 flex flex-col gap-4 max-w-md mx-auto">
      <h1 className="text-xl font-bold text-amber-400">Confirm report</h1>
      <p className="text-stone-400 text-sm italic">"{rawTranscript}"</p>
      <p className="text-stone-500 text-xs">
        Extracted by: {extractorUsed === "llm" ? "AI (LLM)" : "offline rule-based parser"}
      </p>

      <div className="bg-stone-900 border border-stone-700 rounded-xl p-4 space-y-3">
        {draft.workersCount !== null && (
          <div className="text-lg">
            👷 <span className="font-semibold">{draft.workersCount}</span> workers present
          </div>
        )}
        {draft.materials.length > 0 && (
          <div>
            <p className="text-stone-400 text-xs uppercase mb-1">Materials</p>
            {draft.materials.map((m, i) => (
              <div key={i} className="text-lg flex justify-between">
                <span>
                  {m.action === "received" ? "📥 Received" : "📤 Used"} {m.material}
                </span>
                <span className="font-semibold">
                  {m.quantity} {m.unit}
                </span>
              </div>
            ))}
          </div>
        )}
        {draft.issues.length > 0 && (
          <div>
            <p className="text-stone-400 text-xs uppercase mb-1">Issues (will stay open)</p>
            {draft.issues.map((issue, i) => (
              <div key={i} className="text-amber-300">
                🚧 {issue.description}
              </div>
            ))}
          </div>
        )}
        {draft.notes.length > 0 && (
          <div className="text-stone-500 text-sm">
            {draft.notes.map((n, i) => (
              <div key={i}>ℹ️ {n}</div>
            ))}
          </div>
        )}
      </div>

      {flags.length > 0 && (
        <div className="space-y-1">
          {flags.map((f, i) => (
            <div
              key={i}
              className={`text-sm rounded-lg px-3 py-2 border ${
                f.severity === "block" ? "bg-red-900/40 border-red-600 text-red-200" : "bg-amber-900/40 border-amber-600 text-amber-200"
              }`}
            >
              ⚠️ {f.message}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label className="text-xs uppercase tracking-wide text-stone-400">
          Correction? Say or type it, e.g. "no, used 50"
        </label>
        <div className="flex gap-2">
          <input
            value={correctionText}
            onChange={(e) => setCorrectionText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitCorrection(correctionText)}
            className="flex-1 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 px-3 btn-touch"
            placeholder='e.g. "no, used 50"'
          />
          <button
            onClick={startMicCorrection}
            className={`btn-touch px-4 rounded-lg font-medium ${listening ? "bg-red-600 text-white" : "bg-stone-700 text-stone-100"}`}
          >
            🎤
          </button>
          <button
            onClick={() => submitCorrection(correctionText)}
            className="btn-touch px-4 rounded-lg bg-stone-700 text-stone-100 font-medium"
          >
            Apply
          </button>
        </div>
        <button
          onClick={() => setCorrectionText("no, used 50")}
          className="text-xs text-stone-500 underline self-start"
        >
          Fill demo correction ("no, used 50")
        </button>
      </div>

      <div className="flex flex-col gap-3 pt-2">
        <button
          disabled={saving || blockers.length > 0}
          onClick={onConfirmSave}
          className="btn-touch rounded-xl bg-green-600 disabled:bg-stone-700 disabled:text-stone-500 text-white text-lg font-bold"
        >
          {saving ? "Saving…" : "✅ Correct, Save"}
        </button>
        {blockers.length > 0 && (
          <p className="text-red-400 text-sm text-center">Resolve the blocking issue above (or redo) before saving.</p>
        )}
        <button onClick={onRedo} className="btn-touch rounded-xl bg-stone-800 text-stone-200 text-lg font-semibold">
          🔁 Redo from scratch
        </button>
      </div>
    </div>
  );
}
