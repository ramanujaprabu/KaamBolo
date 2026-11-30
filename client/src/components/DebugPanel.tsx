import { useState } from "react";
import { DebugEntry } from "../types";

const STAGE_META: Record<DebugEntry["stage"], { label: string; color: string }> = {
  transcript: { label: "1. TRANSCRIPT", color: "text-sky-400" },
  extraction: { label: "2. EXTRACTION", color: "text-amber-400" },
  validation: { label: "3. VALIDATION", color: "text-orange-400" },
  correction: { label: "4. CORRECTION", color: "text-fuchsia-400" },
  final: { label: "5. PERSISTED", color: "text-emerald-400" },
  query: { label: "QUERY", color: "text-violet-400" },
};

export default function DebugPanel({ entries }: { entries: DebugEntry[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-emerald-900/40 bg-black/95 text-stone-100 text-sm font-mono backdrop-blur">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 py-3 flex items-center justify-between text-xs uppercase tracking-wider text-emerald-400 btn-touch"
      >
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_1px_rgba(16,185,129,0.8)]" />
          debug://pipeline — {entries.length} event{entries.length === 1 ? "" : "s"}
        </span>
        <span className="text-stone-500">{open ? "▼ hide" : "▲ show"}</span>
      </button>
      {open && (
        <div className="max-h-80 overflow-y-auto px-4 pb-4 space-y-2">
          {entries.length === 0 && (
            <p className="text-stone-500">// no pipeline activity yet — speak or type a report to see each stage here</p>
          )}
          {entries
            .slice()
            .reverse()
            .map((entry, i) => (
              <div key={i} className="border border-stone-800 rounded-lg p-2.5 bg-stone-950/80">
                <div className="flex items-center justify-between font-semibold">
                  <span className={STAGE_META[entry.stage].color}>{STAGE_META[entry.stage].label}</span>
                  <span className="text-stone-600">{entry.timestamp}</span>
                </div>
                <div className="text-stone-300 text-xs mt-0.5">{entry.label}</div>
                <pre className="text-[11px] text-stone-500 whitespace-pre-wrap break-words mt-1.5 leading-relaxed">
                  {JSON.stringify(entry.data, null, 2)}
                </pre>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
