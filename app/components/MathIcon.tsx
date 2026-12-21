"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/app/lib/session-context";

// Long enough for the animation to be noticed when the API answers instantly.
const MIN_WORKING_MS = 1200;

export function useMathActivity() {
  const { favorites, lastAction, updating } = useSession();
  const [settledAction, setSettledAction] = useState(lastAction);
  const [seenAction, setSeenAction] = useState(lastAction);

  useEffect(() => {
    const timer = setTimeout(() => setSettledAction(lastAction), MIN_WORKING_MS);
    return () => clearTimeout(timer);
  }, [lastAction]);

  const hasNews = favorites.length > 0 && lastAction !== seenAction;
  const working = hasNews && (updating || lastAction !== settledAction);
  const phase: "idle" | "working" | "ready" = working ? "working" : hasNews ? "ready" : "idle";

  return { phase, markSeen: () => setSeenAction(lastAction) };
}

export default function MathIcon() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="shrink-0">
      <circle cx="8" cy="8" r="2.4" />
      <g className="math-orbit">
        <circle cx="8" cy="1.8" r="1.4" />
        <circle cx="13.4" cy="11.1" r="1.4" />
        <circle cx="2.6" cy="11.1" r="1.4" />
      </g>
    </svg>
  );
}
