"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaItem } from "@/app/lib/api";
import MediaCard from "./MediaCard";

type Props = { title: string; items: MediaItem[] };

// Minimum items before we enable the infinite-loop trick.
// Below this threshold the 3 copies fit inside one viewport, making
// duplicates visible side-by-side.
const LOOP_MIN = 10;

export default function CatalogRow({ title, items }: Props) {
  const loop       = items.length >= LOOP_MIN;
  const displayed  = loop ? [...items, ...items, ...items] : items;

  const ref        = useRef<HTMLDivElement>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [canLeft,  setCanLeft]  = useState(false);
  const [canRight, setCanRight] = useState(true);

  // For looping rows: start scrolled to the middle copy.
  useEffect(() => {
    if (!loop) return;
    const el = ref.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth / 3;
  }, [loop]);

  useEffect(() => {
    return () => { if (resetTimer.current) clearTimeout(resetTimer.current); };
  }, []);

  function syncArrows() {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 10);
    setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }

  function slide(dir: "left" | "right") {
    const el = ref.current;
    if (!el) return;
    const slideAmt = el.clientWidth * 0.8;

    if (loop) {
      const oneSetW = el.scrollWidth / 3;
      const target  = el.scrollLeft + (dir === "right" ? slideAmt : -slideAmt);

      // Silently teleport to the middle copy before the smooth scroll
      // so the animation never crosses the boundary.
      if (target >= oneSetW * 2) {
        el.scrollLeft -= oneSetW;
      } else if (target < oneSetW) {
        el.scrollLeft += oneSetW;
      }
    }

    el.scrollBy({ left: dir === "right" ? slideAmt : -slideAmt, behavior: "smooth" });
  }

  function onScroll() {
    if (!loop) {
      syncArrows();
      return;
    }
    // Re-anchor inside the middle copy after scroll settles.
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const oneSetW = el.scrollWidth / 3;
      if (el.scrollLeft < oneSetW) {
        el.scrollLeft += oneSetW;
      } else if (el.scrollLeft >= oneSetW * 2) {
        el.scrollLeft -= oneSetW;
      }
    }, 400);
  }

  if (items.length === 0) return null;

  return (
    <div>
      <h2 className="font-semibold text-white tracking-wide mb-3 lg:mb-4 text-base lg:text-lg">
        {title}
      </h2>

      <div className="relative group/slider">

        {/* Left fade + arrow */}
        <div className={`absolute left-0 inset-y-0 z-10 w-28 flex items-center
            bg-gradient-to-r from-black via-black/80 to-transparent
            transition-opacity duration-200
            ${loop || canLeft ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
          <button
            onClick={() => slide("left")}
            className="ml-2 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25
              backdrop-blur-sm border border-white/10 flex items-center justify-center
              transition-colors duration-150 shrink-0
              opacity-0 group-hover/slider:opacity-100 transition-opacity"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>

        {/* Right fade + arrow */}
        <div className={`absolute right-0 inset-y-0 z-10 w-28 flex items-center justify-end
            bg-gradient-to-l from-black via-black/80 to-transparent
            transition-opacity duration-200
            ${loop || canRight ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
          <button
            onClick={() => slide("right")}
            className="mr-2 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25
              backdrop-blur-sm border border-white/10 flex items-center justify-center
              transition-colors duration-150 shrink-0
              opacity-0 group-hover/slider:opacity-100 transition-opacity"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        {/* Scrollable track */}
        <div
          ref={ref}
          onScroll={onScroll}
          className="flex overflow-x-auto pb-3
            [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]
            gap-2 sm:gap-3 lg:gap-4"
        >
          {displayed.map((item, i) => (
            <MediaCard key={i} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
