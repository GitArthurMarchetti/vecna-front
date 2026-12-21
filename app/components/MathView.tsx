"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getFeatured, getVectorSpace, type MediaItem, type VectorSpaceItem, type VectorSpaceResponse } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";

// ─── Cartesian Plane ──────────────────────────────────────────────────────────

const PAD = { top: 48, right: 48, bottom: 48, left: 52 };
const GRID_DIVS = 8;

type Tooltip = { x: number; y: number; item: VectorSpaceItem; isSeed: boolean };

function CartesianPlane({
  seed,
  items,
  favoriteIds,
}: {
  seed: VectorSpaceItem;
  items: VectorSpaceItem[];
  favoriteIds: Set<string>;
}) {
  const wrapRef    = useRef<HTMLDivElement>(null);
  const svgRef     = useRef<SVGSVGElement>(null);
  const [width, setWidth]     = useState(560);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const [tf, setTf]           = useState({ scale: 1, tx: 0, ty: 0 });
  const [dragging, setDragging] = useState(false);
  const isDragging  = useRef(false);
  const dragStart   = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
      setTf((prev) => {
        const s = Math.max(1, Math.min(10, prev.scale * factor));
        return { scale: s, tx: mx - (mx - prev.tx) * (s / prev.scale), ty: my - (my - prev.ty) * (s / prev.scale) };
      });
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, []);

  const height = Math.min(Math.round(width * 0.9), 520);
  const innerW = width  - PAD.left - PAD.right;
  const innerH = height - PAD.top  - PAD.bottom;

  const all   = [seed, ...items];
  const rawXs = all.map((i) => i.projX);
  const rawYs = all.map((i) => i.projY);
  const dMinX = Math.min(...rawXs), dMaxX = Math.max(...rawXs);
  const dMinY = Math.min(...rawYs), dMaxY = Math.max(...rawYs);
  const exX   = (dMaxX - dMinX) * 0.12 || 0.5;
  const exY   = (dMaxY - dMinY) * 0.12 || 0.5;
  const minX  = dMinX - exX, maxX = dMaxX + exX;
  const minY  = dMinY - exY, maxY = dMaxY + exY;
  const rangeX = maxX - minX;
  const rangeY = maxY - minY;

  const sx = (v: number) => PAD.left + ((v - minX) / rangeX) * innerW;
  const sy = (v: number) => PAD.top  + (1 - (v - minY) / rangeY) * innerH;

  const visMinX = minX + ((PAD.left - tf.tx) / tf.scale - PAD.left) / innerW * rangeX;
  const visMaxX = minX + ((PAD.left + innerW - tf.tx) / tf.scale - PAD.left) / innerW * rangeX;
  const visMaxY = minY + (1 - ((PAD.top - tf.ty) / tf.scale - PAD.top) / innerH) * rangeY;
  const visMinY = minY + (1 - ((PAD.top + innerH - tf.ty) / tf.scale - PAD.top) / innerH) * rangeY;

  const xTicks = Array.from({ length: GRID_DIVS + 1 }, (_, i) => ({
    val: visMinX + (visMaxX - visMinX) * i / GRID_DIVS,
    px:  PAD.left + innerW * i / GRID_DIVS,
  }));
  const yTicks = Array.from({ length: GRID_DIVS + 1 }, (_, i) => ({
    val: visMaxY - (visMaxY - visMinY) * i / GRID_DIVS,
    py:  PAD.top + innerH * i / GRID_DIVS,
  }));

  const axisX = (minX <= 0 && maxX >= 0) ? sx(0) : PAD.left;
  const axisY = (minY <= 0 && maxY >= 0) ? sy(0) : PAD.top + innerH;

  const favItems   = items.filter((i) => favoriteIds.has(i.id));
  const crowdItems = items.filter((i) => !favoriteIds.has(i.id));

  function onSvgMouseDown(e: React.MouseEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    isDragging.current = true;
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, tx: tf.tx, ty: tf.ty };
  }
  function onSvgMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!isDragging.current) return;
    setTooltip(null);
    setTf((prev) => ({
      ...prev,
      tx: dragStart.current.tx + e.clientX - dragStart.current.x,
      ty: dragStart.current.ty + e.clientY - dragStart.current.y,
    }));
  }
  function onSvgMouseUp() { isDragging.current = false; setDragging(false); }

  const cursor = dragging ? "grabbing" : tf.scale > 1 ? "grab" : "default";

  return (
    <div ref={wrapRef} className="w-full relative select-none">
      {tf.scale > 1.05 && (
        <button
          onClick={() => setTf({ scale: 1, tx: 0, ty: 0 })}
          className="absolute top-1 right-1 z-10 text-[10px] text-zinc-400 hover:text-white bg-zinc-800/80 border border-white/10 rounded px-2 py-0.5 leading-tight"
        >
          reset
        </button>
      )}

      <svg
        ref={svgRef}
        width={width} height={height}
        className="block"
        style={{ cursor }}
        onMouseDown={onSvgMouseDown}
        onMouseMove={onSvgMouseMove}
        onMouseUp={onSvgMouseUp}
        onMouseLeave={() => { isDragging.current = false; setDragging(false); setTooltip(null); }}
      >
        <defs>
          <filter id="glow-seed" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="glow-fav" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <clipPath id="plane-clip">
            <rect x={PAD.left} y={PAD.top} width={innerW} height={innerH} />
          </clipPath>
        </defs>

        <g clipPath="url(#plane-clip)">
          <g transform={`translate(${tf.tx},${tf.ty}) scale(${tf.scale})`}>
            {xTicks.map(({ px }, i) => {
              const gx = (px - tf.tx) / tf.scale;
              return <line key={`gx-${i}`} x1={gx} y1={PAD.top} x2={gx} y2={PAD.top + innerH}
                stroke="rgba(255,255,255,0.04)" strokeWidth={1 / tf.scale} />;
            })}
            {yTicks.map(({ py }, i) => {
              const gy = (py - tf.ty) / tf.scale;
              return <line key={`gy-${i}`} x1={PAD.left} y1={gy} x2={PAD.left + innerW} y2={gy}
                stroke="rgba(255,255,255,0.04)" strokeWidth={1 / tf.scale} />;
            })}
            <line x1={axisX} y1={PAD.top} x2={axisX} y2={PAD.top + innerH}
              stroke="rgba(255,255,255,0.12)" strokeWidth={1 / tf.scale} />
            <line x1={PAD.left} y1={axisY} x2={PAD.left + innerW} y2={axisY}
              stroke="rgba(255,255,255,0.12)" strokeWidth={1 / tf.scale} />

            {favItems.map((item) => {
              const sim = item.similarity ?? 0;
              return (
                <line key={`edge-${item.id}`}
                  x1={sx(seed.projX)} y1={sy(seed.projY)}
                  x2={sx(item.projX)} y2={sy(item.projY)}
                  stroke={`rgba(167,139,250,${0.15 + sim * 0.35})`}
                  strokeWidth={1.5 / tf.scale}
                  strokeDasharray={`${4 / tf.scale} ${3 / tf.scale}`}
                />
              );
            })}

            {crowdItems.map((item) => {
              const cx = sx(item.projX), cy = sy(item.projY);
              return (
                <g key={item.id} style={{ cursor: "pointer" }}
                  onMouseEnter={(e) => { if (!isDragging.current) setTooltip({ x: e.clientX, y: e.clientY, item, isSeed: false }); }}
                  onMouseMove={(e)  => { if (!isDragging.current) setTooltip({ x: e.clientX, y: e.clientY, item, isSeed: false }); }}
                  onMouseLeave={() => setTooltip(null)}
                >
                  <circle cx={cx} cy={cy} r={8 / tf.scale} fill="transparent" />
                  <circle cx={cx} cy={cy} r={3 / tf.scale} fill="#7c3aed" fillOpacity={0.38} />
                </g>
              );
            })}

            {favItems.map((item) => {
              const cx = sx(item.projX), cy = sy(item.projY);
              const label = item.title.length > 16 ? item.title.slice(0, 15) + "…" : item.title;
              const s = tf.scale;
              return (
                <g key={item.id} style={{ cursor: "pointer" }}
                  onMouseEnter={(e) => { if (!isDragging.current) setTooltip({ x: e.clientX, y: e.clientY, item, isSeed: false }); }}
                  onMouseMove={(e)  => { if (!isDragging.current) setTooltip({ x: e.clientX, y: e.clientY, item, isSeed: false }); }}
                  onMouseLeave={() => setTooltip(null)}
                >
                  <circle cx={cx} cy={cy} r={20 / s} fill="none" stroke="rgba(167,139,250,0.15)" strokeWidth={1 / s} strokeDasharray={`${4/s} ${3/s}`} />
                  <circle cx={cx} cy={cy} r={13 / s} fill="none" stroke="rgba(167,139,250,0.3)" strokeWidth={1 / s} />
                  <circle cx={cx} cy={cy} r={8 / s} fill="#a78bfa" filter="url(#glow-fav)" />
                  <text x={cx} y={cy - 24 / s} textAnchor="middle" fontSize={9 / s} fontWeight="600"
                    fill="rgba(220,200,255,0.92)" style={{ pointerEvents: "none" }}>{label}</text>
                  <text x={cx} y={cy - 14 / s} textAnchor="middle" fontSize={7 / s}
                    fill="rgba(167,139,250,0.5)" style={{ pointerEvents: "none" }}>
                    {item.similarity != null ? `${Math.round(item.similarity * 100)}% sim` : "favorited"}
                  </text>
                </g>
              );
            })}

            {(() => {
              const cx = sx(seed.projX), cy = sy(seed.projY);
              const s = tf.scale;
              return (
                <g style={{ cursor: "pointer" }}
                  onMouseEnter={(e) => { if (!isDragging.current) setTooltip({ x: e.clientX, y: e.clientY, item: seed, isSeed: true }); }}
                  onMouseMove={(e)  => { if (!isDragging.current) setTooltip({ x: e.clientX, y: e.clientY, item: seed, isSeed: true }); }}
                  onMouseLeave={() => setTooltip(null)}
                >
                  <circle cx={cx} cy={cy} r={32 / s} fill="rgba(167,139,250,0.05)" stroke="rgba(167,139,250,0.10)" strokeWidth={1 / s} />
                  <circle cx={cx} cy={cy} r={21 / s} fill="rgba(167,139,250,0.08)" stroke="rgba(167,139,250,0.22)" strokeWidth={1 / s} />
                  <circle cx={cx} cy={cy} r={12 / s} fill="#a78bfa" filter="url(#glow-seed)" />
                  <text x={cx} y={cy - 38 / s} textAnchor="middle" fontSize={10 / s} fontWeight="700"
                    fill="rgba(196,181,253,0.95)" style={{ pointerEvents: "none" }}>
                    {seed.title.length > 20 ? seed.title.slice(0, 19) + "…" : seed.title}
                  </text>
                  <text x={cx} y={cy - 26 / s} textAnchor="middle" fontSize={7.5 / s}
                    fill="rgba(167,139,250,0.5)" style={{ pointerEvents: "none" }}>seed</text>
                </g>
              );
            })()}
          </g>
        </g>

        <rect x={PAD.left} y={PAD.top} width={innerW} height={innerH}
          fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={1} />

        {xTicks.filter((_, i) => i % 2 === 0).map(({ val, px }, i) => (
          <text key={`tx-${i}`} x={px} y={PAD.top + innerH + 16}
            textAnchor="middle" fontSize={8} fill="rgba(255,255,255,0.16)">
            {val.toFixed(2)}
          </text>
        ))}
        {yTicks.filter((_, i) => i % 2 === 0).map(({ val, py }, i) => (
          <text key={`ty-${i}`} x={PAD.left - 8} y={py + 3}
            textAnchor="end" fontSize={8} fill="rgba(255,255,255,0.16)">
            {val.toFixed(2)}
          </text>
        ))}

        <text x={PAD.left + innerW / 2} y={height - 6}
          textAnchor="middle" fontSize={9} fill="rgba(255,255,255,0.2)" fontStyle="italic">
          PCA Component 1
        </text>
        <text x={12} y={PAD.top + innerH / 2}
          textAnchor="middle" fontSize={9} fill="rgba(255,255,255,0.2)" fontStyle="italic"
          transform={`rotate(-90, 12, ${PAD.top + innerH / 2})`}>
          PCA Component 2
        </text>

        {tf.scale > 1.05 && (
          <text x={PAD.left + innerW - 4} y={PAD.top + 14}
            textAnchor="end" fontSize={9} fill="rgba(167,139,250,0.5)">
            {tf.scale.toFixed(1)}×
          </text>
        )}
      </svg>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-2 px-1">
        <LegendItem color="#a78bfa" label="Seed" ring />
        <LegendItem color="#a78bfa" label="Favorited" ring dashed />
        <LegendItem color="#7c3aed" label="Movie" />
        <span className="text-[10px] text-zinc-600 ml-auto hidden sm:block">
          {items.length + 1} items · pos = PCA(384-dim embedding)
        </span>
      </div>

      {tooltip && typeof window !== "undefined" && createPortal(
        <div
          className="fixed z-[90] pointer-events-none bg-zinc-900/96 border border-white/10 rounded-xl px-3 py-2.5 text-xs shadow-2xl"
          style={{ left: tooltip.x + 14, top: tooltip.y - 10 }}
        >
          <p className="text-white font-semibold leading-snug">{tooltip.item.title}</p>
          {tooltip.isSeed ? (
            <p className="text-violet-400 mt-0.5 text-[10px] uppercase tracking-wide">Seed</p>
          ) : (
            <>
              {tooltip.item.similarity != null && (
                <p className="text-violet-300 mt-1">
                  similarity <span className="font-mono text-white">{Math.round(tooltip.item.similarity * 100)}%</span>
                </p>
              )}
              <p className="text-zinc-400 mt-0.5">
                rating <span className="font-mono text-white/70">{tooltip.item.rating?.toFixed(1) ?? "—"}</span>
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-wide text-violet-400">
                {tooltip.item.type}
              </p>
            </>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}

function LegendItem({ color, label, ring, dashed }: { color: string; label: string; ring?: boolean; dashed?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <svg width="14" height="14" viewBox="0 0 14 14">
        {ring && (
          <circle cx="7" cy="7" r="6" fill="none" stroke={color}
            strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray={dashed ? "2 2" : undefined} />
        )}
        <circle cx="7" cy="7" r={ring ? 3.5 : 5} fill={color} fillOpacity={0.85} />
      </svg>
      <span className="text-[10px] text-zinc-500">{label}</span>
    </div>
  );
}

// ─── Taste Profile ────────────────────────────────────────────────────────────

function TasteProfile({ favorites, userRatings }: { favorites: MediaItem[]; userRatings: Record<string, number> }) {
  const influenced = favorites.map((fav) => {
    const stars  = userRatings[fav.id] ?? 4;
    const weight = Math.pow(stars / 3, 3);
    return { fav, stars, weight };
  }).sort((a, b) => b.weight - a.weight);

  const maxWeight = Math.max(...influenced.map((i) => i.weight), 1);

  // Weighted genre frequencies
  const genreMap = new Map<string, number>();
  for (const { fav, weight } of influenced) {
    for (const g of fav.genres) {
      genreMap.set(g, (genreMap.get(g) ?? 0) + weight);
    }
  }
  let totalMass = 0;
  genreMap.forEach((v) => { totalMass += v; });
  const genres = Array.from(genreMap.entries())
    .map(([genre, w]) => ({ genre, pct: totalMass > 0 ? w / totalMass : 0 }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 8);

  return (
    <div className="rounded-xl border border-white/6 bg-white/[0.018] px-4 py-4 space-y-5">
      <p className="text-[10px] uppercase tracking-widest text-zinc-500">Your Taste Profile</p>

      {/* Favorite influence */}
      <div className="space-y-2.5">
        <p className="text-xs text-zinc-400 leading-relaxed">
          How much each favorited film pulls your interest vector. Rating is raised to the 3rd power — a 5★ film has <span className="text-violet-300">4.6× more influence</span> than a neutral film.
        </p>
        {influenced.map(({ fav, stars, weight }) => (
          <div key={fav.id} className="flex items-center gap-2.5">
            <p className="text-xs text-white/75 truncate flex-1 min-w-0">{fav.title}</p>
            <span className="text-[10px] text-amber-400 shrink-0 tracking-tighter">{"★".repeat(stars)}{"☆".repeat(Math.max(0, 5 - stars))}</span>
            <div className="w-20 h-1.5 bg-zinc-800 rounded-full overflow-hidden shrink-0">
              <div className="h-full bg-violet-500 rounded-full transition-all duration-300"
                style={{ width: `${(weight / maxWeight) * 100}%` }} />
            </div>
            <span className="text-[10px] text-violet-400 font-mono w-9 text-right shrink-0">
              {weight.toFixed(1)}×
            </span>
          </div>
        ))}
      </div>

      {/* Genre breakdown */}
      {genres.length > 0 && (
        <div className="space-y-2 pt-1 border-t border-white/5">
          <p className="text-xs text-zinc-400 pt-1">Genre preference (weighted by rating)</p>
          {genres.map(({ genre, pct }) => (
            <div key={genre} className="flex items-center gap-2.5">
              <span className="text-xs text-zinc-300 shrink-0 w-32 truncate">{genre}</span>
              <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-violet-500/60 rounded-full transition-all duration-300"
                  style={{ width: `${pct * 100}%` }} />
              </div>
              <span className="text-[10px] text-zinc-500 font-mono w-8 text-right shrink-0">
                {Math.round(pct * 100)}%
              </span>
            </div>
          ))}
          <p className="text-[10px] text-zinc-600 pt-1">
            Films covering your top genres rank higher. This signal has a fixed 25% weight in the score.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Nearest Movies Table ─────────────────────────────────────────────────────

function NearestMovies({ seed, items, favoriteIds }: { seed: VectorSpaceItem; items: VectorSpaceItem[]; favoriteIds: Set<string> }) {
  const sorted = [...items]
    .filter((i) => i.similarity != null)
    .sort((a, b) => (b.similarity ?? 0) - (a.similarity ?? 0))
    .slice(0, 12);

  return (
    <div className="rounded-xl border border-white/6 bg-white/[0.018] px-4 py-4 space-y-3">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-zinc-500">Nearest in Vector Space</p>
        <p className="text-xs text-zinc-600 mt-0.5">
          Films with the smallest cosine distance to{" "}
          <span className="text-violet-400">{seed.title}</span>
        </p>
      </div>

      <div>
        <div className="grid grid-cols-[1fr_auto_44px_36px] gap-x-3 text-[10px] text-zinc-600 uppercase tracking-wider pb-1.5 border-b border-white/5">
          <span>Film</span>
          <span>Genres</span>
          <span className="text-right">Sim</span>
          <span className="text-right">★</span>
        </div>
        {sorted.map((item) => (
          <div key={item.id} className={`grid grid-cols-[1fr_auto_44px_36px] gap-x-3 py-2 border-b border-white/[0.03] last:border-0 ${
            favoriteIds.has(item.id) ? "text-violet-300" : "text-zinc-300"
          }`}>
            <span className="flex items-center gap-1.5 min-w-0">
              {favoriteIds.has(item.id) && (
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0" />
              )}
              <span className="truncate text-xs">{item.title}</span>
            </span>
            <span className="flex flex-wrap gap-1 max-w-[130px]">
              {(item.genres ?? []).slice(0, 2).map((g) => (
                <span key={g} className="text-[9px] text-zinc-600 border border-zinc-700/40 rounded-full px-1.5 py-0.5 leading-tight whitespace-nowrap">
                  {g}
                </span>
              ))}
            </span>
            <span className="text-right font-mono tabular-nums text-xs self-center">
              <span className={`${(item.similarity ?? 0) >= 0.85 ? "text-violet-400" : (item.similarity ?? 0) >= 0.70 ? "text-violet-500/80" : "text-zinc-500"}`}>
                {Math.round((item.similarity ?? 0) * 100)}%
              </span>
            </span>
            <span className="text-right font-mono text-zinc-500 tabular-nums text-xs self-center">
              {item.rating?.toFixed(1) ?? "—"}
            </span>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-zinc-600">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-violet-400 mr-1 align-middle" />
        violet = in your favorites
      </p>
    </div>
  );
}

// ─── Scoring Breakdown ────────────────────────────────────────────────────────

function ScoringBreakdown({ w1, w2 }: { w1: number; w2: number }) {
  const titleW  = 0.15;
  const genreW  = 0.25;
  const remaining = 1 - titleW - genreW;
  const total = w1 + w2 || 1;
  const ratio = w1 / total;
  const embW  = ratio * remaining;
  const qualW = (1 - ratio) * remaining;

  const signals = [
    { label: "Embedding Similarity", key: "sim", weight: embW, color: "bg-violet-500",     desc: "Cosine distance between 384-dim vectors. How semantically close a film is to your interest vector." },
    { label: "Genre Preference",     key: "gen", weight: genreW, color: "bg-indigo-500",   desc: "How much a film's genres match your taste profile. Genres from 5★ favorites count 4.6× more." },
    { label: "Franchise / Title",    key: "ttl", weight: titleW, color: "bg-purple-400",   desc: "Boost for films sharing key title words with your favorites. Gets \"Avengers: Endgame\" after liking \"Avengers\"." },
    { label: "Quality Rating",       key: "qua", weight: qualW,  color: "bg-sky-500",      desc: "Film's catalog rating (0–10), normalized. Prevents recommending obscure content unless it's truly similar." },
  ];

  return (
    <div className="rounded-xl border border-violet-500/15 bg-violet-500/[0.04] px-4 py-4 space-y-4">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-violet-400/60">Scoring Breakdown</p>
        <p className="text-xs text-zinc-500 mt-1">
          Every candidate film gets a composite distance score. The film with the <span className="text-white">lowest total distance</span> ranks first.
        </p>
      </div>

      {/* Formula */}
      <div className="bg-black/40 rounded-lg px-3 py-2.5 text-xs font-mono leading-relaxed overflow-x-auto">
        <span className="text-white">distance</span>
        <span className="text-zinc-500"> = </span>
        <span className="text-violet-400">(1−sim)</span><span className="text-zinc-500">×{embW.toFixed(2)}</span>
        <span className="text-zinc-500"> + </span>
        <span className="text-indigo-400">(1−genre)</span><span className="text-zinc-500">×{genreW.toFixed(2)}</span>
        <span className="text-zinc-500"> + </span>
        <span className="text-purple-400">(1−title)</span><span className="text-zinc-500">×{titleW.toFixed(2)}</span>
        <span className="text-zinc-500"> + </span>
        <span className="text-sky-400">(1−quality)</span><span className="text-zinc-500">×{qualW.toFixed(2)}</span>
      </div>

      {/* Signal bars */}
      <div className="space-y-3">
        {signals.map(({ label, key, weight, color, desc }) => (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-300">{label}</span>
              <span className="font-mono text-zinc-400">{Math.round(weight * 100)}%</span>
            </div>
            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div className={`h-full ${color} rounded-full transition-all duration-500`}
                style={{ width: `${weight * 100}%` }} />
            </div>
            <p className="text-[10px] text-zinc-600 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      {/* Sliders */}
      <div className="pt-2 border-t border-white/5 space-y-1">
        <p className="text-[10px] text-zinc-600">
          Adjust w1/w2 below to shift weight between Similarity and Quality. Genre (25%) and Franchise (15%) are always fixed.
        </p>
      </div>
    </div>
  );
}

// ─── How Embeddings Work ──────────────────────────────────────────────────────

function HowItWorks() {
  return (
    <div className="rounded-xl border border-white/6 bg-white/[0.018] px-4 py-4 space-y-3">
      <p className="text-[10px] uppercase tracking-widest text-zinc-500">How It Works</p>
      <div className="space-y-3 text-xs text-zinc-500 leading-relaxed">
        <div className="flex gap-3">
          <span className="text-violet-400 font-bold shrink-0 mt-0.5">1</span>
          <p>
            <span className="text-zinc-300">Embeddings.</span>{" "}
            Each film&apos;s genres and plot are encoded into a <span className="text-white">384-dimensional vector</span> by an AI model (all-MiniLM-L6-v2). Films with similar themes, mood and genre naturally cluster together in this space.
          </p>
        </div>
        <div className="flex gap-3">
          <span className="text-violet-400 font-bold shrink-0 mt-0.5">2</span>
          <p>
            <span className="text-zinc-300">Interest vector.</span>{" "}
            Your favorited films are averaged into a single vector — your &quot;taste centroid&quot;. Films you rated 5★ pull it <span className="text-violet-300">4.6× harder</span> than a neutral film (cubic rating scale: weight = (stars/3)³).
          </p>
        </div>
        <div className="flex gap-3">
          <span className="text-violet-400 font-bold shrink-0 mt-0.5">3</span>
          <p>
            <span className="text-zinc-300">Cosine similarity.</span>{" "}
            Every film in the catalog is compared to your interest vector using cosine distance: sim(A,B) = Σ(Aᵢ×Bᵢ) / (‖A‖×‖B‖). A result of 1.0 means identical direction in vector space; 0.0 means completely unrelated.
          </p>
        </div>
        <div className="flex gap-3">
          <span className="text-violet-400 font-bold shrink-0 mt-0.5">4</span>
          <p>
            <span className="text-zinc-300">Genre reinforcement.</span>{" "}
            The genre signal is computed separately from the embeddings, using only your highly-rated favorites. If you loved 3 action films and 1 romance, action gets 3× more weight in this signal.
          </p>
        </div>
        <div className="flex gap-3">
          <span className="text-violet-400 font-bold shrink-0 mt-0.5">5</span>
          <p>
            <span className="text-zinc-300">The chart.</span>{" "}
            The 2D plot is a PCA projection of those 384 dimensions — the axes capture the two directions of greatest variance across the catalog. Proximity on the chart = semantic similarity.
          </p>
        </div>
      </div>
    </div>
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

function PlanePlaceholder({ active, failed, onRetry }: { active: boolean; failed: boolean; onRetry: () => void }) {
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
    <div role="status" className="relative w-full" style={{ height: 440 }}>
      <div className={`absolute inset-0 bg-white/[0.02] rounded-xl ${failed ? "" : "animate-pulse"}`} />
      {(failed || slow) && (
        <div className="relative h-full flex flex-col items-center justify-center text-center px-6">
          <p className="text-sm font-semibold text-white">
            {failed ? "Couldn\u2019t load the chart" : "Waking up the server\u2026"}
          </p>
          <p className="text-xs text-zinc-400 mt-1.5 max-w-xs leading-relaxed">
            {failed
              ? "The recommendation API isn\u2019t responding right now."
              : "The API sleeps when nobody is using it. This can take about a minute."}
          </p>
          {failed && (
            <button onClick={onRetry}
              className="mt-4 text-xs px-4 py-2 rounded-full border border-violet-500 text-violet-300 bg-violet-500/10 hover:bg-violet-500/20 transition-colors">
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── MathView Drawer ──────────────────────────────────────────────────────────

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

  const favoriteIds = new Set(favorites.map((f) => f.id));
  const loading = !!seedId && loadedFor !== seedId;
  const failed = failedFor === (seedId ?? FEATURED);

  useEffect(() => {
    if (!seedId || !open) return;
    if (loadedFor === seedId || failed) return;
    const controller = new AbortController();
    loadWithRetry(() => getVectorSpace(seedId, 200), controller.signal).then((res) => {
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

      <div className={`fixed top-0 right-0 z-[70] h-screen w-full max-w-2xl bg-zinc-950 border-l border-white/8 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
        open ? "translate-x-0" : "translate-x-full"
      }`}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8 shrink-0">
          <div>
            <h2 className="text-white font-bold tracking-widest uppercase text-sm">Math View</h2>
            <p className="text-zinc-500 text-xs mt-0.5">
              {space
                ? `${space.items.length + 1} films · 384-dim PCA projection`
                : "Why these recommendations?"}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close"
            className="text-zinc-500 hover:text-white transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

          {/* Seed selector */}
          {favorites.length > 1 && (
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">Projection seed</p>
              <div className="flex flex-wrap gap-2">
                {favorites.map((f) => (
                  <button key={f.id}
                    onClick={() => { setSelectedSeedId(f.id); setLoadedFor(null); setFailedFor(null); }}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-150 ${
                      seedId === f.id
                        ? "border-violet-500 text-violet-300 bg-violet-500/10"
                        : "border-zinc-700 text-zinc-400 hover:border-zinc-500"
                    }`}>
                    {f.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Onboarding — 0 favorites */}
          {favorites.length === 0 && (
            <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.05] px-4 py-4 space-y-2">
              <div className="flex items-start gap-3">
                <span className="text-2xl mt-0.5">✦</span>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">No favorites yet</p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Hover any film card and click <span className="text-violet-300">Save</span> (or give it stars) to start building your taste profile. The more films you rate, the sharper your recommendations get.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] text-zinc-500">
                <div className="text-center space-y-0.5">
                  <div className="text-violet-400 font-bold text-base">384</div>
                  <div>dimensions per film</div>
                </div>
                <div className="text-center space-y-0.5">
                  <div className="text-violet-400 font-bold text-base">4.6×</div>
                  <div>weight for 5★ films</div>
                </div>
                <div className="text-center space-y-0.5">
                  <div className="text-violet-400 font-bold text-base">4</div>
                  <div>scoring signals</div>
                </div>
              </div>
            </div>
          )}

          {/* Cartesian plane */}
          <div className="rounded-2xl border border-white/6 bg-white/[0.018] p-3">
            {loading || !space ? (
              <PlanePlaceholder active={open} failed={failed} onRetry={() => setFailedFor(null)} />
            ) : (
              <CartesianPlane seed={space.seed} items={space.items} favoriteIds={favoriteIds} />
            )}
            {!loading && space && favorites.length === 0 && (
              <p className="text-center text-[11px] text-zinc-600 mt-2 pb-1">
                Exploring the vector space of a random featured film · favorite movies to see your position here
              </p>
            )}
          </div>

          {/* Taste profile — only when there are favorites */}
          {favorites.length > 0 && (
            <TasteProfile favorites={favorites} userRatings={userRatings} />
          )}

          {/* Nearest movies table */}
          {space && space.items.length > 0 && (
            <NearestMovies seed={space.seed} items={space.items} favoriteIds={favoriteIds} />
          )}

          {/* Scoring breakdown */}
          <ScoringBreakdown w1={w1} w2={w2} />

          {/* How it works */}
          <HowItWorks />

          {/* Sliders */}
          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-widest text-zinc-500">Bias Weights</p>
            <SliderRow label="Semantic Similarity" tag="w1" color="violet" value={w1}
              onChange={(v) => {
                const r = Math.round(v * 10) / 10;
                setW1(r);
                setW2(Math.round((1 - r) * 10) / 10);
              }} />
            <SliderRow label="Quality Rating" tag="w2" color="sky" value={w2}
              onChange={(v) => {
                const r = Math.round(v * 10) / 10;
                setW2(r);
                setW1(Math.round((1 - r) * 10) / 10);
              }} />
          </div>

        </div>
      </div>
    </>,
    document.body
  );
}

// ─── SliderRow ────────────────────────────────────────────────────────────────

function SliderRow({ label, tag, color, value, onChange }: {
  label: string; tag: string; color: "violet" | "sky";
  value: number; onChange: (v: number) => void;
}) {
  const accent = color === "violet" ? "text-violet-400" : "text-sky-400";
  return (
    <div>
      <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
        <span>{label} <span className={`${accent} font-mono`}>({tag})</span></span>
        <span className={`${accent} font-mono`}>{value.toFixed(1)}</span>
      </div>
      <input type="range" min={0} max={1} step={0.05} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`w-full accent-${color === "violet" ? "violet" : "sky"}-500`} />
    </div>
  );
}
