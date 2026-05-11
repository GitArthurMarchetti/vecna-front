"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { MediaItem } from "./api";

type SessionCtx = {
  favorites:      MediaItem[];
  userRatings:    Record<string, number>;
  isFavorited:    (id: string) => boolean;
  toggleFavorite: (item: MediaItem) => void;
  getUserRating:  (id: string) => number;
  rateItem:       (item: MediaItem, rating: number) => void;
};

const SessionContext = createContext<SessionCtx>({
  favorites:      [],
  userRatings:    {},
  isFavorited:    () => false,
  toggleFavorite: () => {},
  getUserRating:  () => 0,
  rateItem:       () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [favorites,   setFavorites]   = useState<MediaItem[]>([]);
  const [userRatings, setUserRatings] = useState<Record<string, number>>({});

  useEffect(() => {
    const favs    = sessionStorage.getItem("vecna-favorites");
    const ratings = sessionStorage.getItem("vecna-ratings");
    if (favs)    setFavorites(JSON.parse(favs));
    if (ratings) setUserRatings(JSON.parse(ratings));
  }, []);

  function toggleFavorite(item: MediaItem) {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === item.id);
      const next   = exists ? prev.filter((f) => f.id !== item.id) : [...prev, item];
      sessionStorage.setItem("vecna-favorites", JSON.stringify(next));
      return next;
    });
  }

  function rateItem(item: MediaItem, rating: number) {
    setUserRatings((prev) => {
      const next = { ...prev, [item.id]: rating };
      sessionStorage.setItem("vecna-ratings", JSON.stringify(next));
      return next;
    });

    // Auto-favorite on high rating — high interest drives recommendations
    if (rating >= 4) {
      setFavorites((prev) => {
        if (prev.some((f) => f.id === item.id)) return prev;
        const next = [...prev, item];
        sessionStorage.setItem("vecna-favorites", JSON.stringify(next));
        return next;
      });
    }
  }

  return (
    <SessionContext.Provider
      value={{
        favorites,
        userRatings,
        isFavorited:    (id) => favorites.some((f) => f.id === id),
        toggleFavorite,
        getUserRating:  (id) => userRatings[id] ?? 0,
        rateItem,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
