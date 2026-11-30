import { useState } from "react";
import { DebugEntry } from "../types";

// Per DESIGN.md "Collapsible Debug Console": terminal-dark #0B0D10 container,
// JetBrains Mono text, tighter 8px corners -- visually distinct from the
// rest of the app. Stage colors stay within the single indigo/violet accent
// family (plus amber for validation, which is a genuine warning state) --
// no unrelated hues.
const STAGE_META: Record<DebugEntry["stage"], { label: string; color: string }> = {
  transcript: { label: "1. TRANSCRIPT", color: "text-kaam-primaryLight" },
  extraction: { label: "2. EXTRACTION", color: "text-kaam-confirm" },
  validation: { label: "3. VALIDATION", color: "text-kaam-warning" },
  correction: { label: "4. CORRECTION", color: "text-kaam-primaryLight" },
  final: { label: "5. PERSISTED", color: "text-kaam-confirm" },
  query: { label: "QUERY", color: "text-kaam-primaryLight" },
};

export default function DebugPanel({ entries }: { entries: DebugEntry[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-kaam-primary/30 bg-kaam-debug text-kaam-text font-mono">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 py-3 flex items-center justify-between text-sm uppercase tracking-wider text-kaam-primaryLight btn-touch"
      >
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-kaam-primaryLight shadow-[0_0_6px_1px_rgba(129,140,248,0.8)]" />
          debug://pipeline — {entries.length} event{entries.length === 1 ? "" : "s"}
        </span>
        <span className="text-kaam-textMuted text-xs">{open ? "hide" : "show"}</span>
      </button>
      {open && (
        <div className="max-h-80 overflow-y-auto px-4 pb-4 space-y-2">
          {entries.length === 0 && (
            <p className="text-kaam-textMuted text-sm">// no pipeline activity yet — speak or type a report to see each stage here</p>
          )}
          {entries
            .slice()
            .reverse()
            .map((entry, i) => (
              <div key={i} className="border border-white/10 rounded p-2.5 bg-black/30">
                <div className="flex items-center justify-between font-semibold">
                  <span className={`text-sm ${STAGE_META[entry.stage].color}`}>{STAGE_META[entry.stage].label}</span>
                  <span className="text-kaam-textMuted text-[11px]">{entry.timestamp}</span>
                </div>
                <div className="text-kaam-text text-xs mt-0.5">{entry.label}</div>
                <pre className="text-[11px] text-kaam-textMuted whitespace-pre-wrap break-words mt-1.5 leading-relaxed">
                  {JSON.stringify(entry.data, null, 2)}
                </pre>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
