# GSA North Star

A clickable, low-fidelity prototype of Aleksa Simeunović's North Star proposal for Serbia's agricultural subsidy application (GSA): the application is generated around Milan's farm rather than fixed around the government's process.

## Run

```bash
npm install
npm run dev      # http://localhost:5173/gsa-north-star/
npm test         # unit tests for src/logic
npm run build    # type-check and build to dist/
```

Use the **Prototype** tab on the right edge (or Shift + Alt + P) to sign in as Milan or Jelena, jump to a moment, set the recording size, or reset. Shift + Alt + H hides the tab; add `?clean` to the address to open without it.

## Deploy (GitHub Pages)

1. Create a GitHub repository named `gsa-north-star`. If you use another name, change `base` in `vite.config.ts` to `/<repo-name>/`.
2. In the repository: Settings → Pages → Source: **GitHub Actions**.
3. Push `main`. The workflow in `.github/workflows/deploy.yml` tests, builds and publishes `dist/`.

The site is served at `https://<user>.github.io/gsa-north-star/`. Navigation uses the URL hash, so there are no 404s on refresh.

## Structure

`src/logic` holds the pure, tested rules (application list, status, readiness, estimate, geometry, map placement, submit, advisor queue). Maps are OpenLayers on Esri World Imagery satellite tiles (no key needed, attribution on the map), loaded only when a map is shown; `src/components/map` builds them. `src/ui` holds primitives with semantic props, ready for a design system. All text is in `src/copy/en.ts`; all scenario facts are in `src/data/scenarios.ts`. `CLAUDE.md` is the brief.

See `docs/acceptance.md` for a five-minute path and where each problem and acceptance item is answered, and `docs/decisions.md` for the decision log.
