import CatalogRow from "@/app/components/CatalogRow";
import FavoriteRow from "@/app/components/FavoriteRow";
import { getMediaPage } from "@/app/lib/api";
import { byGenre, mix } from "@/app/lib/catalog";

export default async function GamesPage() {
  const raw = await getMediaPage("GAME", 0, 50);
  const games = raw.filter((m) => m.title);

  return (
    <div>
      <section className="py-8 space-y-10 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12 lg:space-y-12">
        <FavoriteRow />
        <CatalogRow title="All Games"         items={mix(games)} />
        <CatalogRow title="Top Rated"         items={mix(games, 24)} />
        <CatalogRow title="Action"            items={mix(byGenre(games, "action", "shooter"))} />
        <CatalogRow title="Adventure"         items={mix(byGenre(games, "adventure"))} />
        <CatalogRow title="RPG"               items={mix(byGenre(games, "role-playing", "rpg"))} />
        <CatalogRow title="Strategy"          items={mix(byGenre(games, "strategy"))} />
        <CatalogRow title="Horror"            items={mix(byGenre(games, "horror"))} />
        <CatalogRow title="Fighting"          items={mix(byGenre(games, "fighting"))} />
        <CatalogRow title="Sports & Racing"   items={mix(byGenre(games, "sport", "racing"))} />
        <CatalogRow title="Puzzle"            items={mix(byGenre(games, "puzzle"))} />
        <CatalogRow title="Platform"          items={mix(byGenre(games, "platform"))} />
      </section>
    </div>
  );
}
