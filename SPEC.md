# Finland Live Train Map: build plan

Live map of Finnish trains from Digitraffic open data. ~150 trains, refreshed every 10 s.

## MVP (must work by minute 60)
1. Leaflet map centered on Finland (about lat 64.5, lon 26, zoom 5), dark or light tiles.
2. One dot per train from `getTrains()`, colored by speed (parked / slow / fast), stale trains dimmed.
3. Auto-refresh every 10 s. Dots glide to new positions instead of jumping.
4. Click a dot: popup with train number, speed, last update time (convert UTC to local).
5. Side panel: count of trains, count moving, "fastest train right now".
6. "Find my train" search in 3 numbered steps (1 From, 2 To, 3 Choose a train). Full UX and data in `SEARCH.md`.

## Acceptance criteria (the agents and the reviewer test against these)
1. `npm test` and `npm run build` both pass.
2. Offline mode (`?offline=1`) shows exactly one marker per train in `fixtures/locations.json` (154 at capture time), all inside Finland's bounds (lat 59-70, lon 19-32).
3. Live mode: markers appear within 3 seconds of page load on a normal connection.
4. Refresh happens about every 10 s, and the marker count stays stable between polls (markers are reused, not recreated).
5. Clicking a marker opens a popup with train number, speed and last update time in local time.
6. The stats panel matches the data: total = number of trains, moving = speed greater than 0, fastest = highest speed.
7. If the live fetch fails, the page does not crash: it falls back to the fixture or shows a clear message.
8. No `fetch` calls in `src/map/` or `src/panels/` (check with `grep -rn fetch src/map src/panels`).
9. No errors in the browser console on load.

Search (see `SEARCH.md`):
10. The panel always shows a 1 - 2 - 3 progress bar with "Step N of 3"; finished steps show a check mark and the chosen value, and tapping one lets the user change it.
11. A first-time user can go from opening the page to a list of trains in about 10 seconds with no explanation (test it on someone who has not seen it).
12. Typing "hameenlinna", "Hämeenlinna" or "HKI" finds the right station first.
13. Helsinki to Tampere (daytime) shows at least one train, sorted by departure time, each with times, label and an On time / +N min / Cancelled badge.
14. Tapping a train shows both stations on the map; if the train is running now the map also flies to it, otherwise the panel says it hasn't left yet.
15. "No trains" and "service unreachable" states use plain words and offer a next action (change destination, swap, try again).
16. Usable with the keyboard only and at 375 px wide.
17. Stations are fetched once per page load; journeys only after both stations are chosen, never per keystroke.
18. Layout: sidebar on the left with the map beside it on desktop; bottom sheet on a phone. After step 2 the From / To card appears with a working swap button.
19. Tapping a train opens a stops timeline from the From to the To station with a time per stop, delayed times in amber, and a back arrow to the list.

## Human review gates
- After each agent reports: read the report and `git diff --stat`, then check the gate in `REVIEW.md` before merging.
- After the merge: run the reviewer agent over the full diff with `REVIEW.md`, fix BLOCKER and FIX items, then verify by eye using the checklist at the bottom of `REVIEW.md`.

## Task split (run in parallel, each in its own branch or worktree)

### Data agent (`src/data/`)
- `getTrains(): Promise<Train[]>` that fetches `LOCATIONS_URL`, parses with `parseLocations`, and returns `Train[]`.
- Keep the previous poll in memory and fill in `heading` for trains that moved (skip when speed is 0).
- Offline mode: if the fetch fails, or `?offline=1` is in the URL, import `fixtures/locations.json` directly (works in dev and build) and add small random movement so the map still animates.
- Export a `startPolling(onUpdate)` helper that respects `POLL_INTERVAL_MS`.
- Tests for heading math.

### Map agent (`src/map/`)
- `createMap(container)` and `renderTrains(trains)`.
- Marker per `id`, reused between updates (do not recreate every poll). Remove markers for trains that disappear.
- Smooth movement: animate from old to new position over about 1 s.
- Many trains sit on top of each other at Helsinki station; keep dots small, or cluster them.
- Popup content from the `Train` fields only.
- Also export `focusStation`, `showRoute`, `focusTrain`, `focusPoint`, `clearRoute` (signatures in `SEARCH.md`) so the search panel can drive the map.

### Insights agent (`src/panels/`)
- Stats panel: total trains, moving now, fastest train with its speed.
- Filter toggles: "moving only", "hide stale".
- Legend for the color scale.
- Pure functions for the stats so they are easy to test.

### Search agent (`src/search/`)
- Build the 3-step "Find my train" panel exactly as described in `SEARCH.md` (UX, states, layout, stops timeline, data, contract).
- Owns the station list, the matching logic (accent-insensitive), the journey fetch and parsing, and the panel UI.
- Uses `Station` and `Journey` from `src/types.ts`. In local development (`npm run dev`), Vite proxies `/api` to `rata.digitraffic.fi`. The deployed site calls Digitraffic directly using `VITE_API_BASE=https://rata.digitraffic.fi`. Fixtures support offline work.
- Does NOT edit `src/map/`. It calls the map through the handlers wired in `main.ts`.

### QA agent (`tests/`, README)
- Extend tests with fixture-based checks for stats and filters once those modules exist.
- Search tests listed at the bottom of `SEARCH.md` (station matching, journey parsing, time formatting).
- Smoke test: `npm run build` passes.
- README: what it is, how to run, data source credit (Fintraffic / Digitraffic, CC 4.0 BY), screenshot.

### Orchestrator (you)
- Owns `src/types.ts`, `src/main.ts`, `vite.config.ts`. Wires everything in `main.ts`.
- Merges branches, resolves conflicts, runs a final reviewer pass on the whole diff.

## Timeline (75 min)
- 0 to 10: repo ready (this kit), `npm install`, `npm run fixture`, check `npm test` is green, start the agents (data, map, insights, QA; search as the fifth, or right after the first merge if credits are tight).
- 10 to 45: agents work in parallel.
- 45 to 60: merge, wire `main.ts`, fix integration bugs, run a reviewer agent over the diff.
- 60 to 70: polish and README screenshot.
- 70 to 75: rehearse the 3-minute demo.

## Stretch goals (only if ahead of schedule)
- Join train metadata via the GraphQL API (train type, commuter line, delay) and color by delay. Check the fields in GraphiQL first.
- Switch from polling to the MQTT stream.
- Short trail behind each train (last 5 positions).
- Station layer from `/api/v1/metadata/stations.geojson`.
- Search extras listed in `SEARCH.md` (use my location, train-number box).
- Time-lapse replay of the last hour.

## Shipping
- Demo locally from `npm run dev`, or build and preview with `npm run build && npm run preview`. In local development (`npm run dev`), Vite proxies `/api` to `rata.digitraffic.fi`.
- The deployed static site calls Digitraffic directly using `VITE_API_BASE=https://rata.digitraffic.fi`. Set it at build time and verify the deployed site can load live data.

## Lifecycle notes
- Keep `DECISIONS.md` up to date as you go: what you delegated, what broke, where you stepped in.
- If the API changes or fails later: refresh the fixture with `npm run fixture` and rerun the tests. The parser test catches shape changes.

## Demo script (3 min)
1. "154 trains, live, from Finnish open data." Show the map.
2. Show the agent split and how each one worked in its own folder.
3. Click the fastest train. Toggle filters.
4. One slide or sentence on what went wrong and what the orchestration taught you.
