import CatalogRow from "./components/CatalogRow";
import FavoriteRow from "./components/FavoriteRow";
import Hero from "./components/Hero";
import { getFeatured, getMediaPage } from "./lib/api";
import { byGenre, mix } from "./lib/catalog";

export default async function Home() {
  const [featured, rawMovies, rawGames] = await Promise.all([
    getFeatured(),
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
        <CatalogRow title="Trending"          items={mix(all)} />
        <CatalogRow title="Action"            items={mix(byGenre(all, "action", "shooter"))} />
        <CatalogRow title="Adventure"         items={mix(byGenre(all, "adventure"))} />
        <CatalogRow title="Science Fiction"   items={mix(byGenre(all, "science fiction", "sci-fi"))} />
        <CatalogRow title="Horror"            items={mix(byGenre(all, "horror"))} />
        <CatalogRow title="Fantasy & RPG"     items={mix(byGenre(all, "fantasy", "role-playing", "rpg"))} />
        <CatalogRow title="Drama"             items={mix(byGenre(all, "drama"))} />
        <CatalogRow title="Thriller & Crime"  items={mix(byGenre(all, "thriller", "crime"))} />
        <CatalogRow title="Strategy"          items={mix(byGenre(all, "strategy"))} />
        <CatalogRow title="Comedy"            items={mix(byGenre(all, "comedy"))} />
      </section>
    </div>
  );
}
