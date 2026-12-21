"use client";

import { createPortal } from "react-dom";
import { Fragment, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { getFeatured, getVectorSpace, type MediaItem, type VectorSpaceItem, type VectorSpaceResponse } from "@/app/lib/api";
import { pickSeeds } from "@/app/lib/catalog";
import { useSession } from "@/app/lib/session-context";

function Step({ number, title, text, children }: {
  number: number; title: string; text: string; children: ReactNode;
}) {
  return (
    <section>
      <h3 className="text-base font-semibold text-white">
        <span className="text-violet-400 mr-2">{number}</span>{title}
      </h3>
      <p className="text-sm text-zinc-400 mt-1 leading-relaxed">{text}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Bar({ value }: { value: number }) {
  return (
    <div className="h-1 bg-white/10 rounded-full overflow-hidden">
      <div className="h-full bg-violet-400 rounded-full transition-[width] duration-300"
        style={{ width: `${value * 100}%` }} />
    </div>
  );
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

// ─── 1. Taste ─────────────────────────────────────────────────────────────────

function Taste({ favorites, userRatings }: { favorites: MediaItem[]; userRatings: Record<string, number> }) {
  // Same rule as the API: unrated favorites count as 4 stars and weight grows with the cube.
  const weighted = pickSeeds(favorites, userRatings)
    .map((film) => ({ film, stars: userRatings[film.id], weight: ((userRatings[film.id] ?? 4) / 3) ** 3 }))
    .sort((a, b) => b.weight - a.weight);
  const total = weighted.reduce((sum, { weight }) => sum + weight, 0);

  return (
    <ul className="space-y-4">
      {weighted.map(({ film, stars, weight }) => (
        <li key={film.id}>
          <div className="flex items-baseline gap-3 text-sm mb-2">
            <span className="text-white truncate">{film.title}</span>
            {stars && <span className="text-zinc-400 shrink-0">{stars}★</span>}
            <span className="text-zinc-400 tabular-nums ml-auto">{percent(weight / total)}</span>
          </div>
          <Bar value={weight / total} />
        </li>
      ))}
      {favorites.length > weighted.length && (
        <li className="text-sm text-zinc-400">Only your {weighted.length} highest-rated films count.</li>
      )}
    </ul>
  );
}

// ─── 2. Closest films ─────────────────────────────────────────────────────────

const MAP_SIZE = 400;
const MAP_CENTER = MAP_SIZE / 2;
const INNER_RADIUS = 78;
const OUTER_RADIUS = 180;
const MAP_FILMS = 24;
const TOP_FILMS = 5;

type MapPoint = { item: VectorSpaceItem; rank: number; x: number; y: number };

// Distance from the center is the real similarity. The direction comes from the PCA projection,
// evenly spread so that points never overlap.
function placeFilms(seed: VectorSpaceItem, items: VectorSpaceItem[]): MapPoint[] {
  const closest = items
    .filter((item) => item.similarity != null)
    .sort((a, b) => (b.similarity ?? 0) - (a.similarity ?? 0))
    .slice(0, MAP_FILMS);
  const best = closest[0]?.similarity ?? 1;
  const range = best - (closest.at(-1)?.similarity ?? 0) || 1;
  const direction = (item: VectorSpaceItem) =>
    Math.atan2(item.projY - seed.projY, item.projX - seed.projX);
  const byDirection = [...closest].sort((a, b) => direction(a) - direction(b));

  return closest.map((item, index) => {
    const angle = (byDirection.indexOf(item) / closest.length) * 2 * Math.PI;
    const radius = INNER_RADIUS + ((best - (item.similarity ?? 0)) / range) * (OUTER_RADIUS - INNER_RADIUS);
    return {
      item,
      rank: index + 1,
      x: MAP_CENTER + Math.cos(angle) * radius,
      y: MAP_CENTER - Math.sin(angle) * radius,
    };
  });
}

const COMMON_WORDS = new Set(["with", "that", "this", "from", "part", "volume", "film", "movie"]);

// Same rule as the API: only words of 4 letters or more link two titles.
function sharedTitleWords(a: string, b: string): string[] {
  const words = (title: string) => title.replace(/[^a-z0-9 ]/gi, " ").split(/\s+/)
    .filter((word) => word.length >= 4 && !COMMON_WORDS.has(word.toLowerCase()));
  const other = new Set(words(b).map((word) => word.toLowerCase()));
  return [...new Set(words(a))].filter((word) => other.has(word.toLowerCase()));
}

function Key({ children }: { children: ReactNode }) {
  return <strong className="font-medium text-violet-400">{children}</strong>;
}

function KeyList({ words }: { words: string[] }) {
  return words.map((word, index) => (
    <Fragment key={word}>
      {index > 0 && (index === words.length - 1 ? " and " : ", ")}
      <Key>{word}</Key>
    </Fragment>
  ));
}

function MatchReason({ seed, item, favoriteIds }: {
  seed: VectorSpaceItem; item: VectorSpaceItem; favoriteIds: Set<string>;
}) {
  const genres = item.genres.filter((genre) => seed.genres.includes(genre));
  const words = sharedTitleWords(item.title, seed.title);
  const suggested = favoriteIds.has(seed.id) && !favoriteIds.has(item.id) && genres.length > 0;

  return (
    <p>
      <Key>{item.title}</Key>{" "}
      {suggested ? "matches your taste because you saved" : "is close to"}{" "}
      <Key>{seed.title}</Key>. Their stories are <Key>{percent(item.similarity ?? 0)}</Key> alike.{" "}
      {genres.length > 0
        ? <>They share <KeyList words={genres} />. </>
        : "But they share no genre, so Vecna rarely suggests it. "}
      {words.length > 0 && <>Both titles include <KeyList words={words} />. </>}
      {!!item.rating && <>It is rated <Key>{item.rating.toFixed(1)}</Key> out of 10.</>}
      {favoriteIds.has(item.id) && " You already saved it."}
    </p>
  );
}

function ClosestFilms({ seed, items, favoriteIds }: {
  seed: VectorSpaceItem; items: VectorSpaceItem[]; favoriteIds: Set<string>;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const points = placeFilms(seed, items);
  const selected = points.find(({ item }) => item.id === selectedId);
  const active = points.find(({ item }) => item.id === hoveredId) ?? selected;
  const toggle = (id: string) => setSelectedId((current) => (current === id ? null : id));

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`} className="block w-full" role="group"
          aria-label={`Films around ${seed.title}`}>
          <circle cx={MAP_CENTER} cy={MAP_CENTER} r={OUTER_RADIUS} className="fill-white/[0.03]" />
          {active && (
            <line x1={MAP_CENTER} y1={MAP_CENTER} x2={active.x} y2={active.y} className="stroke-violet-400/60" />
          )}
          <circle cx={MAP_CENTER} cy={MAP_CENTER} r={9} className="fill-white" />
          <text x={MAP_CENTER} y={MAP_CENTER + 28} textAnchor="middle" fontSize={13} className="fill-white font-medium">
            {seed.title.length > 20 ? `${seed.title.slice(0, 19).trimEnd()}…` : seed.title}
          </text>
          {points.map(({ item, rank, x, y }) => {
            const top = rank <= TOP_FILMS;
            return (
              <g key={item.id} data-film={rank} role="button" tabIndex={0}
                aria-label={item.title} aria-pressed={item.id === selectedId}
                className="group cursor-pointer outline-none"
                onClick={() => toggle(item.id)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  toggle(item.id);
                }}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setHoveredId(item.id); }}
                onPointerLeave={() => setHoveredId(null)}>
                <circle cx={x} cy={y} r={14} fill="transparent" strokeWidth={1.5}
                  className={item.id === selectedId ? "stroke-white" : "group-focus-visible:stroke-white/60"} />
                <circle cx={x} cy={y} r={top ? 10 : 4}
                  className={top ? "fill-violet-400" : item.id === active?.item.id ? "fill-white" : "fill-zinc-600"} />
                {top && (
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={11} className="fill-black font-semibold">{rank}</text>
                )}
              </g>
            );
          })}
        </svg>
        {active && (
          <p className="absolute z-10 pointer-events-none -translate-x-1/2 -translate-y-full max-w-48 truncate rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs text-white"
            style={{
              left: `${Math.min(76, Math.max(24, (active.x / MAP_SIZE) * 100))}%`,
              top: `calc(${(active.y / MAP_SIZE) * 100}% - 16px)`,
            }}>
            {active.item.title}
          </p>
        )}
      </div>

      <div aria-live="polite" className="mt-5 min-h-30 sm:min-h-24 text-sm leading-relaxed text-white">
        {selected
          ? <MatchReason seed={seed} item={selected.item} favoriteIds={favoriteIds} />
          : <p className="text-center text-zinc-400">Select a film to see why it is here.</p>}
      </div>

      <ol className="mt-4">
        {points.slice(0, TOP_FILMS).map(({ item, rank }) => (
          <li key={item.id}>
            <button onClick={() => toggle(item.id)} aria-pressed={item.id === selectedId}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") setHoveredId(item.id); }}
              onPointerLeave={() => setHoveredId(null)}
              className="flex w-full items-baseline gap-3 py-2 text-left text-sm">
              <span className="text-violet-400 font-semibold tabular-nums">{rank}</span>
              <span className="text-white truncate">{item.title}</span>
              <span className="text-zinc-400 tabular-nums ml-auto">{percent(item.similarity ?? 0)}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ─── 3. Picks ───────────────────────────────────────────────────────────────

// Fixed in the API (RecommendationService.sessionRecommend). w1 and w2 split the rest.
const GENRE_WEIGHT = 0.35;
const TITLE_WEIGHT = 0.15;

function Ranking({ w1, w2, onChange }: { w1: number; w2: number; onChange: (w2: number) => void }) {
  const adjustable = 1 - GENRE_WEIGHT - TITLE_WEIGHT;
  const storyWeight = adjustable * (w1 / (w1 + w2 || 1));
  const signals = [
    { label: "Story",  text: "The plot is like the films you saved",    weight: storyWeight },
    { label: "Genre",  text: "It shares your favorite genres",          weight: GENRE_WEIGHT },
    { label: "Title",  text: "It is a sequel or from the same series",  weight: TITLE_WEIGHT },
    { label: "Rating", text: "Other people rated it highly",            weight: adjustable - storyWeight },
  ];

  return (
    <div>
      <ul className="space-y-4">
        {signals.map(({ label, text, weight }) => (
          <li key={label}>
            <div className="flex items-baseline gap-3 text-sm mb-2">
              <span className="text-white">{label}</span>
              <span className="text-zinc-400 truncate">{text}</span>
              <span className="text-zinc-400 tabular-nums ml-auto">{percent(weight)}</span>
            </div>
            <Bar value={weight} />
          </li>
        ))}
      </ul>

      <label className="block mt-8">
        <span className="text-sm text-white">What matters more to you?</span>
        <input type="range" min={0} max={1} step={0.1} value={w2}
          aria-valuetext={`Story ${percent(storyWeight)}, rating ${percent(adjustable - storyWeight)}`}
          onChange={(e) => onChange(Number(e.target.value))}
          className="block w-full mt-3 accent-violet-400" />
        <span className="flex justify-between text-sm text-zinc-400 mt-1.5">
          <span>Similar story</span><span>Higher rating</span>
        </span>
      </label>
    </div>
  );
}

function Formula() {
  return (
    <details className="text-sm text-zinc-400 leading-relaxed">
      <summary className="cursor-pointer text-zinc-300 hover:text-white transition-colors">See the math</summary>
      <div className="mt-3 space-y-3">
        <p>
          An AI model turns each film&apos;s genres and plot into a list of 384 numbers, called a vector.
          Films with similar stories get vectors that point the same way.
        </p>
        <p className="text-white">similarity = (A · B) / (|A| × |B|)</p>
        <p>
          A and B are the vectors of two films. The closer the result is to 100%, the more alike they are.
        </p>
      </div>
    </details>
  );
}

// ─── Loading & Retry ──────────────────────────────────────────────────────────

const RETRY_DELAY_MS = 5000;
const MAX_ATTEMPTS = 12;
const SLOW_AFTER_MS = 7000;
const FEATURED = "featured";

// The API sleeps when idle and takes about a minute to wake, so one failure is not final.
async function loadWithRetry<T>(load: () => Promise<T | null>, signal: AbortSignal): Promise<T | null> {
  for (let attempt = 1; !signal.aborted; attempt++) {
    const result = await load();
    if (result || attempt === MAX_ATTEMPTS) return result;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  }
  return null;
}

function MapPlaceholder({ active, failed, onRetry }: { active: boolean; failed: boolean; onRetry: () => void }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active || failed) return;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, failed]);

  return (
    <div role="status" className="relative w-full aspect-square">
      <div className={`absolute inset-0 bg-white/[0.03] rounded-2xl ${failed ? "" : "animate-pulse"}`} />
      {(failed || slow) && (
        <div className="relative h-full flex flex-col items-center justify-center text-center px-6">
          <p className="text-sm font-semibold text-white">
            {failed ? "Couldn\u2019t load the chart" : "Waking up the server\u2026"}
          </p>
          <p className="text-sm text-zinc-400 mt-1.5 max-w-xs leading-relaxed">
            {failed
              ? "The recommendation API isn\u2019t responding right now."
              : "The API sleeps when nobody is using it. This can take about a minute."}
          </p>
          {failed && (
            <button onClick={onRetry}
              className="mt-4 text-sm px-4 py-2 rounded-full border border-violet-500 text-violet-300 bg-violet-500/10 hover:bg-violet-500/20 transition-colors">
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Drawer ───────────────────────────────────────────────────────────────────

type Props = { open: boolean; onClose: () => void };

export default function MathView({ open, onClose }: Props) {
  const { favorites, userRatings, w1, w2, setW1, setW2 } = useSession();
  const [selectedSeedId, setSelectedSeedId]  = useState<string | null>(null);
  const [autoSeedId, setAutoSeedId]          = useState<string | null>(null);
  const [space, setSpace]                    = useState<VectorSpaceResponse | null>(null);
  const [loadedFor, setLoadedFor]            = useState<string | null>(null);
  const [failedFor, setFailedFor]            = useState<string | null>(null);

  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  const featuredFailed = failedFor === FEATURED;

  useEffect(() => {
    if (autoSeedId || featuredFailed) return;
    const controller = new AbortController();
    loadWithRetry(async () => (await getFeatured())[0] ?? null, controller.signal).then((item) => {
      if (controller.signal.aborted) return;
      if (item) setAutoSeedId(item.id);
      else setFailedFor(FEATURED);
    });
    return () => controller.abort();
  }, [autoSeedId, featuredFailed]);

  const favSeedId = favorites.some((f) => f.id === selectedSeedId)
    ? selectedSeedId
    : favorites[0]?.id ?? null;
  const seedId = favSeedId ?? autoSeedId;

  const loading = !!seedId && loadedFor !== seedId;
  const failed = failedFor === (seedId ?? FEATURED);

  useEffect(() => {
    if (!seedId || !open) return;
    if (loadedFor === seedId || failed) return;
    const controller = new AbortController();
    loadWithRetry(() => getVectorSpace(seedId, MAP_FILMS), controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      if (!res) {
        setFailedFor(seedId);
        return;
      }
      setSpace(res);
      setLoadedFor(seedId);
    });
    return () => controller.abort();
  }, [seedId, open, loadedFor, failed]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-[60] bg-black/75 transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      <div role="dialog" aria-label="Math View" inert={!open}
        className={`fixed top-0 right-0 z-[70] h-dvh w-full max-w-lg bg-zinc-950 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}>
        <div className="flex items-center justify-between px-6 sm:px-10 pt-8 pb-6 shrink-0">
          <h2 className="text-xl font-semibold text-white">How Vecna picks films</h2>
          <button onClick={onClose} aria-label="Close"
            className="p-2 -mr-2 text-zinc-400 hover:text-white transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 sm:px-10 pb-12 space-y-14">
          <Step number={1} title="Your taste"
            text={favorites.length > 0
              ? "How much each film you saved counts. More stars, more weight."
              : "Save or rate a film, and it will show up here."}>
            {favorites.length > 0 && <Taste favorites={favorites} userRatings={userRatings} />}
          </Step>

          <Step number={2} title="Closest films"
            text="Vecna compares the stories. The closer to the center, the more alike they are.">
            {favorites.length > 1 && (
              <label className="flex items-center gap-3 text-sm text-zinc-400 mb-5">
                <span className="shrink-0">Compare with</span>
                <select value={seedId ?? ""}
                  onChange={(e) => { setSelectedSeedId(e.target.value); setLoadedFor(null); setFailedFor(null); }}
                  className="min-w-0 flex-1 truncate rounded-lg bg-zinc-800 px-3 py-2 text-white">
                  {favorites.map((film) => <option key={film.id} value={film.id}>{film.title}</option>)}
                </select>
              </label>
            )}
            {loading || !space ? (
              <MapPlaceholder active={open} failed={failed} onRetry={() => setFailedFor(null)} />
            ) : (
              <ClosestFilms key={space.seed.id} seed={space.seed} items={space.items}
                favoriteIds={new Set(favorites.map((film) => film.id))} />
            )}
          </Step>

          <Step number={3} title="Final picks" text="Four signals decide which films Vecna suggests.">
            <Ranking w1={w1} w2={w2} onChange={(value) => {
              setW2(value);
              setW1(Math.round((1 - value) * 10) / 10);
            }} />
          </Step>

          <Formula />
        </div>
      </div>
    </>,
    document.body
  );
}
