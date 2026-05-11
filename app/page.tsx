import CatalogRow from "./components/CatalogRow";
import FavoriteRow from "./components/FavoriteRow";
import Hero from "./components/Hero";
import { getFeaturedMovies, getMediaPage, type MediaItem } from "./lib/api";

// Strips edition/DLC/version suffixes so "Game X: Complete Edition" and
// "Game X: GOTY Edition" collapse to the same key as "Game X".
const EDITION_RE = new RegExp(
  [
    // "- Complete Edition", ": Definitive Edition", etc.
    String.raw`\s*[-–—:]\s*(the\s+)?(complete|goty|game of the year|definitive|ultimate|` +
    String.raw`enhanced|remastered|deluxe|gold|royal|platinum|anniversary|legendary|` +
    String.raw`premium|extended|special|collector'?s?|director'?s? cut)\s*(edition|cut|pack|version|collection)?\s*$`,
    // " Complete Edition" without a separator
    String.raw`\s+(complete|goty|definitive|ultimate|enhanced|remastered|deluxe|gold|` +
    String.raw`royal|platinum|anniversary|legendary|premium|extended|special|collector'?s?)\s*(edition|cut|pack|version|collection)\s*$`,
    // DLC / expansion markers
    String.raw`\s*[-–—]\s*(dlc|expansion|episode \d+|season pass|bundle|content pack)\s*$`,
  ].join("|"),
  "i"
);

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(EDITION_RE, "").trim();
}

// Keep only the highest-rated item per normalized title.
function dedupe(items: MediaItem[]): MediaItem[] {
  const best = new Map<string, MediaItem>();
  for (const item of items) {
    const key = normalizeTitle(item.title);
    const prev = best.get(key);
    if (!prev || (item.rating ?? 0) > (prev.rating ?? 0)) best.set(key, item);
  }
  return Array.from(best.values());
}

function mix(items: MediaItem[], limit = 24) {
  return dedupe([...items])
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, limit);
}

function byGenre(items: MediaItem[], ...terms: string[]) {
  return items.filter((m) =>
    m.genres.some((g) => terms.some((t) => g.toLowerCase().includes(t)))
  );
}

export default async function Home() {
  const [featured, rawMovies, rawGames] = await Promise.all([
    getFeaturedMovies(),
    getMediaPage("MOVIE", 0, 100),
    getMediaPage("GAME", 0, 50),
  ]);

  const movies = rawMovies.filter((m) => m.title);
  const games  = rawGames.filter((m) => m.title);
  const all    = [...movies, ...games];

  return (
    <div>
      <Hero movies={featured} />

      <section className="py-8 space-y-10 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12 lg:space-y-12">
        <FavoriteRow />

        <CatalogRow title="Trending"           items={mix(all)} />
        <CatalogRow title="Action"             items={mix(byGenre(all, "action", "shooter"))} />
        <CatalogRow title="Adventure"          items={mix(byGenre(all, "adventure"))} />
        <CatalogRow title="Science Fiction"    items={mix(byGenre(all, "science fiction", "sci-fi"))} />
        <CatalogRow title="Horror"             items={mix(byGenre(all, "horror"))} />
        <CatalogRow title="Fantasy & RPG"      items={mix(byGenre(all, "fantasy", "role-playing", "rpg"))} />
        <CatalogRow title="Drama"              items={mix(byGenre(all, "drama"))} />
        <CatalogRow title="Thriller & Crime"   items={mix(byGenre(all, "thriller", "crime"))} />
        <CatalogRow title="Strategy"           items={mix(byGenre(all, "strategy"))} />
        <CatalogRow title="Comedy"             items={mix(byGenre(all, "comedy"))} />
      </section>
    </div>
  );
}
