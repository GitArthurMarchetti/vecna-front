"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sessionRecommend, getRecommendations, type MediaItem, type MathMetadata } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";
import { byGenre } from "@/app/lib/catalog";
import CatalogRow from "./CatalogRow";
import RecommendationStatus, { type UpdateResult } from "./RecommendationStatus";

export type RowConfig = {
  title: string;
  personalizedTitle?: string;
  terms?: string[];
};

type BecauseRow = {
  key: string;
  seedTitle: string;
  seedGenres: string[];
  items: MediaItem[];
};

type Entry =
  | { kind: "config"; row: RowConfig }
  | { kind: "because"; data: BecauseRow };

type Props = {
  rows: RowConfig[];
  defaultItems: MediaItem[];
  filterType?: "MOVIE";
};

const MAX_SEEDS = 5;
const MIN_ITEMS = 4;
const MAX_BECAUSE_ROWS = 3;
const RECOMMENDED_ROW_SIZE = 20;
// Long enough for the update to be noticed when the API answers instantly.
const MIN_UPDATE_MS = 700;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const MAX_CARD_WAIT_MS = 10000;

// Swapping rows would unmount the favorite someone is still rating.
async function waitForFavoriteToClose() {
  const deadline = Date.now() + MAX_CARD_WAIT_MS;
  while (Date.now() < deadline && document.querySelector('[data-expanded-card="favorite"]')) await wait(150);
}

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

// score = embedding_similarity × w1 + quality × w2
// We approximate embedding_similarity as (1 - distance) where distance ∈ [0,1]
function rankItems(items: MediaItem[], meta: MathMetadata[], w1: number, w2: number) {
  const metaById = new Map(meta.map((m) => [m.id, m]));
  const total    = w1 + w2 || 1;
  return items
    .map((item) => {
      const m       = metaById.get(item.id);
      const sim     = m ? Math.max(0, 1 - m.distance) : 0.5;
      const quality = (item.rating ?? 5) / 10;
      return { item, raw: sim * (w1 / total) + quality * (w2 / total) };
    })
    .sort((a, b) => b.raw - a.raw);
}

