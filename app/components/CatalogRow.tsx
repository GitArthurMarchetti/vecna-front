"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MediaItem } from "@/app/lib/api";
import MediaCard from "./MediaCard";

type Props = {
  title: string;
  items: MediaItem[];
  scoreMap?: Record<string, number>;
  reasonMap?: Record<string, string>;
  updating?: boolean;
  animateOnMount?: boolean;
};

const LOOP_MIN = 10;
const MOVE_EASE  = "cubic-bezier(0.2, 0, 0, 1)";
const ENTER_EASE = "cubic-bezier(0.34, 1.4, 0.64, 1)";

export default function CatalogRow({ title, items, scoreMap, reasonMap, updating, animateOnMount }: Props) {
  const loop       = items.length >= LOOP_MIN;
  const displayed  = loop ? [...items, ...items, ...items] : items;

  const ref        = useRef<HTMLDivElement>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [canLeft,  setCanLeft]  = useState(false);
  const [canRight, setCanRight] = useState(true);

  const itemKey    = items.map((i) => i.id).join(",");
  const lastScroll = useRef(0);
  const positions  = useRef<Map<string, number> | null>(null);
  const animations = useRef<Animation[]>([]);

  function setWidth(el: HTMLElement) {
    const cards = el.children as HTMLCollectionOf<HTMLElement>;
    return cards[items.length].offsetLeft - cards[0].offsetLeft;
  }

  // When the list changes, kept cards slide to their new place and new cards pop in.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const before = positions.current;
    const beforeScroll = lastScroll.current;
    if (loop) el.scrollLeft = setWidth(el);
    lastScroll.current = el.scrollLeft;

    const cards = Array.from(el.children) as HTMLElement[];
    const ids = itemKey.split(",");
    const keys = cards.map((_, i) => `${Math.floor(i / ids.length)}-${ids[i % ids.length]}`);
    positions.current = new Map(cards.map((card, i) => [keys[i], card.offsetLeft]));

    if (!before && !animateOnMount) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    animations.current.forEach((a) => a.cancel());
    animations.current = [];
    let order = 0;
    cards.forEach((card, i) => {
      const x = card.offsetLeft - el.scrollLeft;
      if (x < -card.offsetWidth || x > el.clientWidth) return;
      const oldLeft = before?.get(keys[i]);
      const dx = oldLeft === undefined ? null : oldLeft - beforeScroll - x;
      if (dx !== null && Math.abs(dx) < el.clientWidth) {
        if (Math.abs(dx) > 1) {
          animations.current.push(card.animate(
            [{ transform: `translateX(${dx}px)` }, { transform: "none" }],
            { duration: 550, easing: MOVE_EASE },
          ));
        }
        return;
      }
      animations.current.push(card.animate(
        [{ opacity: 0, transform: "translateY(18px) scale(0.8)" }, { opacity: 1, transform: "none" }],
        { duration: 480, delay: order++ * 60, easing: ENTER_EASE, fill: "backwards" },
      ));
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemKey, loop]);

  useEffect(() => {
    const el = ref.current;
    if (loop || !el) return;
    const observer = new ResizeObserver(syncArrows);
    observer.observe(el);
    return () => observer.disconnect();
  }, [itemKey, loop]);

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
      const oneSetW = setWidth(el);
      const target  = el.scrollLeft + (dir === "right" ? slideAmt : -slideAmt);
      if (target >= oneSetW * 2) {
        el.scrollLeft -= oneSetW;
      } else if (target < oneSetW) {
        el.scrollLeft += oneSetW;
      }
    }

    el.scrollBy({ left: dir === "right" ? slideAmt : -slideAmt, behavior: "smooth" });
  }

  function onScroll() {
    if (ref.current) lastScroll.current = ref.current.scrollLeft;
    if (!loop) {
      syncArrows();
      return;
    }
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const oneSetW = setWidth(el);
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
      <h2 className="font-semibold text-white tracking-wide mb-3 lg:mb-4 text-base lg:text-lg flex items-center gap-2.5">
        {title}
        {updating && (
          <span aria-hidden className="w-3 h-3 rounded-full border-2 border-violet-400/30 border-t-violet-400 animate-spin" />
        )}
      </h2>

      <div className="relative group/slider">

        {/* Left fade + arrow */}
        <div className={`absolute -left-4 inset-y-6 z-10 w-32 flex items-center
            bg-gradient-to-r from-black via-black/80 to-transparent
            transition-opacity duration-200
            ${loop || canLeft ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
          <button
            onClick={() => slide("left")}
            className="ml-6 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25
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
        <div className={`absolute -right-4 inset-y-6 z-10 w-32 flex items-center justify-end
            bg-gradient-to-l from-black via-black/80 to-transparent
            transition-opacity duration-200
            ${loop || canRight ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
          <button
            onClick={() => slide("right")}
            className="mr-6 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25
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
          className={`flex overflow-x-auto px-4 -mx-4 py-6 -mt-6 -mb-3 ${updating ? "row-updating" : ""}
            [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]
            gap-2 sm:gap-3 lg:gap-4`}
        >
          {displayed.map((item, i) => (
            <MediaCard
              key={`${Math.floor(i / items.length)}-${item.id}`}
              item={item}
              matchScore={scoreMap?.[item.id]}
              matchReason={reasonMap?.[item.id]}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
