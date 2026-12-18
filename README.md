# Finland Live Train Map

A web map showing trains in Finland in near real time, with a 3-step "Find my train" search.

**Live demo:** https://train-map-j8vx.onrender.com

Built as an experiment in orchestrating several AI agents (Codex) on one small project.

**Status:** working prototype. Live train map with stats panel and filters, plus a 3-step "Find my train" search with a stop-by-stop timeline. Built by four parallel Codex agents (data, map, insights, search) with human review; see `DECISIONS.md`.

![Screenshot of the live train map and Find my train search](docs/screenshot.png)

## What it does
- Shows every running train as a dot on a Leaflet map, refreshed about every 10 seconds.
- Dots are colored by speed; trains with old position reports are dimmed.
- Side panel: how many trains are running, how many are moving, the fastest train right now.
- **Find my train in 3 steps:** 1 choose where you are leaving from, 2 choose where you are going, 3 pick a train from the list. Shows times, delays and a stop-by-stop timeline. Details in `SEARCH.md`.

"Near real time" means the data is a few seconds old at the source and the app polls every 10 seconds, so expect 10 to 30 seconds of delay. It is not a live stream.

## Run it
You need Node.js 22.12 or newer (check with `node -v`).

```
npm install
npm test          # unit tests against real data fixtures
npm run dev       # start the app, then open the address it prints
npm run build     # type-check and production build
npm run fixture   # refresh the saved data in fixtures/ from the live API
```

Open the app with `?offline=1` at the end of the address to run from the saved fixture instead of the live API.

## Deploy

The site is hosted as a Render Static Site and auto-deploys on push to `main`.

| Setting | Value |
| --- | --- |
| Build command | `npm ci && npm run build` |
| Publish directory | `dist` |
| Environment variables | `VITE_API_BASE=https://rata.digitraffic.fi`, `NODE_VERSION=22` |

Vite embeds the API base at build time, so rebuild after changing it. Copy `.env.example` to `.env.local` for a local production build with this setting. Leave the API base empty for local development.

The static host must serve the built files and the browser must be able to reach the Digitraffic API and OpenStreetMap tiles. If live positions cannot be loaded, the map displays saved demo positions with a notice and retries automatically.

## How it works
- Data comes from the Fintraffic Digitraffic rail API. In local development (`npm run dev`), Vite proxies `/api` to `rata.digitraffic.fi`. The deployed site calls Digitraffic directly using `VITE_API_BASE=https://rata.digitraffic.fi`. The API requires gzip, which browsers and Node send automatically.
- Positions come from `/api/v1/train-locations.geojson/latest`. Stations and journeys for the search come from `/api/v1/metadata/stations` and `/api/v1/live-trains/station/{from}/{to}`.
- Stack: Vite, TypeScript, Leaflet, Vitest. No framework, no database, no login.

```
src/types.ts        shared contract (Train, Station, Journey)
src/data/           fetching, parsing and polling live positions
src/map/            Leaflet map and markers
src/panels/         stats panel and filters
src/search/         the 3-step Find my train panel
src/main.ts         wires the pieces together
tests/              tests that run against fixtures/
fixtures/           saved real API responses for offline work and tests
```

## Project docs
| File | What it is |
|------|------------|
| `SPEC.md` | build plan, task split, acceptance criteria, timeline |
| `SEARCH.md` | UX and data details for the 3-step search |
| `AGENTS.md` | rules every coding agent follows |
| `REVIEW.md` | merge gates and the reviewer checklist |
| `DECISIONS.md` | what was delegated, what went wrong, what a human fixed |

## Data source and credit
Train data: Source: Fintraffic / digitraffic.fi, licence CC 4.0 BY.
Map tiles and data: map provider credit is shown on the map itself (OpenStreetMap contributors where applicable).
This project is not affiliated with Fintraffic, VR or HSL.
