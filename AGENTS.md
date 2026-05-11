<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This project runs **Next.js 16.2.6** with **React 19.2.4** — both are post-training-cutoff versions with breaking changes. APIs, conventions, and file structure may differ from your training data. Before writing any code that touches routing, rendering, or data fetching, read the relevant guide in `node_modules/next/dist/docs/`. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Vecna — Frontend

Vecna is a real-time media recommendation engine that suggests films, TV series, and games based on the user's in-session browsing behavior. It exposes the vector math behind every recommendation (cosine similarity scores, weighted graphs) so users can understand and tune their own discovery algorithm.

There is no authentication. The session is ephemeral and lives in `sessionStorage`. No user data is persisted.

---

## Architecture Overview

```
User interactions (clicks, views, interest marks)
        │
        ▼
Frontend (Next.js) — maintains session item IDs in sessionStorage
        │  POST /session/recommend  { itemIds: string[] }
        ▼
Backend (Java 21 / Spring Boot 3)
  ├── Computes a weighted average interest vector from the session IDs
  ├── Runs K-Nearest Neighbors query via pgvector (cosine similarity)
  └── Returns { items[], mathMetadata: { score, distance, weights }[] }
        │
        ▼
Frontend renders catalog + Math View (D3.js / React Force Graph)
```

**Embeddings** are generated server-side by LangChain4j from concatenated `genres + tags + synopsis`. They are stored in PostgreSQL (Supabase) using the `pgvector` extension.

The similarity formula is cosine similarity:

```
similarity(A, B) = Σ(Aᵢ × Bᵢ) / (√Σ(Aᵢ²) × √Σ(Bᵢ²))
```

The final ranking score blends similarity with quality rating:

```
score = (similarity × w1) + (rating × w2)
```

where `w1` and `w2` are user-controlled bias sliders exposed in the UI.

---

## Tech Stack (Frontend)

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Graph/viz | D3.js or React Force Graph |
| State | `sessionStorage` + React context (no auth, no persistence) |
| Hosting | Vercel |

**Backend** (separate repo, not run from here):

| Concern | Choice |
|---|---|
| Runtime | Java 21 / Spring Boot 3 |
| AI/Embeddings | LangChain4j |
| Database | PostgreSQL + pgvector (Supabase) |
| Containerization | Docker |
| Hosting | AWS |

Backend is a separate service (Java 21 / Spring Boot 3 / Docker / AWS) — do not attempt to run or modify it from this repo.

---

## Key Concepts

**Session state** — The frontend tracks which items the user interacted with (IDs only). On each meaningful interaction the IDs are sent to the backend, which computes the average interest vector and returns recommendations. The frontend never holds or computes vectors.

**Math View** — A dedicated UI mode that renders cosine similarity scores and a force-directed graph where node distance reflects vector distance. Fed directly by the `mathMetadata` fields in the API response.

**Ghost Rating Engine** — The backend fuses global API ratings (TMDB/IGDB) with ephemeral session signals to produce a session-adjusted quality score. The frontend receives the final merged score; it does not compute this itself.

**Cross-media recommendations** — Films, series, and games share the same vector space. A user interacting with sci-fi films can receive game suggestions with similar thematic embeddings.

**Bias sliders** — The UI exposes `w1` (thematic similarity weight) and `w2` (quality rating weight). These are sent as parameters in the recommendation request. Default: `w1=0.7, w2=0.3`.

**Synthetic context vector** — The backend returns a single resultant vector (the session average) for the frontend to use in Math View visualizations. The frontend never receives or stores the individual item vectors.

---

## External APIs

- **TMDB** — Films and TV series metadata (handled backend-side; frontend only consumes the normalized JSON from the backend).
- **IGDB** — Games metadata (same pattern).

The frontend does **not** call TMDB or IGDB directly. All external API calls happen in the Java backend.

---

## Conventions

- App Router only — no `pages/` directory.
- Server Components by default; add `"use client"` only when interactivity or browser APIs require it.
- Session state must go through `sessionStorage`, never `localStorage` (session is intentionally ephemeral).
- No user authentication, no cookie-based sessions, no JWT handling in the frontend.
- Performance target: recommendation response < 300 ms end-to-end. Avoid any frontend logic that blocks rendering while waiting for the recommendation API.
- Free-tier first: avoid third-party services that would add cost (Vercel + Supabase + AWS Free Tier are already chosen).
