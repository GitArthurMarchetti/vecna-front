"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

export type UpdateResult = { key: string; ok: boolean; newCount: number };

type Props = { action: string; updating: boolean; result: UpdateResult | null };

function resultText({ ok, newCount }: UpdateResult): string {
  if (!ok) return "Couldn\u2019t update your recommendations";
  if (newCount === 0) return "Recommendations updated";
  return `Recommendations updated · ${newCount} new ${newCount === 1 ? "pick" : "picks"}`;
}

export default function RecommendationStatus({ action, updating, result }: Props) {
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  if (!mounted) return null;

  return createPortal(
    <div role="status" className="fixed inset-x-0 bottom-6 z-[1100] flex justify-center px-4 pointer-events-none">
      {(updating || result) && (
        <div key={updating ? "updating" : result!.key}
          className={`flex items-center gap-3 max-w-full rounded-full border border-violet-500/30 bg-zinc-950/95
            px-5 py-3 text-sm shadow-2xl shadow-violet-950/60 ${updating ? "status-in" : "status-in-out"}`}>
          {updating
            ? <span aria-hidden className="w-3.5 h-3.5 shrink-0 rounded-full border-2 border-violet-400/30 border-t-violet-400 animate-spin" />
            : <span aria-hidden className="text-violet-400 leading-none">{result!.ok ? "✦" : "!"}</span>}
          {updating && <span className="min-w-0 truncate text-zinc-400">{action}</span>}
          <span className="shrink-0 text-white">
            {updating ? "Updating recommendations…" : resultText(result!)}
          </span>
        </div>
      )}
    </div>,
    document.body
  );
}
