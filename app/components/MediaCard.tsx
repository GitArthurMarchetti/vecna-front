"use client";

import { type MediaItem } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import SaveHeart from "./SaveHeart";

function fallbackGradient(title: string | null | undefined): string {
  const hue = (title ?? "").split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return `linear-gradient(160deg, hsl(${hue},40%,14%) 0%, #000 100%)`;
}

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const [pops, setPops]   = useState(0);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={(e) => { e.stopPropagation(); setPops(pops + 1); onChange(n === value ? 0 : n); }}
          aria-label={`Rate ${n} ${n === 1 ? "star" : "stars"}`}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          className="text-base sm:text-lg leading-none"
        >
          <span
            key={pops}
            className={`inline-block ${(hover || value) >= n ? "text-violet-400" : "text-zinc-600"} ${pops > 0 && n <= value ? "star-pop" : ""}`}
            style={{ animationDelay: `${(n - 1) * 60}ms` }}
          >★</span>
        </button>
      ))}
    </div>
  );
}

// ─── Expanded card ────────────────────────────────────────────────────────────

const EXPAND_W   = 1.45;   // wider than original
const OPEN_MS    = 220;    // enter transition duration
const CLOSE_MS   = 180;    // exit transition duration
const OPEN_EASE  = "cubic-bezier(0.2, 0, 0, 1)";
const CLOSE_EASE = "cubic-bezier(0.4, 0, 1, 1)";

type ExpandedProps = {
  item: MediaItem;
  rect: DOMRect;
  exiting: boolean;
  imgError: boolean;
  setImgError: (v: boolean) => void;
  favorited: boolean;
  onToggleFavorite: () => void;
  onEnter: () => void;
  onLeave: () => void;
  matchScore?: number;
  matchReason?: string;
};

