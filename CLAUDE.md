@AGENTS.md

---

# Claude Code Instructions

## Commands

```bash
npm run dev      # start dev server (localhost:3000)
npm run build    # production build
npm run lint     # ESLint
```

Always start the dev server and verify in the browser before marking any UI task complete. Test the golden path and watch for regressions.

## File Structure

```
app/             # App Router — all routes and layouts live here
app/layout.tsx   # root layout
app/page.tsx     # home/catalog page
app/globals.css  # global styles (Tailwind base)
public/          # static assets
```

The project is a fresh scaffold. As features are added, keep to the App Router conventions described in AGENTS.md.

## TypeScript

Strict mode is enabled. Do not use `any`; find or declare the correct type.

## Tailwind

Version 4 — uses `@tailwindcss/postcss` and the new CSS-first config. There is no `tailwind.config.js` file; configuration goes in CSS using `@theme`.

## Coding Defaults

- No comments unless the WHY is non-obvious.
- No error handling for scenarios that cannot happen.
- No feature flags or backwards-compat shims.
- Prefer editing existing files over creating new ones.
- Do not call TMDB or IGDB APIs from the frontend — those are backend concerns.
- Do not introduce any authentication or persistent storage; session state lives in `sessionStorage` only.
