# Vecna

Vecna is a movie recommendation engine that exposes its own math. Instead of hiding recommendations behind a black box, it shows the vector similarity scores, the PCA-projected embedding space, and lets you tune the weighting between thematic similarity and quality rating in real time.

This is the frontend (Next.js). The recommendation API lives in a separate repo: [vecna-api](https://github.com/GitArthurMarchetti/vecna-api).

**Live:** [vecna-front.vercel.app](https://vecna-front.vercel.app)

## What it does

- Browse a movie catalog backed by real embeddings (`all-MiniLM-L6-v2`, 384 dimensions) generated from each title's genres and synopsis.
- Mark items as liked during a session to get personalized recommendations, computed as a weighted average of your session's interest vector.
- Tune the recommendation formula yourself with `w1` (embedding similarity) / `w2` (quality rating) bias sliders.
- Open **Math View** to see the PCA-reduced 2D projection of the embedding space and the exact cosine-distance math behind each suggestion.

No login, no tracking, no persisted user data — session state lives entirely in `sessionStorage` and disappears when the tab closes.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Visualization | Hand-rolled SVG (Math View) |
| State | `sessionStorage` + React context |
| Hosting | Vercel |

Backend: Java 17 / Spring Boot 4, PostgreSQL + pgvector (Supabase), LangChain4j for embeddings, deployed on Render. See [vecna-api](https://github.com/GitArthurMarchetti/vecna-api) for details.

## Running locally

```bash
npm install
npm run dev
```

Runs on `http://localhost:3000` and expects the backend at `http://localhost:8080` (set via `NEXT_PUBLIC_API_URL` in `.env.local`, see `.env.example`).

## Project structure

```
app/
  page.tsx, layout.tsx     — home/catalog and root layout
  movies/, genre/, search/ — route segments
  components/              — MediaCard, CatalogRow, Hero, MathView, ...
  lib/                     — api.ts (backend client), session-context.tsx
```
