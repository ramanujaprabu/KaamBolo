import { useRef, useState } from "react";
import { SpeechProvider } from "../speech/SpeechProvider";
import { Issue } from "../types";
import { IconAlertTriangle, IconMessage, IconMic, IconPlug, IconRepeat, IconStop } from "./icons";

const LANGUAGES: { code: string; label: string }[] = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिंदी" },
  { code: "ta-IN", label: "தமிழ்" },
  { code: "te-IN", label: "తెలుగు" },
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
        <div className="flex items-center gap-2.5">
          <div className="w-11 h-11 rounded-xl bg-kaam-primary flex items-center justify-center">
            <IconMic className="w-5 h-5 text-kaam-bg" />
          </div>
          <div>
            <h1 className="font-jakarta text-2xl font-bold text-kaam-text leading-tight tracking-tight">KaamBolo</h1>
            <p className="text-xs text-kaam-textMuted leading-none -mt-0.5">Speak your work</p>
          </div>
        </div>
        <button
          onClick={onGoToSite}
          className="font-jakarta btn-touch px-4 rounded-xl glass-inset text-kaam-text font-semibold text-sm active:scale-95 transition"
        >
          Site records
        </button>
      </header>

      {!llmAvailable && (
        <div className="w-full glass-inset card-warning text-kaam-text rounded-xl px-4 py-2.5 text-sm flex items-start gap-2.5">
          <IconPlug className="w-4 h-4 text-kaam-warning mt-0.5 shrink-0" />
          <span><span className="font-semibold text-kaam-warning">AI key not set</span> — using offline mode. Reports still extract and save normally.</span>
        </div>
      )}

      {openIssues.length > 0 && (
        <div className="w-full">
          <p className="font-jakarta text-[11px] font-semibold uppercase tracking-wider text-kaam-textMuted mb-1.5 px-0.5">Open issues</p>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {openIssues.map((issue) => (
              <span
                key={issue.id}
                className="whitespace-nowrap glass-inset card-alert text-kaam-text text-sm rounded-full pl-3 pr-4 py-1.5 flex items-center gap-1.5"
              >
                <IconAlertTriangle className="w-3.5 h-3.5 text-kaam-alert shrink-0" />
                {issue.description}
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
            className={`font-jakarta btn-touch rounded-xl text-sm font-semibold transition-all ${
              language === l.code
                ? "bg-kaam-primary text-kaam-bg glow-primary"
                : "glass-inset text-kaam-text active:scale-95"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="relative flex items-center justify-center py-2">
        <button
          onClick={listening ? stopListening : startListening}
          className={`relative w-48 h-48 rounded-full text-kaam-text flex items-center justify-center transition-all duration-150 ${
            listening ? "bg-kaam-alert scale-105 animate-mic-pulse glow-alert" : "bg-kaam-primary active:scale-95 glow-primary"
          }`}
          aria-label={listening ? "Stop recording" : "Start recording"}
        >
          <span className="flex flex-col items-center gap-2 font-jakarta">
            {listening ? <IconStop className="w-10 h-10" /> : <IconMic className="w-10 h-10" />}
            <span className="text-sm font-semibold opacity-90">{listening ? "Listening… tap to stop" : "Tap to speak"}</span>
          </span>
        </button>
      </div>

      <div className="w-full min-h-[1.5rem] text-center font-inter">
        {liveText && <p className="fade-up text-lg text-kaam-text italic">"{liveText}"</p>}
        {micError && <p className="fade-up text-sm text-kaam-alert">{micError}</p>}
        {error && <p className="fade-up text-sm text-kaam-alert">{error}</p>}
      </div>

      <div className="w-full flex flex-col gap-2 card rounded-card p-4">
        <label className="font-jakarta text-[11px] font-semibold uppercase tracking-wider text-kaam-textMuted">
          Or type / paste dictated text
        </label>
        <textarea
          value={typedText}
          onChange={(e) => setTypedText(e.target.value)}
          rows={3}
          className="w-full rounded-xl glass-inset text-kaam-text p-3 text-[16px] focus:outline-none focus:ring-2 focus:ring-kaam-primary"
          placeholder="e.g. Received 50 cement bags, used 30, steel hasn't arrived"
        />
        <button
          onClick={submitTyped}
          className="font-jakarta btn-touch rounded-xl glass-inset hover:border-white/20 text-kaam-text font-semibold transition active:scale-95"
        >
          Submit text
        </button>
      </div>

      <div className="w-full flex flex-col gap-2">
        <p className="font-jakarta text-[11px] font-semibold uppercase tracking-wider text-kaam-textMuted px-0.5">Demo (no mic or key needed)</p>
        <div className="grid grid-cols-1 gap-2">
          <button onClick={() => onSubmit(DEMO_EN)} className="font-jakarta btn-touch rounded-xl glass-inset text-kaam-text text-sm font-medium text-left px-4 active:scale-[0.98] transition flex items-center gap-2.5">
            <IconMic className="w-4 h-4 text-kaam-textMuted shrink-0" /> English report
          </button>
          <button onClick={() => onSubmit(DEMO_HI)} className="font-jakarta btn-touch rounded-xl glass-inset text-kaam-text text-sm font-medium text-left px-4 active:scale-[0.98] transition flex items-center gap-2.5">
            <IconMic className="w-4 h-4 text-kaam-textMuted shrink-0" /> Hindi-mixed report
          </button>
          <button onClick={() => onSubmit(DEMO_MISHEAR)} className="font-jakarta btn-touch rounded-xl glass-inset text-kaam-text text-sm font-medium text-left px-4 active:scale-[0.98] transition flex items-center gap-2.5">
            <IconRepeat className="w-4 h-4 text-kaam-textMuted shrink-0" /> Misheard quantity (then correct it)
          </button>
          <button onClick={onDemoAsk} className="font-jakarta btn-touch rounded-xl glass-inset text-kaam-text text-sm font-medium text-left px-4 active:scale-[0.98] transition flex items-center gap-2.5">
            <IconMessage className="w-4 h-4 text-kaam-textMuted shrink-0" /> Ask "cement used this week?"
          </button>
        </div>
      </div>
    </div>
  );
}
