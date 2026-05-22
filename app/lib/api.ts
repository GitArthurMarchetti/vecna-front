const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export type MediaItem = {
  id: string;
  title: string;
  type: "MOVIE" | "GAME";
  summary: string | null;
  posterUrl: string | null;
  rating: number | null;
  releaseYear: number | null;
  genres: string[];
  similarity?: number;
};

export type MediaPage = {
  content: MediaItem[];
  totalElements: number;
  totalPages: number;
  number: number;
};

export async function getFeatured(type?: "MOVIE" | "GAME"): Promise<MediaItem[]> {
  try {
    const params = type ? `?type=${type}` : "";
    const res = await fetch(`${API_BASE}/media/featured${params}`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function getRecommendations(
  id: string,
  limit = 10,
  w1 = 0.7,
  w2 = 0.3,
): Promise<MediaItem[]> {
  try {
    const res = await fetch(
      `${API_BASE}/recommendations/${id}?limit=${limit}&w1=${w1}&w2=${w2}`,
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export type SessionRecommendRequest = {
  itemIds: string[];
  userRatings: Record<string, number>;
  w1: number;
  w2: number;
  limit: number;
  filterType?: "MOVIE" | "GAME";
};

export type MathMetadata = {
  id: string;
  score: number;
  distance: number;
  w1: number;
  w2: number;
};

export type SessionRecommendResponse = {
  items: MediaItem[];
  mathMetadata: MathMetadata[];
};

export async function sessionRecommend(req: SessionRecommendRequest): Promise<SessionRecommendResponse> {
  try {
    const res = await fetch(`${API_BASE}/recommendations/session/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
    if (!res.ok) return { items: [], mathMetadata: [] };
    return res.json();
  } catch {
    return { items: [], mathMetadata: [] };
  }
}

export async function searchMedia(q: string): Promise<MediaItem[]> {
  try {
    const res = await fetch(`${API_BASE}/media/search?q=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function getMediaPage(
  type: "MOVIE" | "GAME",
  page = 0,
  size = 20
): Promise<MediaItem[]> {
  try {
    const params = new URLSearchParams({ type, page: String(page), size: String(size) });
    const res = await fetch(`${API_BASE}/media?${params}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data: MediaPage = await res.json();
    return data.content;
  } catch {
    return [];
  }
}

export type VectorSpaceItem = {
  id: string;
  title: string;
  type: "MOVIE" | "GAME";
  posterUrl: string | null;
  rating: number | null;
  releaseYear: number | null;
  similarity: number | null;
  projX: number;
  projY: number;
};

export type VectorSpaceResponse = {
  seed: VectorSpaceItem;
  items: VectorSpaceItem[];
};

export async function getVectorSpace(id: string, limit = 20): Promise<VectorSpaceResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/recommendations/${id}/space?limit=${limit}`);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function getGenres(): Promise<string[]> {
  try {
    const [movies, games] = await Promise.all([
      getMediaPage("MOVIE", 0, 100),
      getMediaPage("GAME", 0, 50),
    ]);
    const set = new Set<string>();
    for (const item of [...movies, ...games]) {
      for (const g of item.genres) if (g) set.add(g);
    }
    return Array.from(set).sort();
  } catch {
    return [];
  }
}
