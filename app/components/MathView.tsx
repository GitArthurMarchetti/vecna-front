"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { getRecommendations, type MediaItem } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function MathView({ open, onClose }: Props) {
  const { favorites } = useSession();
  const [seedId, setSeedId]   = useState<string | null>(null);
  const [recs, setRecs]       = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [w1, setW1]           = useState(0.7);
  const w2                    = Math.round((1 - w1) * 10) / 10;
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (favorites.length > 0 && !seedId) setSeedId(favorites[0].id);
    else if (favorites.length === 0)      setSeedId(null);
  }, [favorites]);

  useEffect(() => {
    if (!seedId || !open) return;
    let cancelled = false;
    setLoading(true);
    getRecommendations(seedId, 20).then((results) => {
      if (!cancelled) { setRecs(results); setLoading(false); }
    });
    return () => { cancelled = true; };
  }, [seedId, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const seed   = favorites.find((f) => f.id === seedId);
  const sorted = [...recs].sort((a, b) => {
    const sa = (a.similarity ?? 0) * w1 + ((a.rating ?? 5) / 10) * w2;
    const sb = (b.similarity ?? 0) * w1 + ((b.rating ?? 5) / 10) * w2;
    return sb - sa;
  });

  if (!mounted) return null;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-[60] bg-black/70 transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Drawer */}
      <div className={`fixed top-0 right-0 z-[70] h-screen w-full max-w-lg bg-zinc-950 border-l border-white/10 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${
        open ? "translate-x-0" : "translate-x-full"
      }`}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div>
            <h2 className="text-white font-bold tracking-widest uppercase text-sm">Math View</h2>
            <p className="text-zinc-500 text-xs mt-0.5">Cosine similarity · vector space</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-zinc-500 hover:text-white transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* Formula */}
          <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-4 py-3">
            <p className="text-[10px] uppercase tracking-widest text-violet-400/50 mb-1.5">Ranking Formula</p>
            <p className="text-white/80 text-sm font-mono">
              score = (sim ×{" "}
              <span className="text-violet-400">{w1.toFixed(1)}</span>
              ) + (quality ×{" "}
              <span className="text-blue-400">{w2.toFixed(1)}</span>
              )
            </p>
            <p className="text-zinc-600 text-[10px] mt-1.5">
              similarity(A,B) = Σ(Aᵢ×Bᵢ) / (√Σ(Aᵢ²) × √Σ(Bᵢ²))
            </p>
          </div>

          {/* Bias sliders */}
          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-widest text-zinc-500">Bias Weights</p>
            <SliderRow
              label="Semantic Similarity"
              tag="w1"
              color="violet"
              value={w1}
              onChange={setW1}
            />
            <SliderRow
              label="Quality Rating"
              tag="w2"
              color="blue"
              value={w2}
              onChange={(v) => setW1(Math.round((1 - v) * 10) / 10)}
            />
          </div>

          {/* Seed selector */}
          {favorites.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">Seed Item</p>
              <div className="flex flex-wrap gap-2">
                {favorites.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSeedId(f.id)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-150 ${
                      seedId === f.id
                        ? "border-violet-500 text-violet-300 bg-violet-500/10"
                        : "border-zinc-700 text-zinc-400 hover:border-zinc-500"
                    }`}
                  >
                    {f.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {favorites.length === 0 && (
            <div className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-10 text-center">
              <p className="text-zinc-500 text-sm">Favorite items to explore the vector space</p>
            </div>
          )}

          {/* Recommendations */}
          {seed && (
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">
                Nearest neighbors to &ldquo;{seed.title}&rdquo;
              </p>

              {loading && (
                <div className="space-y-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-[72px] rounded-xl bg-white/5 animate-pulse" />
                  ))}
                </div>
              )}

              {!loading && sorted.map((item, i) => {
                const sim   = item.similarity ?? 0;
                const qual  = (item.rating ?? 5) / 10;
                const score = sim * w1 + qual * w2;
                return (
                  <RecRow key={item.id} rank={i + 1} item={item} sim={sim} qual={qual} score={score} />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>,
    document.body
  );
}

function SliderRow({
  label, tag, color, value, onChange,
}: {
  label: string;
  tag: string;
  color: "violet" | "blue";
  value: number;
  onChange: (v: number) => void;
}) {
  const accent = color === "violet" ? "text-violet-400" : "text-blue-400";
  return (
    <div>
      <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
        <span>{label} <span className={`${accent} font-mono`}>({tag})</span></span>
        <span className={`${accent} font-mono`}>{value.toFixed(1)}</span>
      </div>
      <input
        type="range" min={0} max={1} step={0.05} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`w-full accent-${color === "violet" ? "violet" : "blue"}-500`}
      />
    </div>
  );
}

function RecRow({
  rank, item, sim, qual, score,
}: {
  rank: number;
  item: MediaItem;
  sim: number;
  qual: number;
  score: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
      <span className="text-zinc-600 text-xs font-mono w-4 shrink-0 text-right">{rank}</span>

      <div className="w-8 h-11 rounded overflow-hidden shrink-0 bg-zinc-800">
        {item.posterUrl && (
          <img src={item.posterUrl} alt="" className="w-full h-full object-cover" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-white text-xs font-medium truncate">{item.title}</p>
        <p className="text-zinc-600 text-[10px] mb-2">{item.releaseYear ?? "—"}</p>

        <Bar pct={sim}   color="bg-violet-500"   label={`${Math.round(sim * 100)}%`}  />
        <Bar pct={qual}  color="bg-blue-500"      label={(item.rating?.toFixed(1) ?? "—")} />
        <ScoreBar pct={score} />
      </div>
    </div>
  );
}

function Bar({ pct, color, label }: { pct: number; color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 mb-1">
      <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-[width] duration-500`}
          style={{ width: `${Math.round(Math.max(0, pct) * 100)}%` }}
        />
      </div>
      <span className="text-[9px] text-zinc-500 font-mono w-7 text-right">{label}</span>
    </div>
  );
}

function ScoreBar({ pct }: { pct: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${Math.round(Math.max(0, pct) * 100)}%`,
            background: "linear-gradient(to right, #8b5cf6, #3b82f6)",
          }}
        />
      </div>
      <span className="text-[9px] text-white/40 font-mono w-7 text-right">{Math.round(pct * 100)}%</span>
    </div>
  );
}
