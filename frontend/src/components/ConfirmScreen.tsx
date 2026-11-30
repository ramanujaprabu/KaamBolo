import { useEffect, useRef, useState } from "react";
import { ExtractionResult, ExtractorName, ValidationFlag } from "../types";
import { SpeechProvider } from "../speech/SpeechProvider";
import { TTSProvider } from "../speech/TTSProvider";
import { IconAlertTriangle, IconCheckCircle, IconDown, IconInfo, IconMic, IconRepeat, IconUp, IconUsers, IconXCircle } from "./icons";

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
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg glass-inset flex items-center justify-center shrink-0">
          <IconMic className="w-4 h-4 text-kaam-primaryLight" />
        </div>
        <div>
          <h1 className="font-jakarta text-2xl font-bold text-kaam-text tracking-tight">Confirm report</h1>
          <p className="text-kaam-textMuted text-xs">Read aloud — tap Correct, Save if it's right</p>
        </div>
      </div>

      <div className="card rounded-xl px-4 py-3 fade-up">
        <p className="text-kaam-text text-base italic">"{rawTranscript}"</p>
        <p className="text-kaam-textMuted text-[11px] mt-1.5 flex items-center gap-1.5">
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${extractorUsed === "llm" ? "bg-kaam-confirm" : "bg-kaam-primary"}`} />
          Extracted by {extractorUsed === "llm" ? "AI (LLM)" : "offline rule-based parser"}
        </p>
      </div>

      <div className="card rounded-card p-4 space-y-4 fade-up">
        {draft.workersCount !== null && (
          <div className="flex items-center gap-3">
            <IconUsers className="w-6 h-6 text-kaam-primaryLight shrink-0" />
            <span className="text-kaam-text text-base"><span className="font-bold text-2xl text-kaam-primaryLight">{draft.workersCount}</span> workers present</span>
          </div>
        )}
        {draft.materials.length > 0 && (
          <div>
            <p className="font-jakarta text-kaam-textMuted text-[11px] font-semibold uppercase tracking-wider mb-2">Materials</p>
            <div className="space-y-2">
              {draft.materials.map((m, i) => (
                <div key={i} className="flex items-center justify-between glass-inset rounded-xl px-3 py-2.5">
                  <span className="flex items-center gap-2.5 capitalize text-kaam-text text-base">
                    {m.action === "received" ? (
                      <IconDown className="w-4 h-4 text-kaam-textMuted shrink-0" />
                    ) : (
                      <IconUp className="w-4 h-4 text-kaam-textMuted shrink-0" />
                    )}
                    {m.action === "received" ? "Received" : "Used"} {m.material}
                  </span>
                  <span className="font-bold text-xl text-kaam-primaryLight">
                    {m.quantity} <span className="text-xs text-kaam-textMuted font-normal">{m.unit}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        {draft.issues.length > 0 && (
          <div>
            <p className="font-jakarta text-kaam-textMuted text-[11px] font-semibold uppercase tracking-wider mb-2">Issues (will stay open)</p>
            {draft.issues.map((issue, i) => (
              <div key={i} className="card-alert glass-inset rounded-lg px-3 py-2 text-sm text-kaam-text flex items-start gap-2.5">
                <IconAlertTriangle className="w-4 h-4 text-kaam-alert mt-0.5 shrink-0" /> {issue.description}
              </div>
            ))}
          </div>
        )}
        {draft.notes.length > 0 && (
          <div className="text-kaam-textMuted text-xs space-y-1">
            {draft.notes.map((n, i) => (
              <div key={i} className="flex items-start gap-2">
                <IconInfo className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {n}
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
              className={`text-sm rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-kaam-text ${
                f.severity === "block" ? "card-alert glass-inset" : "card-warning glass-inset"
              }`}
            >
              {f.severity === "block" ? (
                <IconXCircle className="w-4 h-4 text-kaam-alert mt-0.5 shrink-0" />
              ) : (
                <IconAlertTriangle className="w-4 h-4 text-kaam-warning mt-0.5 shrink-0" />
              )}
              {f.message}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 card rounded-card p-4">
        <label className="font-jakarta text-[11px] font-semibold uppercase tracking-wider text-kaam-textMuted">
          Correction? Say or type it
        </label>
        <div className="flex gap-2">
          <input
            value={correctionText}
            onChange={(e) => setCorrectionText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitCorrection(correctionText)}
            className="flex-1 rounded-xl glass-inset text-kaam-text px-3 btn-touch focus:outline-none focus:ring-2 focus:ring-kaam-primary"
            placeholder='e.g. "no, used 50"'
          />
          <button
            onClick={startMicCorrection}
            className={`btn-touch px-4 rounded-xl font-medium transition flex items-center justify-center ${listening ? "bg-kaam-alert text-kaam-text animate-mic-pulse" : "glass-inset text-kaam-text active:scale-95"}`}
            aria-label="Correct by voice"
          >
            <IconMic className="w-4 h-4" />
          </button>
          <button
            onClick={() => submitCorrection(correctionText)}
            className="font-jakarta btn-touch px-4 rounded-xl bg-kaam-primary glow-primary text-kaam-bg font-semibold active:scale-95 transition"
          >
            Apply
          </button>
        </div>
        <button
          onClick={() => setCorrectionText("no, used 50")}
          className="text-xs text-kaam-textMuted underline self-start"
        >
          Fill demo correction ("no, used 50")
        </button>
      </div>

      <div className="flex flex-col gap-3 pt-1">
        <button
          disabled={saving || blockers.length > 0}
          onClick={onConfirmSave}
          className="font-jakarta btn-touch rounded-2xl bg-kaam-confirm glow-confirm disabled:shadow-none disabled:glass-inset disabled:text-kaam-textMuted text-kaam-bg text-lg font-bold active:scale-[0.98] transition flex items-center justify-center gap-2"
        >
          {saving ? (
            "Saving…"
          ) : (
            <>
              <IconCheckCircle className="w-5 h-5" /> Correct, Save
            </>
          )}
        </button>
        {blockers.length > 0 && (
          <p className="text-kaam-alert text-sm text-center">Resolve the blocking issue above (or redo) before saving.</p>
        )}
        <button
          onClick={onRedo}
          className="font-jakarta btn-touch rounded-2xl glass-inset text-kaam-text text-base font-semibold active:scale-[0.98] transition flex items-center justify-center gap-2"
        >
          <IconRepeat className="w-4 h-4" /> Redo from scratch
        </button>
      </div>
    </div>
  );
}
