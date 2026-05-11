"use client";

import { useEffect, useRef, useState } from "react";
import { getRecommendations, type MediaItem } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";
import { byGenre } from "@/app/lib/catalog";
import CatalogRow from "./CatalogRow";

export type RowConfig = {
  title: string;
  personalizedTitle?: string; // title shown when content is personalized
  terms?: string[];           // genre filter terms; omit = all items
};

type Props = {
  rows: RowConfig[];
  defaultItems: MediaItem[];
  filterType?: "MOVIE" | "GAME";
};

const MAX_SEEDS = 5;
const MIN_ITEMS = 4;

export default function PersonalizedRows({ rows, defaultItems, filterType }: Props) {
  const { favorites, userRatings } = useSession();
  const [recs, setRecs]            = useState<MediaItem[] | null>(null);
  const lastKey                    = useRef("");

  useEffect(() => {
    if (favorites.length === 0) {
      setRecs(null);
      lastKey.current = "";
      return;
    }

    const key = [...favorites].map((f) => f.id).sort().join(",");
    if (key === lastKey.current) return;
    lastKey.current = key;

    const favIds = new Set(favorites.map((f) => f.id));

    const seeds = [...favorites]
      .sort((a, b) => {
        const ra = (userRatings[a.id] ?? 0) * 10 + (a.rating ?? 0);
        const rb = (userRatings[b.id] ?? 0) * 10 + (b.rating ?? 0);
        return rb - ra;
      })
      .slice(0, MAX_SEEDS);

    const movieFavs = favorites.filter((f) => f.type === "MOVIE").length;
    const gameFavs  = favorites.filter((f) => f.type === "GAME").length;
    const favTotal  = movieFavs + gameFavs;
    const movieW    = favTotal > 0 ? movieFavs / favTotal : 0.5;
    const gameW     = favTotal > 0 ? gameFavs  / favTotal : 0.5;

    Promise.all(seeds.map((f) => getRecommendations(f.id, 20))).then((results) => {
      const freq = new Map<string, { item: MediaItem; count: number }>();
      for (const list of results) {
        for (const item of list) {
          if (favIds.has(item.id)) continue;
          if (filterType && item.type !== filterType) continue;
          const typeWeight = filterType ? 1 : (item.type === "MOVIE" ? movieW : gameW);
          const entry = freq.get(item.id);
          if (entry) entry.count += typeWeight;
          else freq.set(item.id, { item, count: typeWeight });
        }
      }

      const sorted = Array.from(freq.values())
        .sort((a, b) => b.count - a.count || (b.item.rating ?? 0) - (a.item.rating ?? 0))
        .map(({ item }) => item);

      setRecs(sorted);
    });
  }, [favorites, userRatings, filterType]);

  const isPersonalized = favorites.length > 0 && recs !== null;
  const source         = isPersonalized ? recs! : defaultItems;

  return (
    <>
      {rows.map(({ title, personalizedTitle, terms }) => {
        const items = terms ? byGenre(source, ...terms) : source;
        if (items.length < MIN_ITEMS) return null;
        const label = isPersonalized && personalizedTitle ? personalizedTitle : title;
        return <CatalogRow key={title} title={label} items={items} />;
      })}
    </>
  );
}
