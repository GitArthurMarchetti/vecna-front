import type { MediaItem } from "./api";

const EDITION_RE = new RegExp(
  [
    String.raw`\s*[-–—:]\s*(the\s+)?(complete|goty|game of the year|definitive|ultimate|` +
    String.raw`enhanced|remastered|deluxe|gold|royal|platinum|anniversary|legendary|` +
    String.raw`premium|extended|special|collector'?s?|director'?s? cut)\s*(edition|cut|pack|version|collection)?\s*$`,
    String.raw`\s+(complete|goty|definitive|ultimate|enhanced|remastered|deluxe|gold|` +
    String.raw`royal|platinum|anniversary|legendary|premium|extended|special|collector'?s?)\s*(edition|cut|pack|version|collection)\s*$`,
    String.raw`\s*[-–—]\s*(dlc|expansion|episode \d+|season pass|bundle|content pack)\s*$`,
  ].join("|"),
  "i"
);

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(EDITION_RE, "").trim();
}

export function dedupe(items: MediaItem[]): MediaItem[] {
  const best = new Map<string, MediaItem>();
  for (const item of items) {
    const key = normalizeTitle(item.title);
    const prev = best.get(key);
    if (!prev || (item.rating ?? 0) > (prev.rating ?? 0)) best.set(key, item);
  }
  return Array.from(best.values());
}

export function mix(items: MediaItem[], limit = 24): MediaItem[] {
  return dedupe(items)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, limit);
}

export function byGenre(items: MediaItem[], ...terms: string[]): MediaItem[] {
  return items.filter((m) =>
    m.genres.some((g) => terms.some((t) => g.toLowerCase().includes(t)))
  );
}

export function genreToSlug(genre: string): string {
  return genre.toLowerCase().replace(/\s+/g, "-");
}

export function slugToTerm(slug: string): string {
  return slug.replace(/-/g, " ");
}

const MAX_SEEDS = 5;

// The favorites that recommendations are based on: the best rated ones.
export function pickSeeds(favorites: MediaItem[], userRatings: Record<string, number>): MediaItem[] {
  const score = (film: MediaItem) => (userRatings[film.id] ?? 0) * 10 + (film.rating ?? 0);
  return [...favorites].sort((a, b) => score(b) - score(a)).slice(0, MAX_SEEDS);
}
