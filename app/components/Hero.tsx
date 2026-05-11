"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

type Movie = {
  id: number;
  title: string;
  description: string;
  backdrop: string;
  fallback: string;
  genres: string[];
  year: number;
  rating: number;
};

// Placeholder — replaced by backend /api/featured (5 daily picks seeded by date)
const FEATURED: Movie[] = [
  {
    id: 1,
    title: "Dune: Part Two",
    description:
      "Paul Atreides unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the known universe, he endeavors to prevent a terrible future only he can foresee.",
    backdrop: "https://image.tmdb.org/t/p/original/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    fallback: "linear-gradient(135deg, #78350f 0%, #1c1917 60%)",
    genres: ["Sci-Fi", "Adventure"],
    year: 2024,
    rating: 8.5,
  },
  {
    id: 2,
    title: "Interstellar",
    description:
      "When Earth becomes uninhabitable in the future, a farmer and ex-NASA pilot, Cooper, is tasked to pilot a spacecraft, along with a team of researchers, to find a new planet for humans.",
    backdrop: "https://image.tmdb.org/t/p/original/xJHokMbljvjADYdit5fK5VQsXEG.jpg",
    fallback: "linear-gradient(135deg, #0c1445 0%, #09090b 60%)",
    genres: ["Sci-Fi", "Drama"],
    year: 2014,
    rating: 8.7,
  },
  {
    id: 3,
    title: "Blade Runner 2049",
    description:
      "Thirty years after the events of the first film, a new blade runner unearths a long-buried secret that has the potential to plunge what's left of society into chaos.",
    backdrop: "https://image.tmdb.org/t/p/original/ilRyazdMJwN05exqhwK4tMKBYZs.jpg",
    fallback: "linear-gradient(135deg, #164e63 0%, #1c1917 60%)",
    genres: ["Sci-Fi", "Neo-Noir"],
    year: 2017,
    rating: 8.0,
  },
  {
    id: 4,
    title: "Arrival",
    description:
      "A linguist is recruited by the military to communicate with alien lifeforms after twelve mysterious spacecraft appear around the world. As tensions rise worldwide, she races against time to find a way to talk to them.",
    backdrop: "https://image.tmdb.org/t/p/original/8kpAfTQx7TKxVL06oLYQSMbPkUw.jpg",
    fallback: "linear-gradient(135deg, #1e3a5f 0%, #09090b 60%)",
    genres: ["Sci-Fi", "Mystery"],
    year: 2016,
    rating: 7.9,
  },
  {
    id: 5,
    title: "The Matrix",
    description:
      "When a beautiful stranger leads computer hacker Neo to a forbidding underworld, he discovers the shocking truth — the life he knows is the elaborate deception of an evil cyber-intelligence.",
    backdrop: "https://image.tmdb.org/t/p/original/fNG7i7RqMErkcqhohV2a6cV1Ehy.jpg",
    fallback: "linear-gradient(135deg, #052e16 0%, #09090b 60%)",
    genres: ["Sci-Fi", "Action"],
    year: 1999,
    rating: 8.7,
  },
];

const SLIDE_DURATION = 7000;
const FADE_DURATION = 600;

export default function Hero() {
  const [current, setCurrent] = useState(0);
  const [fading, setFading] = useState(false);
  const [imgErrors, setImgErrors] = useState<Set<number>>(new Set());

  const goTo = useCallback((index: number) => {
    setFading(true);
    setTimeout(() => {
      setCurrent(index);
      setFading(false);
    }, FADE_DURATION);
  }, []);

  const next = useCallback(
    () => goTo((current + 1) % FEATURED.length),
    [current, goTo]
  );

  const prev = useCallback(
    () => goTo((current - 1 + FEATURED.length) % FEATURED.length),
    [current, goTo]
  );

  useEffect(() => {
    const timer = setInterval(next, SLIDE_DURATION);
    return () => clearInterval(timer);
  }, [next]);

  const movie = FEATURED[current];

  return (
    <section className="relative w-full h-[90vh] overflow-hidden -mt-16">
      {/* Backdrops — all mounted, crossfade via opacity */}
      {FEATURED.map((m, i) => (
        <div
          key={m.id}
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: i === current ? (fading ? 0 : 1) : 0 }}
        >
          {imgErrors.has(m.id) ? (
            <div className="absolute inset-0" style={{ background: m.fallback }} />
          ) : (
            <Image
              src={m.backdrop}
              alt={m.title}
              fill
              unoptimized
              priority={i === 0}
              className="object-cover object-top"
              onError={() =>
                setImgErrors((prev) => new Set(prev).add(m.id))
              }
            />
          )}
        </div>
      ))}

      {/* Left gradient — text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/50 to-transparent" />

      {/* Top gradient — blends into header */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />

      {/* Bottom gradient — transition to page background */}
      <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black via-black/80 to-transparent" />

      {/* Content */}
      <div
        className="absolute inset-0 flex flex-col justify-end pb-28 px-20 transition-opacity duration-500"
        style={{ opacity: fading ? 0 : 1 }}
      >
        <div className="flex gap-2 mb-5">
          {movie.genres.map((g) => (
            <span
              key={g}
              className="text-[11px] uppercase tracking-widest text-zinc-400 border border-zinc-700 rounded-full px-3 py-1"
            >
              {g}
            </span>
          ))}
        </div>

        <h1 className="text-7xl font-bold text-white leading-none mb-5 max-w-2xl drop-shadow-2xl">
          {movie.title}
        </h1>

        <p className="text-zinc-300 text-base leading-relaxed max-w-xl mb-8 line-clamp-3">
          {movie.description}
        </p>

        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 bg-white text-black text-sm font-bold px-7 py-3 rounded-full hover:bg-zinc-100 transition-colors duration-200">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Watch
          </button>

          <button className="flex items-center gap-2 border border-zinc-600 text-white text-sm font-semibold px-7 py-3 rounded-full hover:border-violet-500 hover:text-violet-400 transition-all duration-200">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add to Session
          </button>

          <div className="flex items-center gap-3 ml-2 text-sm">
            <span className="text-zinc-500">{movie.year}</span>
            <span className="text-zinc-700">·</span>
            <span className="text-violet-400 font-semibold">★ {movie.rating}</span>
          </div>
        </div>
      </div>

      {/* Dots */}
      <div className="absolute bottom-10 right-20 flex items-center gap-2">
        {FEATURED.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            aria-label={`Slide ${i + 1}`}
            className="rounded-full transition-all duration-300"
            style={{
              width: i === current ? 24 : 8,
              height: 8,
              background: i === current ? "#fff" : "#52525b",
            }}
          />
        ))}
      </div>

      {/* Arrows */}
      <button
        onClick={prev}
        aria-label="Previous"
        className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-white transition-colors duration-200"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      <button
        onClick={next}
        aria-label="Next"
        className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-white transition-colors duration-200"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </section>
  );
}
