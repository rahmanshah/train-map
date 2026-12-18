# Finland Live Train Map: agent rules

Goal: a web page with a Leaflet map showing every train in Finland moving in near-real-time.
Small, working and demo-ready beats big and broken. We have about 75 minutes.

## Stack
- Vite + vanilla TypeScript + Leaflet. No React, no other frameworks, no database, no auth.
- Run with `npm run dev`. Test with `npm test`. Type-check with `npm run build`.

## Ownership (edit only your own folder)
| Folder / file        | Owner         | Job |
|----------------------|---------------|-----|
| `src/data/`          | data agent    | fetch + poll live data, headings, `getTrains()` |
| `src/map/`           | map agent     | Leaflet map, markers, smooth movement, popups |
| `src/panels/`        | insights agent| side panels, filters, legend, stats |
| `src/search/`        | search agent  | 3-step "Find my train" panel (read `SEARCH.md`) |
| `tests/`, README     | QA agent      | tests, fixtures, README with screenshot |
| `src/types.ts`, `src/main.ts`, `vite.config.ts` | orchestrator only | contract and wiring |

If you need a change to `src/types.ts`, say so in your report instead of editing it.

## The contract
- Types and constants live in `src/types.ts`. `Train` is the only shape UI code may use.
- UI code gets data ONLY through `getTrains()` (type `GetTrains`) from `src/data/`. Never call `fetch` in UI code.
- `src/data/normalize.ts` already turns the API response into `Train[]`. Reuse it.

## Digitraffic facts (verified against fixtures/locations.json)
- The locations endpoint is `/api/v1/train-locations.geojson/latest`. In local development (`npm run dev`), Vite proxies `/api` to `rata.digitraffic.fi`. The deployed site calls Digitraffic directly using `VITE_API_BASE=https://rata.digitraffic.fi`.
- The API REQUIRES gzip. Use normal `fetch` (browsers and Node send it automatically). Never strip headers.
- Do NOT add custom headers in browser code (it triggers a CORS preflight). The local Vite server adds `Digitraffic-User`.
- GeoJSON coordinates are `[lon, lat]`. Leaflet wants `[lat, lon]`. This is the #1 bug source.
- Response has NO heading, train type, line or delay. Only: position, speed, trainNumber, departureDate, timestamp.
  Compute heading from the previous poll's position. Anything needing more data is a stretch goal.
- Train numbers repeat across days. Key trains by `id` (`departureDate-trainNumber`), never trainNumber alone.
- About 150 trains at once. Many have speed 0 (parked in Helsinki). Some reports are minutes old (`stale`).
- Poll no faster than `POLL_INTERVAL_MS` (10 s).
- Search data (stations, trains between two stations) is described in `SEARCH.md`. Those field names come from third-party docs: run `npm run fixture`, look at `fixtures/stations.json` and `fixtures/journeys-HKI-TPE.json`, and match the code to the real files.
- Search UI must be understandable without instructions: numbered steps 1 - 2 - 3, plain words, friendly empty and error states.

## Definition of done
- The acceptance criteria in `SPEC.md` that touch your folder are met.
- `npm test` and `npm run build` pass.
- Your report follows the format below, so a human can pass the review gate in `REVIEW.md`.

## Working rules
- Work offline against `fixtures/locations.json` when you can. Do not hammer the live API while developing.
- Run `npm test` before you report done. Failing tests means not done.
- Keep changes small and focused. No new dependencies unless your task cannot be done without one; say why.
- No secrets, no API keys. Digitraffic requests use `/api/...` locally and the configured API base in deployment.
- When done, reply with: what you built, files changed, how to verify, anything you could not finish.