export default function PersonalizedRows({ rows, defaultItems, filterType }: Props) {
  const { favorites, userRatings, w1, w2, lastAction } = useSession();
  const [initialAction] = useState(lastAction);

  // Sorted/ranked items shown in rows
  const [recs, setRecs]           = useState<MediaItem[] | null>(null);
  // Raw API response — never re-sorted, used as base for client re-ranking
  const [rawItems, setRawItems]   = useState<MediaItem[] | null>(null);
  const [rawMeta, setRawMeta]     = useState<MathMetadata[]>([]);

  // Per-item match score (0–1, higher = better) and "because you liked X" reason
  const [scoreMap, setScoreMap]   = useState<Record<string, number>>({});
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});

  // Dedicated rows correlated with one specific favorite ("Because you liked X")
  const [becauseRows, setBecauseRows] = useState<BecauseRow[]>([]);

  const [result, setResult] = useState<UpdateResult | null>(null);

  const favKey     = favorites.map((f) => `${f.id}:${userRatings[f.id] ?? ""}`).sort().join(",");
  const updating   = favorites.length > 0 && result?.key !== favKey;
  const lastFavKey = useRef("");
  const w1Ref      = useRef(w1);
  const w2Ref      = useRef(w2);
  const recsRef    = useRef(recs);

  useEffect(() => { recsRef.current = recs; }, [recs]);

  // ── Fetch from API only when favorites / userRatings change (not w1/w2) ──
  useEffect(() => {
    if (favorites.length === 0) {
      lastFavKey.current = "";
      setRecs(null);
      setRawItems(null);
      setRawMeta([]);
      setScoreMap({});
      setReasonMap({});
      setBecauseRows([]);
      setResult(null);
      return;
    }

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

    const fetchPerItemFallback = async () => {
      const results = await Promise.all(seeds.map((f) => getRecommendations(f.id, 20, w1Ref.current, w2Ref.current)));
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
      return Array.from(freq.values())
        .sort((a, b) => b.count - a.count || (b.item.rating ?? 0) - (a.item.rating ?? 0))
        .map(({ item }) => item);
    };

    const fetchBecauseRows = async () => {
      const results = await Promise.all(
        seeds.slice(0, MAX_BECAUSE_ROWS).map(async (seed) => {
          const items = await getRecommendations(seed.id, 20, w1Ref.current, w2Ref.current);
          return { seed, items: items.filter((it) => it.id !== seed.id && !favIds.has(it.id)) };
        })
      );
      return results
        .filter((r) => r.items.length >= MIN_ITEMS)
        .map((r) => ({ key: r.seed.id, seedTitle: r.seed.title, seedGenres: r.seed.genres, items: r.items }));
    };

    const update = async () => {
      const [because, session] = await Promise.all([
        fetchBecauseRows(),
        sessionRecommend({
          itemIds: seeds.map((f) => f.id),
          userRatings,
          w1: w1Ref.current,
          w2: w2Ref.current,
          limit: 80,
          filterType,
        }),
        wait(MIN_UPDATE_MS),
      ]);

      let items = session.items.filter((item) => !favIds.has(item.id));
      const fromSession = items.length > 0;
      if (!fromSession) items = await fetchPerItemFallback();
      await waitForFavoriteToClose();
      if (lastFavKey.current !== favKey) return;

      if (items.length === 0) {
        setResult({ key: favKey, ok: false, newCount: 0 });
        return;
      }

      const reasons: Record<string, string> = {};
      for (const item of items) {
        const reason = findBestReason(item, favorites, userRatings);
        if (reason) reasons[item.id] = reason;
      }

      const shown = new Set((recsRef.current ?? defaultItems).slice(0, RECOMMENDED_ROW_SIZE).map((i) => i.id));
      const ids = new Set(items.map((i) => i.id));
      const meta = fromSession ? session.mathMetadata.filter((m) => ids.has(m.id)) : [];
      const ranked = rankItems(items, meta, w1Ref.current, w2Ref.current);

      setRawItems(items);
      setRawMeta(meta);
      setRecs(ranked.map(({ item }) => item));
      setReasonMap(reasons);
      setBecauseRows(because);
      setResult({
        key: favKey,
        ok: true,
        newCount: ranked.slice(0, RECOMMENDED_ROW_SIZE).filter(({ item }) => !shown.has(item.id)).length,
      });
    };

    update();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, userRatings, filterType]);

  // ── Re-rank client-side whenever w1/w2 changes (no new API call) ──
  useEffect(() => {
    w1Ref.current = w1;
    w2Ref.current = w2;

    if (!rawItems || rawItems.length === 0) return;

    const scored = rankItems(rawItems, rawMeta, w1, w2);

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

  // ── Reorder genre rows by preference, then intersperse "Because you liked X" rows ──
  const orderedEntries = useMemo<Entry[]>(() => {
    const recommendedRow = rows.find((r) => !r.terms);
    const genreRows       = rows.filter((r) => r.terms);

    let orderedGenreRows = genreRows;
    if (isPersonalized) {
      const scored = genreRows.map((row, idx) => {
        let score = 0;
        for (const fav of favorites) {
          const matches = fav.genres.some((g) =>
            row.terms!.some((t) => g.toLowerCase().includes(t))
          );
          if (matches) score += userRatings[fav.id] ?? 4;
        }
        return { row, score, idx };
      });
      scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
      orderedGenreRows = scored.map((s) => s.row);
    }

    const entries: Entry[] = [];
    if (recommendedRow) entries.push({ kind: "config", row: recommendedRow });

    const usedBecause = new Set<string>();
    if (isPersonalized) {
      for (const genreRow of orderedGenreRows) {
        entries.push({ kind: "config", row: genreRow });
        for (const because of becauseRows) {
          if (usedBecause.has(because.key)) continue;
          const overlap = because.seedGenres.some((g) =>
            genreRow.terms!.some((t) => g.toLowerCase().includes(t))
          );
          if (overlap) {
            entries.push({ kind: "because", data: because });
            usedBecause.add(because.key);
          }
        }
      }
    } else {
      for (const genreRow of orderedGenreRows) entries.push({ kind: "config", row: genreRow });
    }

    const leftovers = becauseRows.filter((b) => !usedBecause.has(b.key));
    if (leftovers.length > 0) {
      const insertAt = recommendedRow ? 1 : 0;
      entries.splice(insertAt, 0, ...leftovers.map((b) => ({ kind: "because" as const, data: b })));
    }

    return entries;
  }, [rows, isPersonalized, favorites, userRatings, becauseRows]);

  return (
    <>
      {lastAction && lastAction !== initialAction && (
        <RecommendationStatus action={lastAction.label} updating={updating} result={result} />
      )}
      {orderedEntries.map((entry) => {
        if (entry.kind === "because") {
          const { key, seedTitle, items } = entry.data;
          return (
            <CatalogRow key={`because-${key}`} title={`Because you liked ${seedTitle}`} items={items} updating={updating} />
          );
        }

        const { title, personalizedTitle, terms } = entry.row;
        let items: MediaItem[];
        let isPersonalizedRow = isPersonalized;

        if (!terms) {
          // "Recommended for You" — top personalized matches, always a full row
          items = isPersonalized ? recs!.slice(0, RECOMMENDED_ROW_SIZE) : defaultItems;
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
            updating={updating && (!terms || isPersonalizedRow)}
            scoreMap={isPersonalizedRow ? scoreMap : undefined}
            reasonMap={isPersonalizedRow ? reasonMap : undefined}
          />
        );
      })}
    </>
  );
}
