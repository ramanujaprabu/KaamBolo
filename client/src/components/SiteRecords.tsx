import { useEffect, useMemo, useState } from "react";
import { Issue, InventoryItem, Report } from "../types";
import { AskResponse } from "../api";
import { buildBriefSummary } from "../reportSummary";
import { IconCheckCircle, IconClipboard, IconDown, IconMessage, IconPackage, IconAlertTriangle, IconSpark, IconUp, IconUsers } from "./icons";

type Tab = "reports" | "inventory" | "issues" | "ask";

export default function SiteRecords({
  reports,
  inventory,
  issues,
  onBack,
  onAsk,
  onCloseIssue,
  demoQuestion,
}: {
  reports: Report[];
  inventory: InventoryItem[];
  issues: Issue[];
  onBack: () => void;
  onAsk: (question: string) => Promise<AskResponse>;
  onCloseIssue: (keyword: string) => void;
  demoQuestion: string | null;
}) {
  const [tab, setTab] = useState<Tab>("reports");
  const [question, setQuestion] = useState("");
  const [askResult, setAskResult] = useState<AskResponse | null>(null);
  const [asking, setAsking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (demoQuestion) {
      setTab("ask");
      setQuestion(demoQuestion);
      runAsk(demoQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoQuestion]);

  async function runAsk(q: string) {
    if (!q.trim()) return;
    setAsking(true);
    try {
      const result = await onAsk(q.trim());
      setAskResult(result);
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

  const issuesById = useMemo(() => new Map(issues.map((i) => [i.id, i])), [issues]);

  const TAB_META: Record<Tab, { label: string; Icon: typeof IconClipboard }> = {
    reports: { label: "Reports", Icon: IconClipboard },
    inventory: { label: "Stock", Icon: IconPackage },
    issues: { label: "Issues", Icon: IconAlertTriangle },
    ask: { label: "Ask site", Icon: IconMessage },
  };

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-md mx-auto flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-jakarta text-2xl font-bold text-kaam-text tracking-tight">Site records</h1>
          <p className="text-[11px] text-kaam-textMuted leading-none">Reports · inventory · issues</p>
        </div>
        <button onClick={onBack} className="font-jakarta btn-touch px-4 rounded-xl glass-inset text-kaam-text font-semibold text-sm active:scale-95 transition">
          ← Record
        </button>
      </header>

      <div className="grid grid-cols-4 gap-1.5">
        {(["reports", "inventory", "issues", "ask"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`font-jakarta btn-touch rounded-xl text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-all ${
              tab === t ? "bg-kaam-primary glow-primary text-kaam-bg" : "glass-inset text-kaam-textMuted"
            }`}
          >
            {(() => {
              const Icon = TAB_META[t].Icon;
              return <Icon className="w-4 h-4" />;
            })()}
            {TAB_META[t].label}
          </button>
        ))}
      </div>

      {tab === "reports" && (
        <div className="flex flex-col gap-3">
          {reports.length === 0 && <p className="text-kaam-textMuted text-center py-8">No reports yet.</p>}
          {reports
            .slice()
            .reverse()
            .map((r) => (
              <div key={r.id} className="card rounded-card p-4 fade-up">
                <div className="flex justify-between items-center text-sm mb-2">
                  <span className="font-jakarta font-semibold text-kaam-text">{r.date}</span>
                  <span className={`font-jakarta text-[10px] px-2 py-0.5 rounded-full font-semibold ${r.extractorUsed === "llm" ? "bg-kaam-confirm/20 text-kaam-confirm" : "bg-kaam-primary/20 text-kaam-primaryLight"}`}>
                    {r.extractorUsed === "llm" ? "AI" : "OFFLINE"}
                  </span>
                </div>
                {r.workersCount !== null && (
                  <p className="text-kaam-text mb-1 flex items-center gap-1.5 text-base">
                    <IconUsers className="w-4 h-4 text-kaam-textMuted" /> <span className="font-semibold">{r.workersCount}</span> workers
                  </p>
                )}
                {r.materials.map((m, i) => (
                  <p key={i} className="text-sm text-kaam-text flex items-center gap-1.5">
                    {m.action === "received" ? <IconDown className="w-3.5 h-3.5 text-kaam-textMuted" /> : <IconUp className="w-3.5 h-3.5 text-kaam-textMuted" />}
                    <span className="capitalize">{m.material}</span>: <span className="font-semibold text-kaam-primaryLight">{m.quantity} {m.unit}</span>
                  </p>
                ))}
                <p className="text-xs text-kaam-textMuted italic mt-2 pt-2 border-t border-white/10">
                  {buildBriefSummary(r, issuesById)}
                </p>
                <button
                  onClick={() => copyWhatsapp(r)}
                  className="font-jakarta btn-touch mt-3 w-full rounded-xl bg-kaam-confirm glow-confirm text-kaam-bg text-sm font-semibold active:scale-[0.98] transition flex items-center justify-center gap-2"
                >
                  {copiedId === r.id ? (
                    <>
                      <IconCheckCircle className="w-4 h-4" /> Copied!
                    </>
                  ) : (
                    <>
                      <IconClipboard className="w-4 h-4" /> Copy WhatsApp text
                    </>
                  )}
                </button>
              </div>
            ))}
        </div>
      )}

      {tab === "inventory" && (
        <div className="flex flex-col gap-2">
          {inventory.length === 0 && <p className="text-kaam-textMuted text-center py-8">No inventory recorded yet.</p>}
          {inventory.map((item) => (
            <div key={item.material} className="card rounded-xl p-4 flex justify-between items-center fade-up">
              <span className="capitalize text-kaam-text font-medium text-base flex items-center gap-2">
                <IconPackage className="w-4 h-4 text-kaam-textMuted" /> {item.material}
              </span>
              <span className="font-bold text-xl text-kaam-primaryLight">
                {item.stock} <span className="text-xs text-kaam-textMuted font-normal">{item.unit}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "issues" && (
        <div className="flex flex-col gap-2">
          {issues.length === 0 && <p className="text-kaam-textMuted text-center py-8">No issues recorded yet.</p>}
          {issues
            .slice()
            .reverse()
            .map((issue) => (
              <div
                key={issue.id}
                className={`rounded-xl p-3.5 flex items-center justify-between gap-2 fade-up glass-inset ${
                  issue.status === "open" ? "card-alert" : ""
                }`}
              >
                <div>
                  <p className="text-kaam-text text-base flex items-center gap-2">
                    {issue.status === "open" ? (
                      <IconAlertTriangle className="w-4 h-4 text-kaam-alert shrink-0" />
                    ) : (
                      <IconCheckCircle className="w-4 h-4 text-kaam-confirm shrink-0" />
                    )}
                    {issue.description}
                  </p>
                  <p className="text-xs text-kaam-textMuted mt-0.5">
                    Opened {issue.openedDate}
                    {issue.carriedForwardCount > 0 ? ` · carried forward ${issue.carriedForwardCount}x` : ""}
                    {issue.status === "closed" ? ` · closed ${issue.closedDate}` : ""}
                  </p>
                </div>
                {issue.status === "open" && (
                  <button
                    onClick={() => onCloseIssue(issue.description.split(" ")[0])}
                    className="font-jakarta btn-touch px-3 rounded-xl bg-kaam-confirm text-kaam-bg text-xs font-semibold shrink-0 active:scale-95 transition"
                  >
                    Mark arrived
                  </button>
                )}
              </div>
            ))}
        </div>
      )}

      {tab === "ask" && (
        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runAsk(question)}
              className="flex-1 rounded-xl glass-inset text-kaam-text px-3 btn-touch focus:outline-none focus:ring-2 focus:ring-kaam-primary"
              placeholder="How many cement bags did we use this week?"
            />
            <button onClick={() => runAsk(question)} className="font-jakarta btn-touch px-5 rounded-xl bg-kaam-primary glow-primary text-kaam-bg font-semibold active:scale-95 transition">
              {asking ? "…" : "Ask"}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["What issues are open?", "What's the average attendance this week?", "What was the last report?"].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => {
                  setQuestion(suggestion);
                  runAsk(suggestion);
                }}
                className="text-xs text-kaam-textMuted glass-inset rounded-full px-3 py-1.5 active:scale-95 transition"
              >
                {suggestion}
              </button>
            ))}
          </div>
          {askResult && (
            <div className="card rounded-card p-4 space-y-2 fade-up">
              <p className="text-xl text-kaam-text flex items-start gap-2">
                <IconSpark className="w-5 h-5 text-kaam-primaryLight mt-0.5 shrink-0" /> {askResult.answer}
              </p>
              <p className="font-mono text-xs text-kaam-textMuted bg-kaam-debug rounded-lg px-2 py-1.5 break-all">{askResult.queryExecuted}</p>
              {askResult.rows.length > 0 && (
                <pre className="font-mono text-xs text-kaam-textMuted whitespace-pre-wrap break-words max-h-40 overflow-y-auto bg-kaam-debug rounded-lg p-2">
                  {JSON.stringify(askResult.rows, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
