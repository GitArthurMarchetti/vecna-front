"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getFeatured, getVectorSpace, type VectorSpaceItem, type VectorSpaceResponse } from "@/app/lib/api";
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

  // non-passive wheel listener — setTf functional update needs no closure over tf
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

  // base coordinate → SVG pixel (unzoomed)
  const sx = (v: number) => PAD.left + ((v - minX) / rangeX) * innerW;
  const sy = (v: number) => PAD.top  + (1 - (v - minY) / rangeY) * innerH;

  // visible data range given current zoom/pan (for tick labels)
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

  // axes in unzoomed SVG coords (transform group moves them with the content)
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
      {/* Reset zoom button — only shown when zoomed */}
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

        {/* ── All plot content inside one clip + zoom transform ── */}
        <g clipPath="url(#plane-clip)">
          <g transform={`translate(${tf.tx},${tf.ty}) scale(${tf.scale})`}>

            {/* Grid */}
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

            {/* seed → favorite connection lines */}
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

            {/* Layer 1: crowd dots */}
            {crowdItems.map((item) => {
              const cx = sx(item.projX), cy = sy(item.projY);
              const isMovie = item.type === "MOVIE";
              return (
                <g key={item.id} style={{ cursor: "pointer" }}
                  onMouseEnter={(e) => { if (!isDragging.current) setTooltip({ x: e.clientX, y: e.clientY, item, isSeed: false }); }}
                  onMouseMove={(e)  => { if (!isDragging.current) setTooltip({ x: e.clientX, y: e.clientY, item, isSeed: false }); }}
                  onMouseLeave={() => setTooltip(null)}
                >
                  <circle cx={cx} cy={cy} r={8 / tf.scale} fill="transparent" />
                  <circle cx={cx} cy={cy} r={3 / tf.scale}
                    fill={isMovie ? "#7c3aed" : "#0ea5e9"} fillOpacity={0.38} />
                </g>
              );
            })}

            {/* Layer 2: favorites */}
            {favItems.map((item) => {
              const cx = sx(item.projX), cy = sy(item.projY);
              const isMovie = item.type === "MOVIE";
              const fill = isMovie ? "#a78bfa" : "#38bdf8";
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
                  <circle cx={cx} cy={cy} r={8 / s} fill={fill} filter="url(#glow-fav)" />
                  <text x={cx} y={cy - 24 / s} textAnchor="middle" fontSize={9 / s} fontWeight="600"
                    fill="rgba(220,200,255,0.92)" style={{ pointerEvents: "none" }}>{label}</text>
                  <text x={cx} y={cy - 14 / s} textAnchor="middle" fontSize={7 / s}
                    fill="rgba(167,139,250,0.5)" style={{ pointerEvents: "none" }}>
                    {item.similarity != null ? `${Math.round(item.similarity * 100)}% sim` : "favorited"}
                  </text>
                </g>
              );
            })}

            {/* Layer 3: seed */}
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

        {/* ── Border (outside clip/transform — stays fixed) ── */}
        <rect x={PAD.left} y={PAD.top} width={innerW} height={innerH}
          fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={1} />

        {/* ── Tick labels (recomputed from visible range) ── */}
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

        {/* ── Axis labels ── */}
        <text x={PAD.left + innerW / 2} y={height - 6}
          textAnchor="middle" fontSize={9} fill="rgba(255,255,255,0.2)" fontStyle="italic">
          PCA Component 1
        </text>
        <text x={12} y={PAD.top + innerH / 2}
          textAnchor="middle" fontSize={9} fill="rgba(255,255,255,0.2)" fontStyle="italic"
          transform={`rotate(-90, 12, ${PAD.top + innerH / 2})`}>
          PCA Component 2
        </text>

        {/* ── Zoom level indicator ── */}
        {tf.scale > 1.05 && (
          <text x={PAD.left + innerW - 4} y={PAD.top + 14}
            textAnchor="end" fontSize={9} fill="rgba(167,139,250,0.5)">
            {tf.scale.toFixed(1)}×
          </text>
        )}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-2 px-1">
        <LegendItem color="#a78bfa" label="Seed" ring />
        <LegendItem color="#a78bfa" label="Favorited" ring dashed />
        <LegendItem color="#7c3aed" label="Movie" />
        <LegendItem color="#0ea5e9" label="Game" />
        <span className="text-[10px] text-zinc-600 ml-auto hidden sm:block">
          {items.length + 1} items · pos = PCA(384-dim embedding)
        </span>
      </div>

      {/* Tooltip */}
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
                  similarity{" "}
                  <span className="font-mono text-white">
                    {Math.round(tooltip.item.similarity * 100)}%
                  </span>
                </p>
              )}
              <p className="text-zinc-400 mt-0.5">
                rating <span className="font-mono text-white/70">{tooltip.item.rating?.toFixed(1) ?? "—"}</span>
              </p>
              <p className={`mt-0.5 text-[10px] uppercase tracking-wide ${
                tooltip.item.type === "MOVIE" ? "text-violet-400" : "text-sky-400"
              }`}>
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

