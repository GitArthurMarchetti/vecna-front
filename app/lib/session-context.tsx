"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { MediaItem } from "./api";

type SessionCtx = {
  favorites: MediaItem[];
  isFavorited: (id: string) => boolean;
  toggleFavorite: (item: MediaItem) => void;
};

const SessionContext = createContext<SessionCtx>({
  favorites: [],
  isFavorited: () => false,
  toggleFavorite: () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<MediaItem[]>([]);

  useEffect(() => {
    const saved = sessionStorage.getItem("vecna-favorites");
    if (saved) setFavorites(JSON.parse(saved));
  }, []);

  function toggleFavorite(item: MediaItem) {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === item.id);
      const next = exists ? prev.filter((f) => f.id !== item.id) : [...prev, item];
      sessionStorage.setItem("vecna-favorites", JSON.stringify(next));
      return next;
    });
  }

  return (
    <SessionContext.Provider
      value={{
        favorites,
        isFavorited: (id) => favorites.some((f) => f.id === id),
        toggleFavorite,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
