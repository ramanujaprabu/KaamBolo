import { useState } from "react";
import { DebugEntry } from "../types";

const STAGE_LABEL: Record<DebugEntry["stage"], string> = {
  transcript: "1. Raw transcript",
  extraction: "2. Extraction",
  validation: "3. Validation",
  correction: "4. Correction",
  final: "5. Persisted",
  query: "Ask your site query",
};

export default function DebugPanel({ entries }: { entries: DebugEntry[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-stone-700 bg-stone-900/95 text-stone-100 text-sm">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 py-3 flex items-center justify-between font-mono text-xs uppercase tracking-wide text-amber-400 btn-touch"
      >
        <span>Debug panel (pipeline stages) -- {entries.length} events</span>
        <span>{open ? "▼ hide" : "▲ show"}</span>
      </button>
      {open && (
        <div className="max-h-80 overflow-y-auto px-4 pb-4 space-y-3">
          {entries.length === 0 && <p className="text-stone-400">No pipeline activity yet. Speak or type a report to see each stage here.</p>}
          {entries
            .slice()
            .reverse()
            .map((entry, i) => (
              <div key={i} className="border border-stone-700 rounded-md p-2 bg-stone-950">
                <div className="flex items-center justify-between text-amber-400 font-semibold">
                  <span>{STAGE_LABEL[entry.stage]}</span>
                  <span className="text-stone-500 font-mono">{entry.timestamp}</span>
                </div>
                <div className="text-stone-300">{entry.label}</div>
                <pre className="text-xs text-stone-400 whitespace-pre-wrap break-words mt-1">
                  {JSON.stringify(entry.data, null, 2)}
                </pre>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
