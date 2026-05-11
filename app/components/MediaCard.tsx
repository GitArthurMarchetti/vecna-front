"use client";

import { type MediaItem } from "@/app/lib/api";
import { useSession } from "@/app/lib/session-context";
import Image from "next/image";
import { useState } from "react";

function fallbackGradient(title: string | null | undefined): string {
  const hue = (title ?? "").split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return `linear-gradient(160deg, hsl(${hue},40%,14%) 0%, #000 100%)`;
}

export default function MediaCard({ item }: { item: MediaItem }) {
  const { isFavorited, toggleFavorite } = useSession();
  const [imgError, setImgError] = useState(false);
  const favorited = isFavorited(item.id);

  return (
    <div className="group relative flex-shrink-0 cursor-pointer w-28 sm:w-32 md:w-36 lg:w-40">
      <div
        className="relative w-full rounded-xl overflow-hidden mb-2 transition-transform duration-300 group-hover:scale-105 h-40 sm:h-44 md:h-52 lg:h-60"
        style={!item.posterUrl || imgError ? { background: fallbackGradient(item.title) } : undefined}
      >
        {item.posterUrl && !imgError && (
          <Image
            src={item.posterUrl}
            alt={item.title}
            fill
            unoptimized
            className="object-cover object-center"
            onError={() => setImgError(true)}
          />
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-300" />

        {/* Favorite button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(item);
          }}
          aria-label={favorited ? "Remover dos favoritos" : "Adicionar aos favoritos"}
          className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200
            w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center
            hover:scale-110 active:scale-95 transition-transform"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill={favorited ? "#a78bfa" : "none"}
            stroke={favorited ? "#a78bfa" : "white"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        {/* Add to session button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
              fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
        </div>

        {item.rating && (
          <span className="absolute top-2 right-2 text-[10px] sm:text-[11px] font-semibold text-violet-400 drop-shadow">
            ★ {item.rating.toFixed(1)}
          </span>
        )}
      </div>

      <p className="font-medium text-white truncate leading-tight text-xs sm:text-sm">{item.title}</p>
      <p className="text-zinc-600 mt-0.5 text-[10px] sm:text-xs">
        {item.genres[0]}{item.releaseYear ? ` · ${item.releaseYear}` : ""}
      </p>
    </div>
  );
}
