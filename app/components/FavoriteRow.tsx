"use client";

import { useSession } from "@/app/lib/session-context";
import CatalogRow from "./CatalogRow";

export default function FavoriteRow() {
  const { favorites } = useSession();
  if (favorites.length === 0) return null;
  return <CatalogRow title="My Favorites" items={[...favorites].reverse()} animateOnMount />;
}
