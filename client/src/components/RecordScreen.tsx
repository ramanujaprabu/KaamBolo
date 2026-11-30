import { useRef, useState } from "react";
import { SpeechProvider } from "../speech/SpeechProvider";
import { Issue } from "../types";

const LANGUAGES: { code: string; label: string; short: string }[] = [
  { code: "en-IN", label: "English", short: "EN" },
  { code: "hi-IN", label: "हिंदी", short: "HI" },
  { code: "ta-IN", label: "தமிழ்", short: "TA" },
  { code: "te-IN", label: "తెలుగు", short: "TE" },
];

const DEMO_EN = "Today 12 workers came. Received 50 cement bags, used 30. Second-floor slab is delayed because steel hasn't arrived.";
const DEMO_HI = "Aaj 12 workers aaye, 50 cement bags received, 30 used, steel nahi aaya.";
const DEMO_MISHEAR = "Used 15 cement bags today.";

export default function RecordScreen({
  language,
  onLanguageChange,
  onSubmit,
  speechProvider,
  openIssues,
  llmAvailable,
  onGoToSite,
  onDemoAsk,
  error,
}: {
  language: string;
  onLanguageChange: (lang: string) => void;
  onSubmit: (text: string) => void;
  speechProvider: SpeechProvider;
  openIssues: Issue[];
  llmAvailable: boolean;
  onGoToSite: () => void;
  onDemoAsk: () => void;
  error: string | null;
}) {
  const [listening, setListening] = useState(false);
  const [liveText, setLiveText] = useState("");
  const [typedText, setTypedText] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const finalRef = useRef("");

  function startListening() {
    setMicError(null);
    if (!speechProvider.isSupported) {
      setMicError("Microphone input isn't supported in this browser. Use the text box below instead.");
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
        if (reason === "no-speech") {
          setMicError("Didn't catch that -- please repeat.");
        } else if (reason === "error") {
          setMicError("Microphone error. Please try again or use the text box.");
        } else if (finalRef.current.trim()) {
          onSubmit(finalRef.current.trim());
          setLiveText("");
        } else {
          setMicError("Didn't catch that -- please repeat.");
        }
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

  return (
    <div className="min-h-screen pb-28 px-4 pt-6 flex flex-col items-center gap-5 max-w-md mx-auto">
      <header className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-700 flex items-center justify-center text-lg shadow-lg shadow-amber-900/40">
            🏗️
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-amber-400 leading-tight tracking-tight">KaamBolo</h1>
            <p className="text-[11px] text-stone-500 leading-none -mt-0.5">Speak your work</p>
          </div>
        </div>
        <button onClick={onGoToSite} className="btn-touch px-4 rounded-xl bg-stone-800/80 border border-stone-700 text-stone-100 font-medium text-sm active:scale-95 transition">
          📊 Site records
        </button>
      </header>

      {!llmAvailable && (
        <div className="w-full bg-amber-950/50 border border-amber-700/60 text-amber-200 rounded-xl px-4 py-2.5 text-sm flex items-start gap-2">
          <span>🔌</span>
          <span><span className="font-semibold">AI key not set</span> — using offline mode. Reports still extract and save normally.</span>
        </div>
      )}

      {openIssues.length > 0 && (
        <div className="w-full">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1.5 px-0.5">⚠ Open issues</p>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {openIssues.map((issue) => (
              <span key={issue.id} className="whitespace-nowrap bg-red-950/60 border border-red-700/70 text-red-200 text-sm rounded-full px-3.5 py-1.5 shadow-sm">
                🚧 {issue.description}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="w-full grid grid-cols-4 gap-2">
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            onClick={() => onLanguageChange(l.code)}
            className={`btn-touch rounded-xl text-sm font-semibold border transition-all ${
              language === l.code
                ? "bg-gradient-to-b from-amber-500 to-amber-600 border-amber-500 text-stone-950 shadow-md shadow-amber-900/40 scale-[1.02]"
                : "bg-stone-900/70 border-stone-700 text-stone-300 active:scale-95"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="relative flex items-center justify-center py-2">
        <button
          onClick={listening ? stopListening : startListening}
          className={`relative w-48 h-48 rounded-full text-white text-lg font-bold flex items-center justify-center transition-all duration-150 ${
            listening
              ? "bg-gradient-to-br from-red-500 to-red-700 scale-105 mic-listening"
              : "bg-gradient-to-br from-amber-400 to-orange-600 shadow-xl shadow-amber-950/50 active:scale-95"
          }`}
          aria-label={listening ? "Stop recording" : "Start recording"}
        >
          <span className="flex flex-col items-center gap-1">
            <span className="text-5xl">{listening ? "⏹️" : "🎤"}</span>
            <span className="text-sm font-semibold opacity-90">{listening ? "Listening… tap to stop" : "Tap to speak"}</span>
          </span>
        </button>
      </div>

      <div className="w-full min-h-[1.5rem] text-center">
        {liveText && <p className="fade-up text-stone-200 italic">"{liveText}"</p>}
        {micError && <p className="fade-up text-red-400">{micError}</p>}
        {error && <p className="fade-up text-red-400">{error}</p>}
      </div>

      <div className="w-full flex flex-col gap-2 card rounded-2xl p-4">
        <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
          ⌨️ Or type / paste dictated text
        </label>
        <textarea
          value={typedText}
          onChange={(e) => setTypedText(e.target.value)}
          rows={3}
          className="w-full rounded-xl bg-stone-950/80 border border-stone-700 text-stone-100 p-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-amber-600"
          placeholder="e.g. Received 50 cement bags, used 30, steel hasn't arrived"
        />
        <button onClick={submitTyped} className="btn-touch rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold transition active:scale-95">
          Submit text
        </button>
      </div>

      <div className="w-full flex flex-col gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-0.5">🎬 Demo (no mic or key needed)</p>
        <div className="grid grid-cols-1 gap-2">
          <button onClick={() => onSubmit(DEMO_EN)} className="btn-touch rounded-xl bg-stone-900/80 border border-stone-700 text-stone-100 text-sm font-medium text-left px-4 active:scale-[0.98] transition">
            🇬🇧 English report
          </button>
          <button onClick={() => onSubmit(DEMO_HI)} className="btn-touch rounded-xl bg-stone-900/80 border border-stone-700 text-stone-100 text-sm font-medium text-left px-4 active:scale-[0.98] transition">
            🗣️ Hindi-mixed report
          </button>
          <button onClick={() => onSubmit(DEMO_MISHEAR)} className="btn-touch rounded-xl bg-stone-900/80 border border-stone-700 text-stone-100 text-sm font-medium text-left px-4 active:scale-[0.98] transition">
            🔁 Misheard quantity (then correct it)
          </button>
          <button onClick={onDemoAsk} className="btn-touch rounded-xl bg-stone-900/80 border border-stone-700 text-stone-100 text-sm font-medium text-left px-4 active:scale-[0.98] transition">
            💬 Ask "cement used this week?"
          </button>
        </div>
      </div>
    </div>
  );
}
