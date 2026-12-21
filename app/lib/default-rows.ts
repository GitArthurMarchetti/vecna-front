import { getBestRated, type MediaItem } from "./api";
import { quality } from "./catalog";

// The best rated films of the catalog and of each genre, without repeats, best first.
export async function getDefaultItems(genres: string[]): Promise<MediaItem[]> {
  const pages = await Promise.all([getBestRated(), ...genres.map((genre) => getBestRated({ genre }))]);
  const byId = new Map<string, MediaItem>();
  for (const page of pages) {
    for (const item of page?.content ?? []) byId.set(item.id, item);
  }
  return [...byId.values()].sort((a, b) => quality(b) - quality(a));
}
