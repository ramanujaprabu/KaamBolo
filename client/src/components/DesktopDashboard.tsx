import { useEffect, useRef, useState } from "react";
import { SpeechProvider } from "../speech/SpeechProvider";
import { TTSProvider } from "../speech/TTSProvider";
import { AskResponse } from "../api";
import { ExtractionResult, ExtractorName, Issue, InventoryItem, Report, ValidationFlag } from "../types";

// Laptop/desktop layout: everything the mobile flow spreads across three
// screens (Record, Confirm, Site records) lives on one page here, as a
// dashboard -- voice capture + confirm on the left, live site data on the
// right. Rendered instead of (never alongside) the mobile flow; see
// useIsDesktop / App.tsx.

const LANGUAGES: { code: string; label: string }[] = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिंदी" },
  { code: "ta-IN", label: "தமிழ்" },
  { code: "te-IN", label: "తెలుగు" },
];

const DEMO_EN = "Today 12 workers came. Received 50 cement bags, used 30. Second-floor slab is delayed because steel hasn't arrived.";
const DEMO_HI = "Aaj 12 workers aaye, 50 cement bags received, 30 used, steel nahi aaya.";
const DEMO_MISHEAR = "Used 15 cement bags today.";

function buildSummary(draft: ExtractionResult): string {
  const parts: string[] = [];
  if (draft.workersCount !== null) parts.push(`${draft.workersCount} workers present`);
  for (const m of draft.materials) {
    const verb = m.action === "received" ? "Received" : "Used";
    parts.push(`${verb} ${m.quantity} ${m.unit} of ${m.material}`);
  }
  for (const issue of draft.issues) parts.push(`Open issue: ${issue.description}`);
  if (parts.length === 0) parts.push("Nothing was understood from that -- please try again.");
  return parts.join(". ");
}

