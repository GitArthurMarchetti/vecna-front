"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { MediaItem } from "./api";

type SessionCtx = {
  favorites:      MediaItem[];
  userRatings:    Record<string, number>;
  w1:             number;
  w2:             number;
  lastAction:     { label: string } | null;
  updating:       boolean;
  isFavorited:    (id: string) => boolean;
  toggleFavorite: (item: MediaItem) => void;
  getUserRating:  (id: string) => number;
  rateItem:       (item: MediaItem, rating: number) => void;
  setW1:          (v: number) => void;
  setW2:          (v: number) => void;
  setUpdating:    (v: boolean) => void;
};

const SessionContext = createContext<SessionCtx>({
  favorites:      [],
  userRatings:    {},
  w1:             0.7,
  w2:             0.3,
  lastAction:     null,
  updating:       false,
  isFavorited:    () => false,
  toggleFavorite: () => {},
  getUserRating:  () => 0,
  rateItem:       () => {},
  setW1:          () => {},
  setW2:          () => {},
  setUpdating:    () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [favorites,   setFavorites]   = useState<MediaItem[]>([]);
  const [userRatings, setUserRatings] = useState<Record<string, number>>({});
  const [w1, setW1State]              = useState(0.7);
  const [w2, setW2State]              = useState(0.3);
  const [lastAction, setLastAction]   = useState<{ label: string } | null>(null);
  const [updating, setUpdating]       = useState(false);

  useEffect(() => {
    const favs     = sessionStorage.getItem("vecna-favorites");
    const ratings  = sessionStorage.getItem("vecna-ratings");
    const storedW1 = sessionStorage.getItem("vecna-w1");
    const storedW2 = sessionStorage.getItem("vecna-w2");
    Promise.resolve().then(() => {
      if (favs)     setFavorites(JSON.parse(favs));
      if (ratings)  setUserRatings(JSON.parse(ratings));
      if (storedW1) setW1State(parseFloat(storedW1));
      if (storedW2) setW2State(parseFloat(storedW2));
    });
  }, []);

  function toggleFavorite(item: MediaItem) {
    const removing = favorites.some((f) => f.id === item.id);
    setLastAction({ label: `${item.title} ${removing ? "removed" : "saved"}` });
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === item.id);
      const next   = exists ? prev.filter((f) => f.id !== item.id) : [...prev, item];
      sessionStorage.setItem("vecna-favorites", JSON.stringify(next));
      return next;
    });
  }

  function rateItem(item: MediaItem, rating: number) {
    setLastAction({ label: rating > 0 ? `${item.title} rated ${rating}★` : `${item.title} rating cleared` });
    setUserRatings((prev) => {
      const next = { ...prev, [item.id]: rating };
      if (rating === 0) delete next[item.id];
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

  function setW1(v: number) {
    setW1State(v);
    sessionStorage.setItem("vecna-w1", String(v));
  }

  function setW2(v: number) {
    setW2State(v);
    sessionStorage.setItem("vecna-w2", String(v));
  }

  return (
    <SessionContext.Provider
      value={{
        favorites,
        userRatings,
        w1,
        w2,
        lastAction,
        updating,
        isFavorited:    (id) => favorites.some((f) => f.id === id),
        toggleFavorite,
        getUserRating:  (id) => userRatings[id] ?? 0,
        rateItem,
        setW1,
        setW2,
        setUpdating,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