function LegendItem({
  color, label, ring, dashed,
}: { color: string; label: string; ring?: boolean; dashed?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <svg width="14" height="14" viewBox="0 0 14 14">
        {ring && (
          <circle cx="7" cy="7" r="6"
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeOpacity="0.5"
            strokeDasharray={dashed ? "2 2" : undefined}
          />
        )}
        <circle cx="7" cy="7" r={ring ? 3.5 : 5} fill={color} fillOpacity={0.85} />
      </svg>
      <span className="text-[10px] text-zinc-500">{label}</span>
    </div>
  );
}

// ─── MathView Drawer ──────────────────────────────────────────────────────────

type Props = { open: boolean; onClose: () => void };

export default function MathView({ open, onClose }: Props) {
  const { favorites, w1, w2, setW1, setW2 } = useSession();
  const [selectedSeedId, setSelectedSeedId]  = useState<string | null>(null);
  const [autoSeedId, setAutoSeedId]          = useState<string | null>(null);
  const [space, setSpace]                    = useState<VectorSpaceResponse | null>(null);
  const [loadedFor, setLoadedFor]            = useState<string | null>(null);

  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  // Fetch a fallback seed from featured items so the plane shows even without favorites
  useEffect(() => {
    getFeatured().then((items) => {
      if (items.length > 0) setAutoSeedId(items[0].id);
    });
  }, []);

  // Priority: explicit selection → first favorite → auto-seed from featured
  const favSeedId = favorites.some((f) => f.id === selectedSeedId)
    ? selectedSeedId
    : favorites[0]?.id ?? null;
  const seedId = favSeedId ?? autoSeedId;

  const favoriteIds = new Set(favorites.map((f) => f.id));
  const loading = !!seedId && loadedFor !== seedId;

  useEffect(() => {
    if (!seedId || !open) return;
    if (loadedFor === seedId) return;
    let cancelled = false;
    // 200 > total catalog size (~120 items) — returns every item with its PCA coords
    getVectorSpace(seedId, 200).then((res) => {
      if (cancelled) return;
      setSpace(res);
      setLoadedFor(seedId);
    });
    return () => { cancelled = true; };
  }, [seedId, open, loadedFor]);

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
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-[60] bg-black/75 transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Drawer */}
      <div className={`fixed top-0 right-0 z-[70] h-screen w-full max-w-2xl bg-zinc-950 border-l border-white/8 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
        open ? "translate-x-0" : "translate-x-full"
      }`}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8 shrink-0">
          <div>
            <h2 className="text-white font-bold tracking-widest uppercase text-sm">Math View</h2>
            <p className="text-zinc-500 text-xs mt-0.5">
              Vector space · {space ? `${space.items.length + 1} items` : "384-dim PCA projection"}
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

          {/* Favorite seed selector — only shown when user has >1 favorites */}
          {favorites.length > 1 && (
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">Projection seed</p>
              <div className="flex flex-wrap gap-2">
                {favorites.map((f) => (
                  <button key={f.id}
                    onClick={() => { setSelectedSeedId(f.id); setLoadedFor(null); }}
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

          {/* Cartesian plane — always rendered once seedId resolves */}
          <div className="rounded-2xl border border-white/6 bg-white/[0.018] p-3">
            {loading || !space ? (
              <div className="w-full bg-white/[0.02] rounded-xl animate-pulse"
                style={{ height: 440 }} />
            ) : (
              <CartesianPlane
                seed={space.seed}
                items={space.items}
                favoriteIds={favoriteIds}
              />
            )}
            {!loading && space && favorites.length === 0 && (
              <p className="text-center text-[11px] text-zinc-600 mt-2 pb-1">
                Star items in the catalog — they&apos;ll be highlighted here
              </p>
            )}
          </div>

          {/* Formula */}
          <div className="rounded-xl border border-violet-500/15 bg-violet-500/[0.04] px-4 py-3">
            <p className="text-[10px] uppercase tracking-widest text-violet-400/50 mb-2">
              Embedding similarity (cosine)
            </p>
            <p className="text-white/70 text-xs font-mono leading-relaxed">
              sim(A,B) = Σ(Aᵢ×Bᵢ) / (√Σ(Aᵢ²) × √Σ(Bᵢ²))
            </p>
            <p className="text-zinc-600 text-[10px] mt-2 font-mono">
              score = (sim ×{" "}
              <span className="text-violet-400">{w1.toFixed(1)}</span>
              ) + (rating ×{" "}
              <span className="text-sky-400">{w2.toFixed(1)}</span>
              )
            </p>
          </div>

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
