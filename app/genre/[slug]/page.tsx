import Link from "next/link";
import CatalogUnavailable from "@/app/components/CatalogUnavailable";
import FavoriteRow from "@/app/components/FavoriteRow";
import MediaCard from "@/app/components/MediaCard";
import { getBestRated } from "@/app/lib/api";
import { slugToTerm } from "@/app/lib/catalog";

const PAGE_SIZE = 40;

export default async function GenrePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const page  = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  const term  = slugToTerm(decodeURIComponent(slug));
  const label = term.replace(/\b\w/g, (c) => c.toUpperCase());

  const result = await getBestRated({ genre: term, page: page - 1, size: PAGE_SIZE });
  const pageLink = "rounded-full border border-zinc-700 px-5 py-2 text-white hover:border-violet-500 transition-colors";

  return (
    <div className="px-4 sm:px-6 md:px-10 lg:px-20 py-10">
      <FavoriteRow />

      <h1 className="text-2xl font-bold text-white mb-8 mt-4">{label}</h1>

      {!result && <CatalogUnavailable />}
      {result?.content.length === 0 && (
        <p className="text-zinc-400 text-sm">No titles found for this genre.</p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 lg:gap-5">
        {result?.content.map((item) => (
          <MediaCard key={item.id} item={item} />
        ))}
      </div>

      {result && result.totalPages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-center gap-6 mt-12 text-sm text-zinc-400">
          {page > 1 && <Link href={`/genre/${slug}?page=${page - 1}`} className={pageLink}>Previous</Link>}
          <span className="tabular-nums">{page} of {result.totalPages}</span>
          {page < result.totalPages && <Link href={`/genre/${slug}?page=${page + 1}`} className={pageLink}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
