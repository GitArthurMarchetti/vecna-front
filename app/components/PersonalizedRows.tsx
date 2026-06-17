"use client";

import { useEffect, useRef, useState } from "react";
import { sessionRecommend, getRecommendations, type MediaItem, type MathMetadata } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";
import { byGenre } from "@/app/lib/catalog";
import CatalogRow from "./CatalogRow";

export type RowConfig = {
  title: string;
  personalizedTitle?: string;
  terms?: string[];
  minScore?: number; // minimum match score (0–1) to appear in this row when personalized
};

type Props = {
  rows: RowConfig[];
  defaultItems: MediaItem[];
  filterType?: "MOVIE";
};

const MAX_SEEDS = 5;
const MIN_ITEMS = 4;

// Given a recommended film, return the title of the favorite with the most genre overlap.
function findBestReason(rec: MediaItem, favorites: MediaItem[], userRatings: Record<string, number>): string | null {
  let bestTitle: string | null = null;
  let bestScore = -1;
  for (const fav of favorites) {
    const overlap = rec.genres.filter((g) => fav.genres.includes(g)).length;
    const rating = userRatings[fav.id] ?? 4;
    // weight by rating so highly-rated favorites take priority
    const score = overlap * rating;
    if (score > bestScore) {
      bestScore = score;
      bestTitle = fav.title;
    }
  }
  return bestScore > 0 ? bestTitle : null;
}

export default function PersonalizedRows({ rows, defaultItems, filterType }: Props) {
  const { favorites, userRatings, w1, w2 } = useSession();

  // Sorted/ranked items shown in rows
  const [recs, setRecs]           = useState<MediaItem[] | null>(null);
  // Raw API response — never re-sorted, used as base for client re-ranking
  const [rawItems, setRawItems]   = useState<MediaItem[] | null>(null);
  const [rawMeta, setRawMeta]     = useState<MathMetadata[]>([]);

  // Per-item match score (0–1, higher = better) and "because you liked X" reason
  const [scoreMap, setScoreMap]   = useState<Record<string, number>>({});
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});

  const lastFavKey = useRef("");
  const w1Ref      = useRef(w1);
  const w2Ref      = useRef(w2);

  // ── Fetch from API only when favorites / userRatings change (not w1/w2) ──
  useEffect(() => {
    if (favorites.length === 0) {
      lastFavKey.current = "";
      setRecs(null);
      setRawItems(null);
      setRawMeta([]);
      setScoreMap({});
      setReasonMap({});
      return;
    }

    const favKey = [...favorites].map((f) => f.id).sort().join(",");
    if (favKey === lastFavKey.current) return;
    lastFavKey.current = favKey;

    const favIds = new Set(favorites.map((f) => f.id));

    const seeds = [...favorites]
      .sort((a, b) => {
        const ra = (userRatings[a.id] ?? 0) * 10 + (a.rating ?? 0);
        const rb = (userRatings[b.id] ?? 0) * 10 + (b.rating ?? 0);
        return rb - ra;
      })
      .slice(0, MAX_SEEDS);

    const runPerItemFallback = () => {
      Promise.all(seeds.map((f) => getRecommendations(f.id, 20, w1Ref.current, w2Ref.current))).then((results) => {
        const freq = new Map<string, { item: MediaItem; count: number }>();
        for (const list of results) {
          for (const item of list) {
            if (favIds.has(item.id)) continue;
            if (filterType && item.type !== filterType) continue;
            const entry = freq.get(item.id);
            if (entry) entry.count += 1;
            else freq.set(item.id, { item, count: 1 });
          }
        }
        const sorted = Array.from(freq.values())
          .sort((a, b) => b.count - a.count || (b.item.rating ?? 0) - (a.item.rating ?? 0))
          .map(({ item }) => item);
        if (sorted.length > 0) {
          setRawItems(sorted);
          setRawMeta([]);
          setRecs(sorted);
        }
      });
    };

    sessionRecommend({
      itemIds: seeds.map((f) => f.id),
      userRatings,
      w1: w1Ref.current,
      w2: w2Ref.current,
      limit: 80,
      filterType,
    }).then(({ items, mathMetadata }) => {
      const filtered     = items.filter((item) => !favIds.has(item.id));
      const filteredMeta = mathMetadata.filter((m) => filtered.some((i) => i.id === m.id));

      if (filtered.length > 0) {
        setRawItems(filtered);
        setRawMeta(filteredMeta);
        setRecs(filtered);

        // "Because you liked X" — computed once per API response
        const reasons: Record<string, string> = {};
        for (const item of filtered) {
          const reason = findBestReason(item, favorites, userRatings);
          if (reason) reasons[item.id] = reason;
        }
        setReasonMap(reasons);
      } else {
        runPerItemFallback();
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, userRatings, filterType]);

  // ── Re-rank client-side whenever w1/w2 changes (no new API call) ──
  useEffect(() => {
    w1Ref.current = w1;
    w2Ref.current = w2;

    if (!rawItems || rawItems.length === 0) return;

    const metaById = new Map(rawMeta.map((m) => [m.id, m]));

    // score = embedding_similarity × w1 + quality × w2
    // We approximate embedding_similarity as (1 - distance) where distance ∈ [0,1]
    const scored = rawItems.map((item) => {
      const meta    = metaById.get(item.id);
      const sim     = meta ? Math.max(0, 1 - meta.distance) : 0.5;
      const quality = (item.rating ?? 5) / 10;
      const total   = w1 + w2 || 1;
      const raw     = sim * (w1 / total) + quality * (w2 / total);
      return { item, raw };
    });

    scored.sort((a, b) => b.raw - a.raw);

    // Normalize so best match = 1.0 (100%). The badge and threshold
    // now mean "how close to the best recommendation for you."
    const best = scored[0]?.raw ?? 1;
    const newScoreMap: Record<string, number> = {};
    for (const { item, raw } of scored) {
      newScoreMap[item.id] = best > 0 ? raw / best : 0;
    }

    setScoreMap(newScoreMap);
    setRecs(scored.map(({ item }) => item));
  }, [w1, w2, rawItems, rawMeta]);

  const isPersonalized = favorites.length > 0 && recs !== null;

  return (
    <>
      {rows.map(({ title, personalizedTitle, terms, minScore }) => {
        let items: MediaItem[];
        let isPersonalizedRow = isPersonalized;

        if (!terms) {
          // "Recommended for You" — only personalized items, with score filter
          items = isPersonalized ? recs! : defaultItems;
          if (isPersonalized && minScore != null) {
            items = items.filter((item) => (scoreMap[item.id] ?? 0) >= minScore);
          }
        } else {
          // Genre row — try personalized first, fall back to default catalog
          const personalizedItems = isPersonalized ? byGenre(recs!, ...terms) : [];
          if (personalizedItems.length >= MIN_ITEMS) {
            items = personalizedItems;
          } else {
            // Not enough personalized items for this genre → show default catalog
            items = byGenre(defaultItems, ...terms);
            isPersonalizedRow = false;
          }
        }

        if (items.length < MIN_ITEMS) return null;
        const label = isPersonalizedRow && personalizedTitle ? personalizedTitle : title;
        return (
          <CatalogRow
            key={title}
            title={label}
            items={items}
            scoreMap={isPersonalizedRow ? scoreMap : undefined}
            reasonMap={isPersonalizedRow ? reasonMap : undefined}
          />
        );
      })}
    </>
  );
}
