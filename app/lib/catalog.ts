import type { MediaItem } from "./api";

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

// Same rule as the API: 0 means no votes, and 9 or more only appears with a handful of votes.
export function quality(item: MediaItem): number {
  const rating = item.rating ?? 0;
  return rating > 0 && rating < 9 ? rating : 5;
}
