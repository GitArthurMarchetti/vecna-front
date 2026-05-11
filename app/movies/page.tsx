import CatalogRow from "@/app/components/CatalogRow";
import FavoriteRow from "@/app/components/FavoriteRow";
import Hero from "@/app/components/Hero";
import { getFeatured, getMediaPage } from "@/app/lib/api";
import { byGenre, mix } from "@/app/lib/catalog";

export default async function MoviesPage() {
  const [featured, raw] = await Promise.all([
    getFeatured("MOVIE"),
    getMediaPage("MOVIE", 0, 100),
  ]);

  const movies = raw.filter((m) => m.title);

  return (
    <div>
      <Hero movies={featured} />
      <section className="py-8 space-y-10 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12 lg:space-y-12">
        <FavoriteRow />
        <CatalogRow title="All Movies"        items={mix(movies)} />
        <CatalogRow title="Top Rated"         items={mix(movies, 24)} />
        <CatalogRow title="Action"            items={mix(byGenre(movies, "action"))} />
        <CatalogRow title="Adventure"         items={mix(byGenre(movies, "adventure"))} />
        <CatalogRow title="Science Fiction"   items={mix(byGenre(movies, "science fiction"))} />
        <CatalogRow title="Horror"            items={mix(byGenre(movies, "horror"))} />
        <CatalogRow title="Fantasy"           items={mix(byGenre(movies, "fantasy"))} />
        <CatalogRow title="Drama"             items={mix(byGenre(movies, "drama"))} />
        <CatalogRow title="Thriller & Crime"  items={mix(byGenre(movies, "thriller", "crime"))} />
        <CatalogRow title="Comedy"            items={mix(byGenre(movies, "comedy"))} />
        <CatalogRow title="Animation"         items={mix(byGenre(movies, "animation"))} />
        <CatalogRow title="Documentary"       items={mix(byGenre(movies, "documentary"))} />
      </section>
    </div>
  );
}
