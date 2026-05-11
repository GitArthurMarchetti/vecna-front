import FavoriteRow from "@/app/components/FavoriteRow";
import MediaCard from "@/app/components/MediaCard";
import { getMediaPage } from "@/app/lib/api";
import { byGenre, dedupe, slugToTerm } from "@/app/lib/catalog";

export default async function GenrePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const term  = slugToTerm(slug);
  const label = term.replace(/\b\w/g, (c) => c.toUpperCase());

  const [rawMovies, rawGames] = await Promise.all([
    getMediaPage("MOVIE", 0, 100),
    getMediaPage("GAME", 0, 50),
  ]);

  const all   = [...rawMovies, ...rawGames].filter((m) => m.title);
  const items = dedupe(byGenre(all, term)).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

  return (
    <div className="px-4 sm:px-6 md:px-10 lg:px-20 py-10">
      <FavoriteRow />

      <h1 className="text-2xl font-bold text-white mb-8 mt-4">{label}</h1>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 lg:gap-5">
        {items.map((item) => (
          <MediaCard key={item.id} item={item} />
        ))}
      </div>

      {items.length === 0 && (
        <p className="text-zinc-600 text-sm">No titles found for this genre.</p>
      )}
    </div>
  );
}
