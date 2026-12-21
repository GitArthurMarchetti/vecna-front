"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { genreToSlug } from "@/app/lib/catalog";
import MathView from "@/app/components/MathView";
import MathIcon, { useMathActivity } from "@/app/components/MathIcon";

const NAV_LINKS = [
  { label: "Home",   href: "/"       },
  { label: "Movies", href: "/movies" },
];

export default function Header({ genres }: { genres: string[] }) {
  const [searchOpen, setSearchOpen]     = useState(false);
  const [searchValue, setSearchValue]   = useState("");
  const [genreOpen, setGenreOpen]       = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mathOpen, setMathOpen]         = useState(false);

  const { phase, markSeen } = useMathActivity();

  const pathname = usePathname();
  const router   = useRouter();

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

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileMenuOpen]);

  function toggleSearch() {
    setSearchOpen((prev) => {
      if (prev) setSearchValue("");
      return !prev;
    });
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && searchValue.trim().length >= 2) {
      router.push(`/search?q=${encodeURIComponent(searchValue.trim())}`);
      setSearchOpen(false);
      setSearchValue("");
    }
    if (e.key === "Escape") {
      setSearchOpen(false);
      setSearchValue("");
    }
  }

  function openMath() {
    setMathOpen(true);
    markSeen();
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  return (
    <>
      {/* ── Header bar ── */}
      <header className="fixed top-0 z-50 flex items-center justify-between h-16
        left-3 right-3 px-4
        sm:left-5 sm:right-5 sm:px-5
        md:left-10 md:right-10 md:px-8
        lg:left-20 lg:right-20 lg:px-10
        bg-black/90 backdrop-blur-md border border-white/5 rounded-b-2xl">

        {/* Logo */}
        <Link href="/" className="text-lg md:text-xl font-bold tracking-[0.3em] text-white uppercase shrink-0">
          Vecna
        </Link>

        {/* Desktop nav — md+ */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
          {NAV_LINKS.map(({ label, href }) => (
            <Link key={href} href={href}
              className={`hover:text-white transition-colors duration-200 ${
                pathname === href ? "text-white font-semibold" : ""
              }`}>
              {label}
            </Link>
          ))}

          {/* Genre dropdown */}
          <div ref={genreRef} className="relative">
            <button
              onClick={() => setGenreOpen((p) => !p)}
              aria-label="Browse genres"
              className="text-zinc-400 hover:text-white transition-colors duration-200 flex items-center"
            >
              <svg width="16" height="16" viewBox="0 0 18 18" fill="currentColor">
                <circle cx="3"  cy="3"  r="1.5" /><circle cx="9"  cy="3"  r="1.5" /><circle cx="15" cy="3"  r="1.5" />
                <circle cx="3"  cy="9"  r="1.5" /><circle cx="9"  cy="9"  r="1.5" /><circle cx="15" cy="9"  r="1.5" />
                <circle cx="3"  cy="15" r="1.5" /><circle cx="9"  cy="15" r="1.5" /><circle cx="15" cy="15" r="1.5" />
              </svg>
            </button>

            <div className={`absolute top-9 left-1/2 -translate-x-1/2 w-72 bg-zinc-900/95 backdrop-blur-sm border border-white/10 rounded-2xl p-4 flex flex-wrap gap-2 shadow-2xl transition-all duration-200 origin-top ${
              genreOpen ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"
            }`}>
              <p className="w-full text-[10px] uppercase tracking-widest text-zinc-600 mb-1">Genres</p>
              {genres.map((g) => (
                <Link key={g} href={`/genre/${genreToSlug(g)}`}
                  onClick={() => setGenreOpen(false)}
                  className="text-xs text-zinc-400 hover:text-white border border-zinc-700 hover:border-violet-500 rounded-full px-3 py-1 transition-all duration-150">
                  {g}
                </Link>
              ))}
            </div>
          </div>
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Search */}
          <div className="flex items-center gap-2">
            <div className={`overflow-hidden transition-all duration-300 ease-out ${
              searchOpen ? "w-32 sm:w-44 lg:w-52 opacity-100 translate-x-0" : "w-0 opacity-0 translate-x-4"
            }`}>
              <input
                ref={inputRef}
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search titles..."
                className="w-full bg-transparent border-b border-zinc-600 focus:border-violet-500 text-white text-sm placeholder:text-zinc-600 outline-none py-0.5 transition-colors duration-200"
              />
            </div>
            <button onClick={toggleSearch} aria-label="Toggle search" className="text-zinc-400 hover:text-white transition-colors duration-200 shrink-0">
              {searchOpen ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              )}
            </button>
          </div>

          {/* Math View — hidden on mobile */}
          <button
            onClick={openMath}
            data-phase={phase}
            className="math-button hidden md:flex items-center gap-2 text-xs font-semibold tracking-widest uppercase pl-3 pr-4 py-1.5 rounded-full border border-violet-500/60 text-violet-400 hover:bg-violet-500/10 hover:border-violet-400 shrink-0"
          >
            <MathIcon />
            Math View
          </button>

          {/* Hamburger — mobile only */}
          <button
            onClick={() => setMobileMenuOpen((p) => !p)}
            aria-label="Menu"
            data-phase={phase}
            className="math-menu md:hidden relative text-zinc-400 hover:text-white transition-colors duration-200"
          >
            {mobileMenuOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6"  x2="21" y2="6"  />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* ── Mobile full-screen menu ── */}
      <div className={`fixed inset-0 z-40 bg-black flex flex-col pt-20 px-6 pb-10 overflow-y-auto transition-all duration-300 md:hidden ${
        mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}>
        <nav className="flex flex-col gap-7 mb-10">
          {NAV_LINKS.map(({ label, href }) => (
            <Link key={href} href={href} onClick={closeMobileMenu}
              className={`text-3xl font-semibold transition-colors duration-200 ${
                pathname === href ? "text-violet-400" : "text-white hover:text-violet-400"
              }`}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="mb-10">
          <p className="text-[10px] uppercase tracking-widest text-zinc-600 mb-3">Genres</p>
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <Link key={g} href={`/genre/${genreToSlug(g)}`} onClick={closeMobileMenu}
                className="text-xs text-zinc-400 hover:text-white border border-zinc-700 hover:border-violet-500 rounded-full px-3 py-1.5 transition-all duration-150">
                {g}
              </Link>
            ))}
          </div>
        </div>

        <button
          onClick={() => { openMath(); setMobileMenuOpen(false); }}
          data-phase={phase}
          className="math-button flex items-center gap-2 mt-auto self-start text-xs font-semibold tracking-widest uppercase px-5 py-2 rounded-full border border-violet-500/60 text-violet-400"
        >
          <MathIcon />
          Math View
        </button>
      </div>

      <MathView open={mathOpen} onClose={() => setMathOpen(false)} />
    </>
  );
}
