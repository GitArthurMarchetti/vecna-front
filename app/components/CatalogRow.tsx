"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaItem } from "@/app/lib/api";
import MediaCard from "./MediaCard";

type Props = { title: string; items: MediaItem[] };

const FRICTION = 0.92;    // deceleration per frame — lower = stops faster
const VEL_SCALE = 12;     // multiplier on release velocity

export default function CatalogRow({ title, items }: Props) {
  const ref        = useRef<HTMLDivElement>(null);
  const isDown     = useRef(false);
  const startX     = useRef(0);
  const scrollOrigin = useRef(0);
  const hasDragged = useRef(false);
  const lastX      = useRef(0);
  const lastTime   = useRef(0);
  const velocity   = useRef(0);
  const raf        = useRef<number>(0);

  const [canLeft,  setCanLeft]  = useState(false);
  const [canRight, setCanRight] = useState(true);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function syncArrows() {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 10);
    setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }

  function slide(dir: "left" | "right") {
    cancelAnimationFrame(raf.current);
    ref.current?.scrollBy({
      left: dir === "right" ? ref.current.clientWidth * 0.8 : -ref.current.clientWidth * 0.8,
      behavior: "smooth",
    });
  }

  function onMouseDown(e: React.MouseEvent) {
    cancelAnimationFrame(raf.current);
    isDown.current    = true;
    hasDragged.current = false;
    startX.current    = e.pageX;
    scrollOrigin.current = ref.current!.scrollLeft;
    lastX.current     = e.pageX;
    lastTime.current  = Date.now();
    velocity.current  = 0;
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!isDown.current) return;
    const now   = Date.now();
    const dt    = now - lastTime.current || 1;
    velocity.current  = (e.pageX - lastX.current) / dt;
    lastX.current    = e.pageX;
    lastTime.current = now;

    const delta = startX.current - e.pageX;
    if (Math.abs(delta) > 5) hasDragged.current = true;
    ref.current!.scrollLeft = scrollOrigin.current + delta;
  }

  function onRelease() {
    if (!isDown.current) return;
    isDown.current = false;

    let vel = -velocity.current * VEL_SCALE;

    function step() {
      const el = ref.current;
      if (!el) return;
      vel *= FRICTION;
      el.scrollLeft += vel;
      syncArrows();
      if (Math.abs(vel) > 0.4) raf.current = requestAnimationFrame(step);
    }

    raf.current = requestAnimationFrame(step);
  }

  function onContainerClick(e: React.MouseEvent) {
    if (hasDragged.current) e.stopPropagation();
  }

  if (items.length === 0) return null;

  return (
    <div>
      <h2 className="font-semibold text-white tracking-wide mb-3 lg:mb-4 text-base lg:text-lg">
        {title}
      </h2>

      <div className="relative group/slider">
        {/* Left arrow */}
        {canLeft && (
          <div className="absolute left-0 inset-y-0 z-10 w-16 flex items-center
              bg-gradient-to-r from-black to-transparent
              opacity-0 group-hover/slider:opacity-100 transition-opacity duration-200 pointer-events-none">
            <button
              onClick={() => slide("left")}
              className="pointer-events-auto ml-1 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20
                backdrop-blur-sm border border-white/10 flex items-center justify-center transition-colors duration-200"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          </div>
        )}

        {/* Right arrow */}
        {canRight && (
          <div className="absolute right-0 inset-y-0 z-10 w-16 flex items-center justify-end
              bg-gradient-to-l from-black to-transparent
              opacity-0 group-hover/slider:opacity-100 transition-opacity duration-200 pointer-events-none">
            <button
              onClick={() => slide("right")}
              className="pointer-events-auto mr-1 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20
                backdrop-blur-sm border border-white/10 flex items-center justify-center transition-colors duration-200"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        )}

        {/* Scrollable track */}
        <div
          ref={ref}
          onScroll={syncArrows}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onRelease}
          onMouseLeave={onRelease}
          onClick={onContainerClick}
          className="flex overflow-x-auto select-none cursor-grab active:cursor-grabbing pb-3
            [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]
            gap-2 sm:gap-3 lg:gap-4"
        >
          {items.map((item) => (
            <MediaCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
