import { useEffect, useState } from "react";
import { Issue, InventoryItem, Report } from "../types";
import { AskResponse } from "../api";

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

  const TAB_META: Record<Tab, { label: string; icon: string }> = {
    reports: { label: "Reports", icon: "📋" },
    inventory: { label: "Stock", icon: "📦" },
    issues: { label: "Issues", icon: "🚧" },
    ask: { label: "Ask site", icon: "💬" },
  };

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-md mx-auto flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-amber-400 tracking-tight">Site records</h1>
          <p className="text-[11px] text-stone-500 leading-none">Reports · inventory · issues</p>
        </div>
        <button onClick={onBack} className="btn-touch px-4 rounded-xl bg-stone-800/80 border border-stone-700 text-stone-100 font-medium text-sm active:scale-95 transition">
          ← Record
        </button>
      </header>

      <div className="grid grid-cols-4 gap-1.5">
        {(["reports", "inventory", "issues", "ask"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`btn-touch rounded-xl text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-all ${
              tab === t ? "bg-gradient-to-b from-amber-500 to-amber-600 text-stone-950 shadow-md shadow-amber-900/40" : "bg-stone-900/70 border border-stone-700 text-stone-300"
            }`}
          >
            <span className="text-base leading-none">{TAB_META[t].icon}</span>
            {TAB_META[t].label}
          </button>
        ))}
      </div>

      {tab === "reports" && (
        <div className="flex flex-col gap-3">
          {reports.length === 0 && <p className="text-stone-500 text-center py-8">No reports yet.</p>}
          {reports
            .slice()
            .reverse()
            .map((r) => (
              <div key={r.id} className="card rounded-2xl p-4 fade-up">
                <div className="flex justify-between items-center text-sm text-stone-400 mb-2">
                  <span className="font-semibold text-stone-300">{r.date}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${r.extractorUsed === "llm" ? "bg-emerald-950 text-emerald-300" : "bg-amber-950 text-amber-300"}`}>
                    {r.extractorUsed === "llm" ? "AI" : "OFFLINE"}
                  </span>
                </div>
                {r.workersCount !== null && <p className="text-stone-200 mb-1">👷 {r.workersCount} workers</p>}
                {r.materials.map((m, i) => (
                  <p key={i} className="text-sm text-stone-300">
                    {m.action === "received" ? "📥" : "📤"} <span className="capitalize">{m.material}</span>: <span className="font-semibold text-amber-300">{m.quantity} {m.unit}</span>
                  </p>
                ))}
                <button
                  onClick={() => copyWhatsapp(r)}
                  className="btn-touch mt-3 w-full rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-700 text-white text-sm font-semibold active:scale-[0.98] transition"
                >
                  {copiedId === r.id ? "✓ Copied!" : "📋 Copy WhatsApp text"}
                </button>
              </div>
            ))}
        </div>
      )}

      {tab === "inventory" && (
        <div className="flex flex-col gap-2">
          {inventory.length === 0 && <p className="text-stone-500 text-center py-8">No inventory recorded yet.</p>}
          {inventory.map((item) => (
            <div key={item.material} className="card rounded-xl p-4 flex justify-between items-center fade-up">
              <span className="capitalize text-stone-200 font-medium">📦 {item.material}</span>
              <span className="font-bold text-lg text-amber-300">
                {item.stock} <span className="text-xs text-stone-500 font-normal">{item.unit}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "issues" && (
        <div className="flex flex-col gap-2">
          {issues.length === 0 && <p className="text-stone-500 text-center py-8">No issues recorded yet.</p>}
          {issues
            .slice()
            .reverse()
            .map((issue) => (
              <div
                key={issue.id}
                className={`rounded-xl p-3.5 border flex items-center justify-between gap-2 fade-up ${
                  issue.status === "open" ? "bg-red-950/40 border-red-700/60" : "card"
                }`}
              >
                <div>
                  <p className={issue.status === "open" ? "text-red-100" : "text-stone-300"}>
                    {issue.status === "open" ? "🚧 " : "✅ "}{issue.description}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Opened {issue.openedDate}
                    {issue.carriedForwardCount > 0 ? ` · carried forward ${issue.carriedForwardCount}x` : ""}
                    {issue.status === "closed" ? ` · closed ${issue.closedDate}` : ""}
                  </p>
                </div>
                {issue.status === "open" && (
                  <button
                    onClick={() => onCloseIssue(issue.description.split(" ")[0])}
                    className="btn-touch px-3 rounded-xl bg-emerald-700 text-white text-xs font-semibold shrink-0 active:scale-95 transition"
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
              className="flex-1 rounded-xl bg-stone-900/80 border border-stone-700 text-stone-100 px-3 btn-touch focus:outline-none focus:ring-2 focus:ring-amber-600"
              placeholder="How many cement bags did we use this week?"
            />
            <button onClick={() => runAsk(question)} className="btn-touch px-5 rounded-xl bg-gradient-to-b from-amber-500 to-amber-600 text-stone-950 font-semibold active:scale-95 transition">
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
                className="text-xs text-stone-400 bg-stone-900/70 border border-stone-700 rounded-full px-3 py-1.5 active:scale-95 transition"
              >
                {suggestion}
              </button>
            ))}
          </div>
          {askResult && (
            <div className="card rounded-2xl p-4 space-y-2 fade-up border-amber-800/40">
              <p className="text-lg text-stone-100">💡 {askResult.answer}</p>
              <p className="text-xs text-stone-500 font-mono bg-stone-950/60 rounded-lg px-2 py-1.5 break-all">{askResult.queryExecuted}</p>
              {askResult.rows.length > 0 && (
                <pre className="text-xs text-stone-400 whitespace-pre-wrap break-words max-h-40 overflow-y-auto bg-stone-950/40 rounded-lg p-2">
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
