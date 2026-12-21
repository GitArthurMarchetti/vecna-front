const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export type MediaItem = {
  id: string;
  title: string;
  type: "MOVIE";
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

export async function getFeatured(): Promise<MediaItem[]> {
  try {
    // The day in the URL gives each daily selection its own cache entry.
    const day = new Date().toISOString().slice(0, 10);
    const res = await fetch(`${API_BASE}/media/featured?day=${day}`, {
      next: { revalidate: 3600 },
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
  filterType?: "MOVIE";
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

// Best rated first, for one genre or for the whole catalog.
export async function getBestRated(
  { genre, page = 0, size = 24 }: { genre?: string; page?: number; size?: number } = {}
): Promise<MediaPage | null> {
  try {
    const params = new URLSearchParams({ sort: "rating", page: String(page), size: String(size) });
    if (genre) params.set("genre", genre);
    const res = await fetch(`${API_BASE}/media?${params}`, {
      next: { revalidate: 300 },
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export type VectorSpaceItem = {
  id: string;
  title: string;
  type: "MOVIE";
  posterUrl: string | null;
  rating: number | null;
  releaseYear: number | null;
  similarity: number | null;
  projX: number;
  projY: number;
  genres: string[];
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
    const res = await fetch(`${API_BASE}/media/genres`, { next: { revalidate: 3600 } });
    return res.ok ? await res.json() : [];
  } catch {
    return [];
  }
}
