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
      <div className="flex items-center gap-2">
        <span className="text-2xl">🔊</span>
        <div>
          <h1 className="text-xl font-extrabold text-amber-400 tracking-tight">Confirm report</h1>
          <p className="text-stone-500 text-[11px]">Read aloud — tap Correct, Save if it's right</p>
        </div>
      </div>

      <div className="card rounded-xl px-4 py-3 fade-up">
        <p className="text-stone-300 text-sm italic">"{rawTranscript}"</p>
        <p className="text-stone-500 text-[11px] mt-1.5 flex items-center gap-1.5">
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${extractorUsed === "llm" ? "bg-emerald-400" : "bg-amber-400"}`} />
          Extracted by {extractorUsed === "llm" ? "AI (LLM)" : "offline rule-based parser"}
        </p>
      </div>

      <div className="card rounded-2xl p-4 space-y-4 fade-up">
        {draft.workersCount !== null && (
          <div className="flex items-center gap-3 text-lg">
            <span className="text-2xl">👷</span>
            <span><span className="font-bold text-amber-300">{draft.workersCount}</span> workers present</span>
          </div>
        )}
        {draft.materials.length > 0 && (
          <div>
            <p className="text-stone-500 text-[11px] font-semibold uppercase tracking-wider mb-2">Materials</p>
            <div className="space-y-2">
              {draft.materials.map((m, i) => (
                <div key={i} className="flex items-center justify-between bg-stone-950/60 rounded-xl px-3 py-2.5 border border-stone-800">
                  <span className="flex items-center gap-2 capitalize text-stone-200">
                    <span className="text-lg">{m.action === "received" ? "📥" : "📤"}</span>
                    {m.action === "received" ? "Received" : "Used"} {m.material}
                  </span>
                  <span className="font-bold text-lg text-amber-300">
                    {m.quantity} <span className="text-xs text-stone-500 font-normal">{m.unit}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        {draft.issues.length > 0 && (
          <div>
            <p className="text-stone-500 text-[11px] font-semibold uppercase tracking-wider mb-2">Issues (will stay open)</p>
            {draft.issues.map((issue, i) => (
              <div key={i} className="text-amber-300 bg-amber-950/30 border border-amber-800/40 rounded-lg px-3 py-2 text-sm flex items-start gap-2">
                <span>🚧</span> {issue.description}
              </div>
            ))}
          </div>
        )}
        {draft.notes.length > 0 && (
          <div className="text-stone-500 text-sm space-y-1">
            {draft.notes.map((n, i) => (
              <div key={i} className="flex items-start gap-2">
                <span>ℹ️</span> {n}
              </div>
            ))}
          </div>
        )}
      </div>

      {flags.length > 0 && (
        <div className="space-y-1.5 fade-up">
          {flags.map((f, i) => (
            <div
              key={i}
              className={`text-sm rounded-xl px-3.5 py-2.5 border flex items-start gap-2 ${
                f.severity === "block" ? "bg-red-950/50 border-red-700/70 text-red-200" : "bg-amber-950/50 border-amber-700/70 text-amber-200"
              }`}
            >
              <span>{f.severity === "block" ? "⛔" : "⚠️"}</span> {f.message}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 card rounded-2xl p-4">
        <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
          Correction? Say or type it
        </label>
        <div className="flex gap-2">
          <input
            value={correctionText}
            onChange={(e) => setCorrectionText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitCorrection(correctionText)}
            className="flex-1 rounded-xl bg-stone-950/80 border border-stone-700 text-stone-100 px-3 btn-touch focus:outline-none focus:ring-2 focus:ring-amber-600"
            placeholder='e.g. "no, used 50"'
          />
          <button
            onClick={startMicCorrection}
            className={`btn-touch px-4 rounded-xl font-medium transition ${listening ? "bg-red-600 text-white mic-listening" : "bg-stone-800 text-stone-100 active:scale-95"}`}
          >
            🎤
          </button>
          <button
            onClick={() => submitCorrection(correctionText)}
            className="btn-touch px-4 rounded-xl bg-amber-600 text-stone-950 font-semibold active:scale-95 transition"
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

      <div className="flex flex-col gap-3 pt-1">
        <button
          disabled={saving || blockers.length > 0}
          onClick={onConfirmSave}
          className="btn-touch rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-700 disabled:from-stone-700 disabled:to-stone-700 disabled:text-stone-500 text-white text-lg font-bold shadow-lg shadow-emerald-950/40 active:scale-[0.98] transition"
        >
          {saving ? "Saving…" : "✅ Correct, Save"}
        </button>
        {blockers.length > 0 && (
          <p className="text-red-400 text-sm text-center">Resolve the blocking issue above (or redo) before saving.</p>
        )}
        <button onClick={onRedo} className="btn-touch rounded-2xl bg-stone-800 border border-stone-700 text-stone-200 text-base font-semibold active:scale-[0.98] transition">
          🔁 Redo from scratch
        </button>
      </div>
    </div>
  );
}