function ExpandedCard({
  item, rect, exiting,
  imgError, setImgError,
  favorited, onToggleFavorite,
  onEnter, onLeave,
  matchScore, matchReason,
}: ExpandedProps) {
  const [entered, setEntered] = useState(false);
  const { getUserRating, rateItem } = useSession();

  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const active     = entered && !exiting;
  const expandedW  = Math.round(rect.width * EXPAND_W);
  const imgH       = Math.round(rect.height * 0.58);
  const vpW        = typeof window !== "undefined" ? window.innerWidth  : 1200;
  const vpH        = typeof window !== "undefined" ? window.innerHeight : 800;
  const rawL       = rect.left - (expandedW - rect.width) / 2;
  const left       = Math.min(Math.max(rawL, 8), vpW - expandedW - 8);
  const top        = Math.min(Math.max(rect.top - 12, 8), vpH - imgH - 160);

  return (
    <div
      data-expanded-card={favorited ? "favorite" : ""}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{
        position:      "fixed",
        left,
        top,
        width:         expandedW,
        zIndex:        1000,
        transformOrigin: "top center",
        opacity:       active ? 1 : 0,
        transform:     active ? "scale(1) translateY(0px)" : "scale(0.96) translateY(5px)",
        transition:    active
          ? `opacity ${OPEN_MS}ms ease, transform ${OPEN_MS}ms ${OPEN_EASE}`
          : `opacity ${CLOSE_MS}ms ease, transform ${CLOSE_MS}ms ${CLOSE_EASE}`,
        pointerEvents: exiting ? "none" : "auto",
      }}
      className={`rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 ${favorited ? "favorite-glow" : "shadow-2xl shadow-black"}`}
    >
      {/* Image — shorter than original card */}
      <div
        className="relative w-full"
        style={{
          height: imgH,
          background: !item.posterUrl || imgError ? fallbackGradient(item.title) : undefined,
        }}
      >
        {item.posterUrl && !imgError && (
          <Image
            src={item.posterUrl}
            alt={item.title}
            fill
            unoptimized
            className="object-cover object-top"
            onError={() => setImgError(true)}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />
        {matchScore != null && (
          <span className="absolute top-2 left-2 text-[10px] font-bold text-white
            bg-violet-600/90 backdrop-blur-sm rounded-full px-2 py-0.5 leading-tight">
            {Math.round(matchScore * 100)}% match
          </span>
        )}
        {item.rating && (
          <span className="absolute top-2 right-2 text-xs font-semibold text-violet-400 drop-shadow">
            ★ {item.rating.toFixed(1)}
          </span>
        )}
      </div>

      {/* Info */}
      <div className="px-4 pt-3 pb-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <p className="font-bold text-white text-sm leading-snug">{item.title}</p>
          {item.releaseYear && (
            <span className="text-[11px] text-zinc-500 shrink-0 mt-0.5">{item.releaseYear}</span>
          )}
        </div>

        {item.genres.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.genres.slice(0, 3).map((g) => (
              <span key={g} className="text-[10px] text-zinc-500 border border-zinc-700/60 rounded-full px-2 py-0.5">
                {g}
              </span>
            ))}
          </div>
        )}

        {item.summary ? (
          <p className="text-zinc-400 text-xs leading-relaxed line-clamp-3">{item.summary}</p>
        ) : (
          <p className="text-zinc-600 text-xs italic">No description available.</p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
            className="flex items-center gap-1.5 text-xs transition-colors duration-150"
            style={{ color: favorited ? "#a78bfa" : "#71717a" }}
          >
            <SaveHeart favorited={favorited} />
            {favorited ? "Saved" : "Save"}
          </button>
          <StarRating value={getUserRating(item.id)} onChange={(n) => rateItem(item, n)} />
        </div>

        {matchReason && (
          <p className="text-[10px] text-violet-400/70 flex items-center gap-1 pt-0.5">
            <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24"
              fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            Because you liked <span className="text-violet-400 font-medium truncate max-w-[110px]">{matchReason}</span>
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Card in the catalog row ──────────────────────────────────────────────────

export default function MediaCard({
  item,
  matchScore,
  matchReason,
}: {
  item: MediaItem;
  matchScore?: number;
  matchReason?: string;
}) {
  const { isFavorited, toggleFavorite } = useSession();
  const [imgError, setImgError] = useState(false);
  const [open, setOpen]         = useState(false);
  const [exiting, setExiting]   = useState(false);
  const [cardRect, setCardRect] = useState<DOMRect | null>(null);
  const cardRef                 = useRef<HTMLDivElement>(null);
  const openTimer               = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer              = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimer               = useRef<ReturnType<typeof setTimeout> | null>(null);
  const favorited               = isFavorited(item.id);

  function clearAll() {
    if (openTimer.current)  clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (exitTimer.current)  clearTimeout(exitTimer.current);
  }

  // Start closing: play exit animation, then unmount
  function startClose() {
    clearAll();
    setExiting(true);
    exitTimer.current = setTimeout(() => {
      setOpen(false);
      setExiting(false);
    }, CLOSE_MS + 20);
  }

  function closeNow() {
    clearAll();
    setOpen(false);
    setExiting(false);
  }

  // Close on page scroll (fixed card would drift). A scroll that leaves the card in place
  // is the browser compensating for the My Favorites row being inserted above.
  useEffect(() => {
    if (!open) return;
    const handler = () => {
      const top = cardRef.current?.getBoundingClientRect().top;
      if (top === undefined || !cardRect || Math.abs(top - cardRect.top) > 8) closeNow();
    };
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, [open, cardRect]); // eslint-disable-line react-hooks/exhaustive-deps

  function onCardEnter() {
    clearAll();
    if (!open) {
      // Intentional delay — avoids flicker during fast mouse sweeps
      openTimer.current = setTimeout(() => {
        if (!cardRef.current) return;
        setCardRect(cardRef.current.getBoundingClientRect());
        setExiting(false);
        setOpen(true);
      }, 220);
    }
  }

  function onCardLeave() {
    clearAll();
    // Small grace period so mouse can reach the expanded card
    closeTimer.current = setTimeout(startClose, 80);
  }

  // Original card is invisible while expanded card is shown (keeps its space)
  const cardVisible = !open || exiting;

  return (
    <>
      <div
        ref={cardRef}
        onMouseEnter={onCardEnter}
        onMouseLeave={onCardLeave}
        style={{
          opacity:    cardVisible ? 1 : 0,
          transition: cardVisible
            ? `opacity ${CLOSE_MS}ms ease`
            : `opacity ${OPEN_MS}ms ease`,
        }}
        className="relative flex-shrink-0 cursor-pointer w-32 sm:w-40 md:w-48 lg:w-56"
      >
        <div
          className={`relative w-full rounded-xl overflow-hidden h-48 sm:h-56 md:h-72 lg:h-80 transition-shadow duration-500 ${favorited ? "favorite-glow" : ""}`}
          style={!item.posterUrl || imgError ? { background: fallbackGradient(item.title) } : undefined}
        >
          {item.posterUrl && !imgError && (
            <Image
              src={item.posterUrl}
              alt={item.title}
              fill
              unoptimized
              className="object-cover object-center"
              onError={() => setImgError(true)}
            />
          )}
          {matchScore != null && (
            <span className="absolute top-1.5 left-1.5 text-[9px] font-bold text-white
              bg-violet-600/90 backdrop-blur-sm rounded-full px-1.5 py-0.5 leading-tight">
              {Math.round(matchScore * 100)}%
            </span>
          )}
          {/* Type badge — only permanent indicator */}
          <span className="absolute bottom-2 left-2 flex items-center gap-1 text-[10px] font-medium text-white/70
            bg-black/50 backdrop-blur-sm rounded-full px-2 py-0.5">
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="15" rx="2" /><polyline points="17 2 12 7 7 2" />
              </svg>
              Movie
            </>
          </span>
        </div>
      </div>

      {open && cardRect && typeof document !== "undefined" &&
        createPortal(
          <ExpandedCard
            item={item}
            rect={cardRect}
            exiting={exiting}
            imgError={imgError}
            setImgError={setImgError}
            favorited={favorited}
            onToggleFavorite={() => toggleFavorite(item)}
            onEnter={clearAll}
            onLeave={startClose}
            matchScore={matchScore}
            matchReason={matchReason}
          />,
          document.body
        )
      }
    </>
  );
}
