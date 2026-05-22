"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { searchMedia, type MediaItem } from "@/app/lib/api";
import MediaCard from "@/app/components/MediaCard";

function SearchResults() {
  const params = useSearchParams();
  const q      = params.get("q") ?? "";

  const [results, setResults] = useState<MediaItem[]>([]);
  const [searched, setSearched] = useState("");

  // isLoading: query is long enough but results haven't come back yet
  const isLoading = q.trim().length >= 2 && searched !== q;

  useEffect(() => {
    if (q.trim().length < 2) return;
    let cancelled = false;
    searchMedia(q).then((r) => {
      if (!cancelled) {
        setResults(r);
        setSearched(q);
      }
    });
    return () => { cancelled = true; };
  }, [q]);

  if (q.trim().length < 2) {
    return (
      <section className="py-8 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12">
        <p className="text-zinc-500 text-sm">Type at least 2 characters to search.</p>
      </section>
    );
  }

  return (
    <section className="py-8 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12">
      <h1 className="text-white text-xl font-bold mb-1">
        Search results for &ldquo;<span className="text-violet-400">{q}</span>&rdquo;
      </h1>

      {isLoading && (
        <div className="flex flex-wrap gap-3 mt-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="w-32 sm:w-40 md:w-48 lg:w-56 h-48 sm:h-56 md:h-72 lg:h-80 rounded-xl bg-white/[0.04] animate-pulse" />
          ))}
        </div>
      )}

      {!isLoading && searched === q && results.length === 0 && (
        <p className="text-zinc-500 text-sm mt-8">No results found.</p>
      )}

      {!isLoading && results.length > 0 && (
        <>
          <p className="text-zinc-600 text-sm mt-1 mb-8">{results.length} title{results.length !== 1 ? "s" : ""}</p>
          <div className="flex flex-wrap gap-3">
            {results.map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchResults />
    </Suspense>
  );
}
