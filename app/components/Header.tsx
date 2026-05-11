"use client";

import { useEffect, useRef, useState } from "react";

const GENRES = [
  "Action", "Adventure", "Animation", "Comedy", "Crime",
  "Documentary", "Drama", "Fantasy", "Horror", "Mystery",
  "Romance", "Sci-Fi", "Thriller", "Western",
  "RPG", "Strategy", "Sports", "Puzzle", "Simulation", "Fighting",
];

export default function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [genreOpen, setGenreOpen] = useState(false);

  const genreRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (genreRef.current && !genreRef.current.contains(e.target as Node)) {
        setGenreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleSearch() {
    setSearchOpen((prev) => {
      if (prev) setSearchValue("");
      return !prev;
    });
  }

  return (
    <header className="fixed top-0 left-20 right-20 z-50 flex items-center justify-between px-10 h-16 bg-black/90 backdrop-blur-md border border-white/5 rounded-b-2xl">
      {/* Logo */}
      <span className="text-xl font-bold tracking-[0.3em] text-white uppercase shrink-0">
        Vecna
      </span>

      {/* Nav */}
      <nav className="flex items-center gap-7 text-sm font-medium text-zinc-400">
        <a href="#" className="hover:text-white transition-colors duration-200">
          Movies
        </a>
        <a href="#" className="hover:text-white transition-colors duration-200">
          Series
        </a>
        <a href="#" className="hover:text-white transition-colors duration-200">
          Games
        </a>

        {/* Genre grid icon + dropdown */}
        <div ref={genreRef} className="relative">
          <button
            onClick={() => setGenreOpen((prev) => !prev)}
            aria-label="Browse genres"
            className="text-zinc-400 hover:text-white transition-colors duration-200 flex items-center"
          >
            <svg width="16" height="16" viewBox="0 0 18 18" fill="currentColor">
              <circle cx="3"  cy="3"  r="1.5" />
              <circle cx="9"  cy="3"  r="1.5" />
              <circle cx="15" cy="3"  r="1.5" />
              <circle cx="3"  cy="9"  r="1.5" />
              <circle cx="9"  cy="9"  r="1.5" />
              <circle cx="15" cy="9"  r="1.5" />
              <circle cx="3"  cy="15" r="1.5" />
              <circle cx="9"  cy="15" r="1.5" />
              <circle cx="15" cy="15" r="1.5" />
            </svg>
          </button>

          {/* Dropdown */}
          <div
            className={`absolute top-9 left-1/2 -translate-x-1/2 w-72 bg-zinc-900/95 backdrop-blur-sm border border-white/10 rounded-2xl p-4 flex flex-wrap gap-2 shadow-2xl transition-all duration-200 origin-top ${
              genreOpen
                ? "opacity-100 scale-100 pointer-events-auto"
                : "opacity-0 scale-95 pointer-events-none"
            }`}
          >
            <p className="w-full text-[10px] uppercase tracking-widest text-zinc-600 mb-1">
              Genres
            </p>
            {GENRES.map((genre) => (
              <button
                key={genre}
                className="text-xs text-zinc-400 hover:text-white border border-zinc-700 hover:border-violet-500 rounded-full px-3 py-1 transition-all duration-150"
              >
                {genre}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Right */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="flex items-center gap-2">
          <div
            className={`overflow-hidden transition-all duration-300 ease-out ${
              searchOpen
                ? "w-52 opacity-100 translate-x-0"
                : "w-0 opacity-0 translate-x-4"
            }`}
          >
            <input
              ref={inputRef}
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search titles..."
              className="w-full bg-transparent border-b border-zinc-600 focus:border-violet-500 text-white text-sm placeholder:text-zinc-600 outline-none py-0.5 transition-colors duration-200"
            />
          </div>

          <button
            onClick={toggleSearch}
            aria-label="Toggle search"
            className="text-zinc-400 hover:text-white transition-colors duration-200 shrink-0"
          >
            {searchOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6"  x2="6"  y2="18" />
                <line x1="6"  y1="6"  x2="18" y2="18" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            )}
          </button>
        </div>

        {/* Math View pill */}
        <button className="text-xs font-semibold tracking-widest uppercase px-4 py-1.5 rounded-full border border-violet-500/60 text-violet-400 hover:bg-violet-500/10 hover:border-violet-400 transition-all duration-200 shrink-0">
          Math View
        </button>
      </div>
    </header>
  );
}
