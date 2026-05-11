"use client";

import { type MediaItem } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

const SLIDE_DURATION = 7000;
const FADE_DURATION = 600;

// Deterministic fallback gradient from title string
function fallbackGradient(title: string): string {
  const hue = title.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return `linear-gradient(135deg, hsl(${hue},45%,12%) 0%, #000 70%)`;
}

// TMDB poster path → large backdrop-sized image
function backdropUrl(posterUrl: string | null): string | null {
  if (!posterUrl) return null;
  return posterUrl.replace("/w500/", "/w1280/");
}

export default function Hero({ movies }: { movies: MediaItem[] }) {
  const [current, setCurrent] = useState(0);
  const [fading, setFading] = useState(false);
  const [imgErrors, setImgErrors] = useState<Set<string>>(new Set());
  const { isFavorited, toggleFavorite } = useSession();

  const goTo = useCallback((index: number) => {
    setFading(true);
    setTimeout(() => {
      setCurrent(index);
      setFading(false);
    }, FADE_DURATION);
  }, []);

  const next = useCallback(() => goTo((current + 1) % movies.length), [current, goTo, movies.length]);
  const prev = useCallback(() => goTo((current - 1 + movies.length) % movies.length), [current, goTo, movies.length]);

  useEffect(() => {
    if (movies.length === 0) return;
    const timer = setInterval(next, SLIDE_DURATION);
    return () => clearInterval(timer);
  }, [next, movies.length]);

  if (movies.length === 0) return null;

  const movie = movies[current];

  return (
    <section className="relative w-full overflow-hidden -mt-16 h-[65vh] sm:h-[75vh] lg:h-[90vh]">
      {/* Backdrops */}
      {movies.map((m, i) => {
        const src = backdropUrl(m.posterUrl);
        const hasError = imgErrors.has(m.id);
        return (
          <div key={m.id} className="absolute inset-0 transition-opacity duration-700"
            style={{ opacity: i === current ? (fading ? 0 : 1) : 0 }}>
            {!src || hasError ? (
              <div className="absolute inset-0" style={{ background: fallbackGradient(m.title) }} />
            ) : (
              <Image src={src} alt={m.title} fill unoptimized priority={i === 0}
                className="object-cover object-top"
                onError={() => setImgErrors((prev) => new Set(prev).add(m.id))}
              />
            )}
          </div>
        );
      })}

      {/* Gradients */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/50 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent h-48 sm:h-56 lg:h-72" />

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-end transition-opacity duration-500
          px-4 pb-16 sm:px-6 sm:pb-20 md:px-10 md:pb-24 lg:px-20 lg:pb-28"
        style={{ opacity: fading ? 0 : 1 }}>

        <div className="hidden sm:flex gap-2 mb-4 lg:mb-5">
          {movie.genres.slice(0, 3).map((g) => (
            <span key={g} className="text-[11px] uppercase tracking-widest text-zinc-400 border border-zinc-700 rounded-full px-3 py-1">{g}</span>
          ))}
        </div>

        <h1 className="font-bold text-white leading-none drop-shadow-2xl
          text-4xl mb-3 max-w-xs sm:text-5xl sm:mb-4 sm:max-w-lg md:text-6xl lg:text-7xl lg:mb-5 lg:max-w-2xl">
          {movie.title}
        </h1>

        <p className="hidden sm:block text-zinc-300 leading-relaxed line-clamp-3
          text-sm max-w-sm mb-6 md:text-base md:max-w-xl md:mb-8">
          {movie.summary}
        </p>

        <div className="flex items-center gap-3 sm:gap-4">
          <button className="flex items-center gap-2 bg-white text-black font-bold rounded-full hover:bg-zinc-100 transition-colors duration-200
            text-xs px-5 py-2.5 sm:text-sm sm:px-7 sm:py-3">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Watch
          </button>

          <button
            onClick={() => toggleFavorite(movie)}
            className="flex items-center gap-2 border font-semibold rounded-full transition-all duration-200
              text-xs px-5 py-2.5 sm:text-sm sm:px-7 sm:py-3"
            style={isFavorited(movie.id)
              ? { borderColor: "#a78bfa", color: "#a78bfa" }
              : { borderColor: "#52525b", color: "#fff" }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24"
              fill={isFavorited(movie.id) ? "#a78bfa" : "none"}
              stroke={isFavorited(movie.id) ? "#a78bfa" : "currentColor"}
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            {isFavorited(movie.id) ? "Saved" : "Save"}
          </button>

          <div className="hidden sm:flex items-center gap-3 ml-1 text-sm">
            {movie.releaseYear && <span className="text-zinc-500">{movie.releaseYear}</span>}
            <span className="text-zinc-700">·</span>
            {movie.rating && <span className="text-violet-400 font-semibold">★ {movie.rating.toFixed(1)}</span>}
          </div>
        </div>
      </div>

      {/* Dots */}
      <div className="absolute flex items-center gap-2 bottom-6 right-4 sm:bottom-8 sm:right-6 lg:bottom-10 lg:right-20">
        {movies.map((_, i) => (
          <button key={i} onClick={() => goTo(i)} aria-label={`Slide ${i + 1}`}
            className="rounded-full transition-all duration-300"
            style={{ width: i === current ? 24 : 8, height: 8, background: i === current ? "#fff" : "#52525b" }}
          />
        ))}
      </div>

      <button onClick={prev} aria-label="Previous"
        className="hidden sm:block absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-white transition-colors duration-200">
        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      <button onClick={next} aria-label="Next"
        className="hidden sm:block absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-white transition-colors duration-200">
        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </section>
  );
}