export default function DesktopDashboard(props: {
  language: string;
  onLanguageChange: (lang: string) => void;
  onSubmit: (text: string) => void;
  speechProvider: SpeechProvider;
  ttsProvider: TTSProvider;
  llmAvailable: boolean;
  error: string | null;

  draft: ExtractionResult | null;
  rawTranscript: string;
  extractorUsed: ExtractorName;
  flags: ValidationFlag[];
  saving: boolean;
  onCorrect: (text: string) => Promise<string[]>;
  onConfirmSave: () => void;
  onRedo: () => void;

  reports: Report[];
  inventory: InventoryItem[];
  issues: Issue[];
  onAsk: (question: string) => Promise<AskResponse>;
  onCloseIssue: (keyword: string) => void;
  demoQuestion: string | null;
}) {
  const {
    language, onLanguageChange, onSubmit, speechProvider, ttsProvider, llmAvailable, error,
    draft, rawTranscript, extractorUsed, flags, saving, onCorrect, onConfirmSave, onRedo,
    reports, inventory, issues, onAsk, onCloseIssue, demoQuestion,
  } = props;

  const [listening, setListening] = useState(false);
  const [liveText, setLiveText] = useState("");
  const [typedText, setTypedText] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const finalRef = useRef("");

  const [correctionText, setCorrectionText] = useState("");
  const [correctionListening, setCorrectionListening] = useState(false);
  const spokeFor = useRef<ExtractionResult | null>(null);

  const [question, setQuestion] = useState("");
  const [askResult, setAskResult] = useState<AskResponse | null>(null);
  const [asking, setAsking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openIssues = issues.filter((i) => i.status === "open");
  const blockers = flags.filter((f) => f.severity === "block");

  useEffect(() => {
    if (draft && spokeFor.current !== draft) {
      ttsProvider.speak(buildSummary(draft), language);
      spokeFor.current = draft;
    }
  }, [draft, language, ttsProvider]);

  useEffect(() => {
    if (demoQuestion) {
      setQuestion(demoQuestion);
      runAsk(demoQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoQuestion]);

  function startListening() {
    setMicError(null);
    if (!speechProvider.isSupported) {
      setMicError("Microphone input isn't supported in this browser. Use the text box instead.");
      return;
    }
    setListening(true);
    setLiveText("");
    finalRef.current = "";
    speechProvider.start(
      language,
      (text, isFinal) => {
        setLiveText(text);
        if (isFinal) finalRef.current = text;
      },
      (reason) => {
        setListening(false);
        if (reason === "no-speech") setMicError("Didn't catch that -- please repeat.");
        else if (reason === "error") setMicError("Microphone error. Please try again or use the text box.");
        else if (finalRef.current.trim()) {
          onSubmit(finalRef.current.trim());
          setLiveText("");
        } else setMicError("Didn't catch that -- please repeat.");
      }
    );
  }

  function stopListening() {
    speechProvider.stop();
    setListening(false);
  }

  function submitTyped() {
    if (!typedText.trim()) return;
    onSubmit(typedText.trim());
    setTypedText("");
  }

  async function submitCorrection(text: string) {
    if (!text.trim()) return;
    const changed = await onCorrect(text.trim());
    setCorrectionText("");
    if (changed.length > 0 && draft) ttsProvider.speak(`Updated: ${buildSummary(draft)}`, language);
  }

  function startCorrectionMic() {
    if (!speechProvider.isSupported || correctionListening) return;
    setCorrectionListening(true);
    let finalText = "";
    speechProvider.start(
      language,
      (text, isFinal) => {
        setCorrectionText(text);
        if (isFinal) finalText = text;
      },
      () => {
        setCorrectionListening(false);
        if (finalText.trim()) submitCorrection(finalText.trim());
      }
    );
  }

  async function runAsk(q: string) {
    if (!q.trim()) return;
    setAsking(true);
    try {
      setAskResult(await onAsk(q.trim()));
    } finally {
      setAsking(false);
    }
  }

  function copyWhatsapp(report: Report) {
    navigator.clipboard?.writeText(report.whatsappText).then(() => {
      setCopiedId(report.id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  }

  return (
    <div className="min-h-screen bg-kaam-bg">
      <header className="border-b border-white/5 px-8 py-4 flex items-center justify-between sticky top-0 bg-kaam-bg/90 backdrop-blur z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-kaam-primary flex items-center justify-center text-base">🎙️</div>
          <div>
            <h1 className="font-jakarta text-lg font-bold text-kaam-text leading-none">KaamBolo</h1>
            <p className="text-[11px] text-kaam-textMuted leading-none mt-0.5">Voice-first site reporting</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span
            className={`font-jakarta text-xs font-semibold px-2.5 py-1 rounded-full ${
              llmAvailable ? "bg-kaam-confirm/15 text-kaam-confirm" : "bg-kaam-primary/15 text-kaam-primaryLight"
            }`}
          >
            {llmAvailable ? "● AI extraction enabled" : "● Offline mode"}
          </span>
          <div className="flex gap-1">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                onClick={() => onLanguageChange(l.code)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold font-jakarta transition ${
                  language === l.code ? "bg-kaam-primary text-kaam-bg" : "bg-kaam-surface2 text-kaam-textMuted hover:text-kaam-text"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {openIssues.length > 0 && (
        <div className="px-8 pt-4 flex gap-2 overflow-x-auto">
          {openIssues.map((issue) => (
            <span key={issue.id} className="whitespace-nowrap bg-kaam-surface2 border-l-2 border-kaam-alert text-kaam-text text-xs rounded-full pl-3 pr-3.5 py-1.5">
              🚧 {issue.description}
            </span>
          ))}
        </div>
      )}

      <main className="px-8 py-6 grid grid-cols-12 gap-5 max-w-[1400px] mx-auto">
        {/* Left column: record or confirm */}
        <section className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          {!draft ? (
            <div className="card card-hover rounded-card p-6 flex flex-col items-center gap-4">
              <button
                onClick={listening ? stopListening : startListening}
                className={`w-28 h-28 rounded-full flex items-center justify-center text-kaam-text transition-all ${
                  listening ? "bg-kaam-alert animate-mic-pulse" : "bg-kaam-primary hover:brightness-110"
                }`}
                aria-label={listening ? "Stop recording" : "Start recording"}
              >
                <span className="flex flex-col items-center gap-0.5">
                  <span className="text-3xl">{listening ? "⏹️" : "🎤"}</span>
                  <span className="text-[11px] font-semibold font-jakarta">{listening ? "Stop" : "Speak"}</span>
                </span>
              </button>
              <div className="min-h-[1.25rem] text-center text-sm">
                {liveText && <p className="fade-up text-kaam-text italic">"{liveText}"</p>}
                {micError && <p className="fade-up text-kaam-alert">{micError}</p>}
                {error && <p className="fade-up text-kaam-alert">{error}</p>}
              </div>

              <div className="w-full border-t border-white/5 pt-4 flex flex-col gap-2">
                <label className="font-jakarta text-[11px] font-semibold uppercase tracking-wider text-kaam-textMuted">
                  Or type / paste dictated text
                </label>
                <textarea
                  value={typedText}
                  onChange={(e) => setTypedText(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg bg-kaam-surface2 border border-white/10 text-kaam-text p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-kaam-primary"
                  placeholder="e.g. Received 50 cement bags, used 30, steel hasn't arrived"
                />
                <button onClick={submitTyped} className="rounded-lg bg-kaam-surface2 border border-white/10 hover:border-white/20 text-kaam-text font-semibold font-jakarta text-sm py-2 transition">
                  Submit text
                </button>
              </div>

              <div className="w-full border-t border-white/5 pt-4 flex flex-col gap-1.5">
                <p className="font-jakarta text-[11px] font-semibold uppercase tracking-wider text-kaam-textMuted mb-1">Demo</p>
                <button onClick={() => onSubmit(DEMO_EN)} className="text-left text-sm rounded-lg bg-kaam-surface2 hover:bg-kaam-surfaceHigh text-kaam-text px-3 py-2 transition">🇬🇧 English report</button>
                <button onClick={() => onSubmit(DEMO_HI)} className="text-left text-sm rounded-lg bg-kaam-surface2 hover:bg-kaam-surfaceHigh text-kaam-text px-3 py-2 transition">🗣️ Hindi-mixed report</button>
                <button onClick={() => onSubmit(DEMO_MISHEAR)} className="text-left text-sm rounded-lg bg-kaam-surface2 hover:bg-kaam-surfaceHigh text-kaam-text px-3 py-2 transition">🔁 Misheard quantity</button>
                <button
                  onClick={() => {
                    setQuestion("How many cement bags did we use this week?");
                    runAsk("How many cement bags did we use this week?");
                  }}
                  className="text-left text-sm rounded-lg bg-kaam-surface2 hover:bg-kaam-surfaceHigh text-kaam-text px-3 py-2 transition"
                >
                  💬 Ask "cement used this week?"
                </button>
              </div>
            </div>
          ) : (
            <div className="card rounded-card p-5 flex flex-col gap-4 fade-up">
              <div className="flex items-center justify-between">
                <h2 className="font-jakarta text-base font-bold text-kaam-text">Confirm report</h2>
                <span className={`inline-block w-1.5 h-1.5 rounded-full ${extractorUsed === "llm" ? "bg-kaam-confirm" : "bg-kaam-primary"}`} />
              </div>
              <p className="text-kaam-textMuted text-xs italic">"{rawTranscript}"</p>

              <div className="space-y-2">
                {draft.workersCount !== null && (
                  <div className="flex items-center gap-2 text-sm text-kaam-text">👷 <span className="font-bold text-kaam-primaryLight">{draft.workersCount}</span> workers present</div>
                )}
                {draft.materials.map((m, i) => (
                  <div key={i} className="flex items-center justify-between bg-kaam-surface2 rounded-lg px-3 py-2 text-sm">
                    <span className="capitalize text-kaam-text">{m.action === "received" ? "📥" : "📤"} {m.action} {m.material}</span>
                    <span className="font-bold text-kaam-primaryLight">{m.quantity} <span className="text-xs text-kaam-textMuted font-normal">{m.unit}</span></span>
                  </div>
                ))}
                {draft.issues.map((issue, i) => (
                  <div key={i} className="card-alert bg-kaam-surface2 rounded-lg px-3 py-2 text-sm text-kaam-text">🚧 {issue.description}</div>
                ))}
              </div>

              {flags.length > 0 && (
                <div className="space-y-1.5">
                  {flags.map((f, i) => (
                    <div key={i} className={`text-xs rounded-lg px-3 py-2 text-kaam-text ${f.severity === "block" ? "card-alert bg-kaam-surface2" : "card-warning bg-kaam-surface2"}`}>
                      {f.severity === "block" ? "⛔" : "⚠️"} {f.message}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-1.5">
                <input
                  value={correctionText}
                  onChange={(e) => setCorrectionText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitCorrection(correctionText)}
                  placeholder='e.g. "no, used 50"'
                  className="flex-1 rounded-lg bg-kaam-surface2 border border-white/10 text-kaam-text px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-kaam-primary"
                />
                <button onClick={startCorrectionMic} className={`px-3 rounded-lg text-sm transition ${correctionListening ? "bg-kaam-alert text-kaam-text animate-mic-pulse" : "bg-kaam-surface2 text-kaam-text"}`}>🎤</button>
                <button onClick={() => submitCorrection(correctionText)} className="px-3 rounded-lg bg-kaam-primary text-kaam-bg text-sm font-semibold font-jakarta">Apply</button>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  disabled={saving || blockers.length > 0}
                  onClick={onConfirmSave}
                  className="rounded-lg bg-kaam-confirm disabled:bg-kaam-surface2 disabled:text-kaam-textMuted text-kaam-bg font-bold font-jakarta py-2.5 transition hover:brightness-110"
                >
                  {saving ? "Saving…" : "✅ Correct, Save"}
                </button>
                <button onClick={onRedo} className="rounded-lg bg-kaam-surface2 border border-white/10 text-kaam-text font-semibold font-jakarta py-2.5 transition hover:border-white/20">
                  🔁 Redo from scratch
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right columns: live site data */}
        <section className="col-span-12 lg:col-span-8 grid grid-cols-2 gap-5 content-start">
          <div className="card card-hover rounded-card p-5 col-span-2 md:col-span-1">
            <h3 className="font-jakarta text-sm font-bold text-kaam-text mb-3">📋 Recent reports</h3>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {reports.length === 0 && <p className="text-kaam-textMuted text-sm">No reports yet.</p>}
              {reports.slice().reverse().slice(0, 8).map((r) => (
                <div key={r.id} className="bg-kaam-surface2 rounded-lg p-3 text-sm">
                  <div className="flex justify-between text-xs text-kaam-textMuted mb-1">
                    <span className="font-semibold text-kaam-text">{r.date}</span>
                    <span>{r.extractorUsed === "llm" ? "AI" : "offline"}</span>
                  </div>
                  {r.workersCount !== null && <p className="text-kaam-text">👷 {r.workersCount} workers</p>}
                  <button onClick={() => copyWhatsapp(r)} className="mt-1.5 w-full text-xs rounded-md bg-kaam-confirm/90 hover:bg-kaam-confirm text-kaam-bg font-semibold py-1.5 transition">
                    {copiedId === r.id ? "✓ Copied!" : "📋 Copy WhatsApp text"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card card-hover rounded-card p-5 col-span-2 md:col-span-1">
            <h3 className="font-jakarta text-sm font-bold text-kaam-text mb-3">📦 Inventory</h3>
            <div className="space-y-2">
              {inventory.length === 0 && <p className="text-kaam-textMuted text-sm">No inventory yet.</p>}
              {inventory.map((item) => (
                <div key={item.material} className="flex justify-between items-center bg-kaam-surface2 rounded-lg px-3 py-2 text-sm">
                  <span className="capitalize text-kaam-text">{item.material}</span>
                  <span className="font-bold text-kaam-primaryLight">{item.stock} <span className="text-xs text-kaam-textMuted font-normal">{item.unit}</span></span>
                </div>
              ))}
            </div>
          </div>

          <div className="card card-hover rounded-card p-5 col-span-2 md:col-span-1">
            <h3 className="font-jakarta text-sm font-bold text-kaam-text mb-3">🚧 Issues</h3>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {issues.length === 0 && <p className="text-kaam-textMuted text-sm">No issues recorded.</p>}
              {issues.slice().reverse().map((issue) => (
                <div key={issue.id} className={`rounded-lg p-2.5 text-sm bg-kaam-surface2 flex items-center justify-between gap-2 ${issue.status === "open" ? "card-alert" : ""}`}>
                  <span className="text-kaam-text">{issue.status === "open" ? "🚧" : "✅"} {issue.description}</span>
                  {issue.status === "open" && (
                    <button onClick={() => onCloseIssue(issue.description.split(" ")[0])} className="shrink-0 text-xs px-2 py-1 rounded-md bg-kaam-confirm text-kaam-bg font-semibold">Arrived</button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card card-hover rounded-card p-5 col-span-2 md:col-span-1">
            <h3 className="font-jakarta text-sm font-bold text-kaam-text mb-3">💬 Ask your site</h3>
            <div className="flex gap-2 mb-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runAsk(question)}
                placeholder="How many cement bags used this week?"
                className="flex-1 rounded-lg bg-kaam-surface2 border border-white/10 text-kaam-text px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-kaam-primary"
              />
              <button onClick={() => runAsk(question)} className="px-3 rounded-lg bg-kaam-primary text-kaam-bg text-sm font-semibold font-jakarta">{asking ? "…" : "Ask"}</button>
            </div>
            {askResult ? (
              <div className="bg-kaam-surface2 rounded-lg p-3 text-sm space-y-1.5">
                <p className="text-kaam-text">💡 {askResult.answer}</p>
                <p className="font-mono text-[11px] text-kaam-textMuted bg-kaam-debug rounded px-2 py-1 break-all">{askResult.queryExecuted}</p>
              </div>
            ) : (
              <p className="text-kaam-textMuted text-xs">Try "What issues are open?" or "What was the last report?"</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
