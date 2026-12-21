<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# Vecna — Frontend

Vecna is a real-time movie recommendation engine that suggests films based on the user's in-session browsing behavior. It exposes the vector math behind every recommendation (cosine similarity scores, a PCA-projected vector space) so users can understand and tune their own discovery algorithm.

There is no authentication. The session is ephemeral and lives in `sessionStorage`. No user data is persisted.

---

## Architecture Overview

```
User interactions (clicks, views, interest marks)
        │
        ▼
Frontend (Next.js) — maintains session item IDs in sessionStorage
        │  POST /recommendations/session/recommend  { itemIds: string[], w1, w2, ... }
        ▼
Backend (Java 17 / Spring Boot 4)
  ├── Computes a weighted average interest vector from the session IDs
  ├── Runs K-Nearest Neighbors query via pgvector (cosine similarity)
  └── Returns { items[], mathMetadata: { score, distance, weights }[] }
        │
        ▼
Frontend renders catalog + Math View (hand-rolled SVG scatter plot,
fed by GET /recommendations/{id}/space's PCA-reduced 2D projection)
```

**Embeddings** are generated server-side by LangChain4j from concatenated genres + summary. They are stored in PostgreSQL (Supabase) using the `pgvector` extension.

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
| Graph/viz | Hand-rolled SVG (Math View) |
| State | `sessionStorage` + React context (no auth, no persistence) |
| Hosting | Vercel |

**Backend** (separate repo, not run from here):

| Concern | Choice |
|---|---|
| Runtime | Java 17 / Spring Boot 4 |
| AI/Embeddings | LangChain4j |
| Database | PostgreSQL + pgvector (Supabase) |
| Containerization | Docker |
| Hosting | Render |

Backend is a separate service (Java 17 / Spring Boot 4 / Docker / Render) — do not attempt to run or modify it from this repo.

---

## Key Concepts

**Session state** — The frontend tracks which items the user interacted with (IDs only). On each meaningful interaction the IDs are sent to the backend, which computes the average interest vector and returns recommendations. The frontend never holds or computes vectors.

**Math View** — A drawer that explains the recommendations in three steps: how much each favorite counts, a map of the closest films (`GET /recommendations/{id}/space`) and the weight of each ranking signal. On the map, distance from the center is the real cosine similarity and the direction comes from the PCA projection. The fixed weights in `MathView.tsx` must match `RecommendationService.sessionRecommend` in the backend.

**Bias slider** — One slider in Math View sets `w1` (embedding similarity weight) and `w2` (quality rating weight). These are sent as parameters in the recommendation request. Default: `w1=0.7, w2=0.3`.

**PCA projection** — The backend reduces each item's 384-dimensional embedding to 2D coordinates (`projX`, `projY`) via PCA for Math View rendering. The frontend never receives or stores the raw high-dimensional vectors.

---

## External APIs

- **TMDB** — Movie metadata (handled backend-side; frontend only consumes the normalized JSON from the backend).

The frontend does **not** call TMDB directly. All external API calls happen in the Java backend.

---

## Conventions

- App Router only — no `pages/` directory.
- Server Components by default; add `"use client"` only when interactivity or browser APIs require it.
- Session state must go through `sessionStorage`, never `localStorage` (session is intentionally ephemeral).
- No user authentication, no cookie-based sessions, no JWT handling in the frontend.
- Performance target: recommendation response < 300 ms end-to-end. Avoid any frontend logic that blocks rendering while waiting for the recommendation API.
- Free-tier first: avoid third-party services that would add cost (Vercel + Supabase + Render free tiers are already chosen).

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
