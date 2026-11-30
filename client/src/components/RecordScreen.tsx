import { useRef, useState } from "react";
import { SpeechProvider } from "../speech/SpeechProvider";
import { Issue } from "../types";

const LANGUAGES: { code: string; label: string }[] = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिंदी Hindi" },
  { code: "ta-IN", label: "தமிழ் Tamil" },
  { code: "te-IN", label: "తెలుగు Telugu" },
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
    <div className="min-h-screen pb-24 px-4 pt-6 flex flex-col items-center gap-6">
      <header className="w-full flex items-center justify-between">
        <h1 className="text-2xl font-bold text-amber-400">KaamBolo</h1>
        <button onClick={onGoToSite} className="btn-touch px-4 rounded-lg bg-stone-800 text-stone-100 font-medium">
          Site records
        </button>
      </header>

      {!llmAvailable && (
        <div className="w-full bg-amber-900/40 border border-amber-600 text-amber-200 rounded-lg px-4 py-2 text-sm">
          AI key not set, using offline mode. Reports still extract and save normally using the built-in rule-based parser.
        </div>
      )}

      {openIssues.length > 0 && (
        <div className="w-full">
          <p className="text-xs uppercase tracking-wide text-stone-400 mb-1">Open issues</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {openIssues.map((issue) => (
              <span key={issue.id} className="whitespace-nowrap bg-red-900/50 border border-red-600 text-red-200 text-sm rounded-full px-3 py-1">
                {issue.description}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="w-full flex items-center justify-center gap-2">
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            onClick={() => onLanguageChange(l.code)}
            className={`btn-touch px-3 rounded-lg text-sm font-medium border ${
              language === l.code ? "bg-amber-600 border-amber-600 text-stone-950" : "bg-stone-900 border-stone-700 text-stone-200"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <button
        onClick={listening ? stopListening : startListening}
        className={`w-48 h-48 rounded-full text-white text-xl font-bold shadow-lg flex items-center justify-center transition-transform ${
          listening ? "bg-red-600 scale-105 animate-pulse" : "bg-amber-600 active:scale-95"
        }`}
        aria-label={listening ? "Stop recording" : "Start recording"}
      >
        {listening ? "Listening…\nTap to stop" : "🎤 Tap to speak"}
      </button>

      {liveText && <p className="text-stone-300 text-center px-4">{liveText}</p>}
      {micError && <p className="text-red-400 text-center px-4">{micError}</p>}
      {error && <p className="text-red-400 text-center px-4">{error}</p>}

      <div className="w-full max-w-md flex flex-col gap-2">
        <label className="text-xs uppercase tracking-wide text-stone-400">
          Or type / paste dictated text (works even without a microphone)
        </label>
        <textarea
          value={typedText}
          onChange={(e) => setTypedText(e.target.value)}
          rows={3}
          className="w-full rounded-lg bg-stone-900 border border-stone-700 text-stone-100 p-3"
          placeholder="e.g. Received 50 cement bags, used 30, steel hasn't arrived"
        />
        <button onClick={submitTyped} className="btn-touch rounded-lg bg-stone-800 text-stone-100 font-medium">
          Submit text
        </button>
      </div>

      <div className="w-full max-w-md flex flex-col gap-2 border-t border-stone-800 pt-4">
        <p className="text-xs uppercase tracking-wide text-stone-400">Demo (no mic or key needed)</p>
        <div className="grid grid-cols-1 gap-2">
          <button onClick={() => onSubmit(DEMO_EN)} className="btn-touch rounded-lg bg-stone-800 text-stone-100 text-sm">
            Demo: English report
          </button>
          <button onClick={() => onSubmit(DEMO_HI)} className="btn-touch rounded-lg bg-stone-800 text-stone-100 text-sm">
            Demo: Hindi-mixed report
          </button>
          <button onClick={() => onSubmit(DEMO_MISHEAR)} className="btn-touch rounded-lg bg-stone-800 text-stone-100 text-sm">
            Demo: report with a misheard quantity (then correct it)
          </button>
          <button onClick={onDemoAsk} className="btn-touch rounded-lg bg-stone-800 text-stone-100 text-sm">
            Demo: ask "How many cement bags did we use this week?"
          </button>
        </div>
      </div>
    </div>
  );
}
