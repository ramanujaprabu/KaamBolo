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

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-md mx-auto flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-amber-400">Site records</h1>
        <button onClick={onBack} className="btn-touch px-4 rounded-lg bg-stone-800 text-stone-100 font-medium">
          ← Record
        </button>
      </header>

      <div className="grid grid-cols-4 gap-1">
        {(["reports", "inventory", "issues", "ask"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`btn-touch rounded-lg text-xs font-semibold capitalize ${
              tab === t ? "bg-amber-600 text-stone-950" : "bg-stone-900 text-stone-300"
            }`}
          >
            {t === "ask" ? "Ask site" : t}
          </button>
        ))}
      </div>

      {tab === "reports" && (
        <div className="flex flex-col gap-3">
          {reports.length === 0 && <p className="text-stone-500">No reports yet.</p>}
          {reports
            .slice()
            .reverse()
            .map((r) => (
              <div key={r.id} className="bg-stone-900 border border-stone-700 rounded-xl p-3">
                <div className="flex justify-between text-sm text-stone-400">
                  <span>{r.date}</span>
                  <span>{r.extractorUsed === "llm" ? "AI" : "offline"}</span>
                </div>
                {r.workersCount !== null && <p>👷 {r.workersCount} workers</p>}
                {r.materials.map((m, i) => (
                  <p key={i} className="text-sm">
                    {m.action === "received" ? "📥" : "📤"} {m.material}: {m.quantity} {m.unit}
                  </p>
                ))}
                <button
                  onClick={() => copyWhatsapp(r)}
                  className="btn-touch mt-2 w-full rounded-lg bg-green-700 text-white text-sm font-medium"
                >
                  {copiedId === r.id ? "Copied!" : "📋 Copy WhatsApp text"}
                </button>
              </div>
            ))}
        </div>
      )}

      {tab === "inventory" && (
        <div className="flex flex-col gap-2">
          {inventory.length === 0 && <p className="text-stone-500">No inventory recorded yet.</p>}
          {inventory.map((item) => (
            <div key={item.material} className="bg-stone-900 border border-stone-700 rounded-xl p-3 flex justify-between">
              <span className="capitalize">{item.material}</span>
              <span className="font-semibold">
                {item.stock} {item.unit}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "issues" && (
        <div className="flex flex-col gap-2">
          {issues.length === 0 && <p className="text-stone-500">No issues recorded yet.</p>}
          {issues
            .slice()
            .reverse()
            .map((issue) => (
              <div
                key={issue.id}
                className={`rounded-xl p-3 border flex items-center justify-between ${
                  issue.status === "open" ? "bg-red-900/30 border-red-600" : "bg-stone-900 border-stone-700"
                }`}
              >
                <div>
                  <p>{issue.description}</p>
                  <p className="text-xs text-stone-500">
                    Opened {issue.openedDate}
                    {issue.carriedForwardCount > 0 ? ` · carried forward ${issue.carriedForwardCount}x` : ""}
                    {issue.status === "closed" ? ` · closed ${issue.closedDate}` : ""}
                  </p>
                </div>
                {issue.status === "open" && (
                  <button
                    onClick={() => onCloseIssue(issue.description.split(" ")[0])}
                    className="btn-touch px-3 rounded-lg bg-green-700 text-white text-xs font-medium"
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
              className="flex-1 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 px-3 btn-touch"
              placeholder="How many cement bags did we use this week?"
            />
            <button onClick={() => runAsk(question)} className="btn-touch px-4 rounded-lg bg-amber-600 text-stone-950 font-semibold">
              {asking ? "…" : "Ask"}
            </button>
          </div>
          <div className="text-xs text-stone-500 space-y-1">
            <p>Try: "What issues are open?" · "What's the average attendance this week?" · "What was the last report?"</p>
          </div>
          {askResult && (
            <div className="bg-stone-900 border border-amber-700 rounded-xl p-3 space-y-2">
              <p className="text-lg">{askResult.answer}</p>
              <p className="text-xs text-stone-500 font-mono">{askResult.queryExecuted}</p>
              {askResult.rows.length > 0 && (
                <pre className="text-xs text-stone-400 whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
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
