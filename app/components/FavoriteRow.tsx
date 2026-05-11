"use client";

import { useEffect, useState } from "react";
import { getRecommendations, type MediaItem } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";
import CatalogRow from "./CatalogRow";

export default function FavoriteRow() {
  const { favorites } = useSession();
  const [recs, setRecs] = useState<MediaItem[]>([]);
  const [seedId, setSeedId] = useState<string | null>(null);

  // Use the most recently favorited item as seed
  const seed = favorites[favorites.length - 1] ?? null;

  useEffect(() => {
    if (!seed) {
      setRecs([]);
      setSeedId(null);
      return;
    }
    if (seed.id === seedId) return; // already fetched for this seed
    setSeedId(seed.id);
    getRecommendations(seed.id, 15).then(setRecs);
  }, [seed, seedId]);

  if (!seed || recs.length === 0) return null;

  return (
    <CatalogRow
      title={`Porque você favoritou "${seed.title}"`}
      items={recs}
    />
  );
}
