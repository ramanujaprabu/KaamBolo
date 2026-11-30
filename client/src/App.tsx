import { useEffect, useRef, useState } from "react";
import RecordScreen from "./components/RecordScreen";
import ConfirmScreen from "./components/ConfirmScreen";
import SiteRecords from "./components/SiteRecords";
import DebugPanel from "./components/DebugPanel";
import DesktopDashboard from "./components/DesktopDashboard";
import { useIsDesktop } from "./hooks/useIsDesktop";
import { WebSpeechProvider } from "./speech/SpeechProvider";
import { WebSpeechTTSProvider } from "./speech/TTSProvider";
import * as api from "./api";
import { DebugEntry, ExtractionResult, ExtractorName, Issue, InventoryItem, Report, ValidationFlag } from "./types";

type View = "record" | "confirm" | "site";

export default function App() {
  const isDesktop = useIsDesktop();
  const [view, setView] = useState<View>("record");
  const [language, setLanguage] = useState("en-IN");
  const [llmAvailable, setLlmAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState<ExtractionResult | null>(null);
  const [rawTranscript, setRawTranscript] = useState("");
  const [extractorUsed, setExtractorUsed] = useState<ExtractorName>("offline-rules");
  const [flags, setFlags] = useState<ValidationFlag[]>([]);
  const [saving, setSaving] = useState(false);

  const [reports, setReports] = useState<Report[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [demoQuestion, setDemoQuestion] = useState<string | null>(null);

  const [debugLog, setDebugLog] = useState<DebugEntry[]>([]);

  const speechProvider = useRef(new WebSpeechProvider()).current;
  const ttsProvider = useRef(new WebSpeechTTSProvider()).current;

  function logDebug(entry: Omit<DebugEntry, "timestamp">) {
    setDebugLog((log) => [...log, { ...entry, timestamp: new Date().toLocaleTimeString() }]);
  }

  async function refreshSiteData() {
    const [r, inv, iss] = await Promise.all([api.getReports(), api.getInventory(), api.getIssues()]);
    setReports(r.reports);
    setInventory(inv.inventory);
    setIssues(iss.issues);
  }

  useEffect(() => {
    api.getHealth().then((h) => setLlmAvailable(h.llmAvailable)).catch(() => setLlmAvailable(false));
    refreshSiteData().catch(() => undefined);
  }, []);

  async function handleSubmitText(text: string) {
    setError(null);
    logDebug({ stage: "transcript", label: "Captured text (voice or typed)", data: { text, language } });
    try {
      const result = await api.extractReport(text, language);
      logDebug({ stage: "extraction", label: `Extractor used: ${result.extractorUsed}`, data: result.extraction });
      logDebug({ stage: "validation", label: `${result.flags.length} flag(s)`, data: result.flags });
      setDraft(result.extraction);
      setRawTranscript(result.rawTranscript);
      setExtractorUsed(result.extractorUsed);
      setFlags(result.flags);
      setView("confirm");
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    }
  }

  async function handleCorrect(text: string): Promise<string[]> {
    if (!draft) return [];
    const result = await api.correctReport(draft, text);
    logDebug({ stage: "correction", label: `"${text}" -> changed: ${result.changedFields.join(", ") || "nothing"}`, data: result.updated });
    setDraft(result.updated);
    setFlags(result.flags);
    return result.changedFields;
  }

  async function handleConfirmSave() {
    if (!draft) return;
    setSaving(true);
    try {
      const result = await api.persistReport(draft, rawTranscript, language, extractorUsed);
      logDebug({ stage: "final", label: "Report saved, inventory + issues updated", data: result });
      setDraft(null);
      await refreshSiteData();
      setView("record");
    } catch (err: any) {
      setError(err.message || "Could not save the report.");
    } finally {
      setSaving(false);
    }
  }

  function handleRedo() {
    setDraft(null);
    setView("record");
  }

  async function handleCloseIssue(keyword: string) {
    await api.closeIssue(keyword);
    await refreshSiteData();
  }

  async function handleAsk(question: string) {
    const result = await api.askSite(question);
    logDebug({ stage: "query", label: question, data: result });
    setDemoQuestion(null);
    return result;
  }

  if (isDesktop) {
    return (
      <>
        <DesktopDashboard
          language={language}
          onLanguageChange={setLanguage}
          onSubmit={handleSubmitText}
          speechProvider={speechProvider}
          ttsProvider={ttsProvider}
          llmAvailable={llmAvailable}
          error={error}
          draft={draft}
          rawTranscript={rawTranscript}
          extractorUsed={extractorUsed}
          flags={flags}
          saving={saving}
          onCorrect={handleCorrect}
          onConfirmSave={handleConfirmSave}
          onRedo={handleRedo}
          reports={reports}
          inventory={inventory}
          issues={issues}
          onAsk={handleAsk}
          onCloseIssue={handleCloseIssue}
          demoQuestion={demoQuestion}
        />
        <DebugPanel entries={debugLog} />
      </>
    );
  }

  return (
    <>
      {view === "record" && (
        <RecordScreen
          language={language}
          onLanguageChange={setLanguage}
          onSubmit={handleSubmitText}
          speechProvider={speechProvider}
          openIssues={issues.filter((i) => i.status === "open")}
          llmAvailable={llmAvailable}
          onGoToSite={() => setView("site")}
          onDemoAsk={() => {
            setDemoQuestion("How many cement bags did we use this week?");
            setView("site");
          }}
          error={error}
        />
      )}
      {view === "confirm" && draft && (
        <ConfirmScreen
          draft={draft}
          rawTranscript={rawTranscript}
          language={language}
          extractorUsed={extractorUsed}
          flags={flags}
          speechProvider={speechProvider}
          ttsProvider={ttsProvider}
          onCorrect={handleCorrect}
          onConfirmSave={handleConfirmSave}
          onRedo={handleRedo}
          saving={saving}
        />
      )}
      {view === "site" && (
        <SiteRecords
          reports={reports}
          inventory={inventory}
          issues={issues}
          onBack={() => setView("record")}
          onAsk={handleAsk}
          onCloseIssue={handleCloseIssue}
          demoQuestion={demoQuestion}
        />
      )}
      <DebugPanel entries={debugLog} />
    </>
  );
}
