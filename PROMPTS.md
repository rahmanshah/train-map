# Kickoff prompts for the agents

Copy a block into a new Codex thread. Each agent works in its own git worktree (its own folder and branch), so they can run at the same time without overwriting each other.

## 0. One-time setup (about 3 minutes)

In PowerShell, inside `C:\Users\Shah\projects\train-map` on branch `main` with a clean `git status`:

```
git worktree add ..\train-map-data     -b agent/data
git worktree add ..\train-map-map      -b agent/map
git worktree add ..\train-map-insights -b agent/insights
git worktree add ..\train-map-search   -b agent/search
git worktree add ..\train-map-qa       -b agent/qa
```

Each new folder needs its own packages. For each one, run `cd ..\train-map-data`, then `npm install` (repeat for map, insights, search, qa). In Codex, open each folder as its own project. You now have five sibling folders next to `train-map`, which stays as `main` and is your orchestrator folder.

Start order: data, map, insights and search first. Start QA after your first merge. If credits are tight, start search after the first merge too.

## Paste this at the top of EVERY prompt

```
Read AGENTS.md and SPEC.md first (and SEARCH.md if your task mentions search or the map).
Work only inside your own folder named below. Do not edit src/types.ts, src/main.ts or vite.config.ts; if you need a change there, say so in your report.
Do not call fetch() from UI code. Use the fixtures in fixtures/ while developing.
For a visual check, create a small dev page inside your own folder (for example src/map/dev.html that imports your module and the fixture); Vite serves it at /src/map/dev.html when you run npm run dev. Keep it inside your folder.
Before you finish, run npm test and npm run build; both must pass.
Commit your work on your branch with clear messages (small commits).
When done, reply in exactly this format: 1) Built, 2) Files changed, 3) How to verify (commands and what I should see), 4) Not finished or needs a decision.
```

## 1. Data agent (folder `src/data/`, branch `agent/data`)

```
You are the DATA agent. Your folder is src/data/.
Build the data layer for the live train map:
- getTrains(): Promise<Train[]> in src/data/index.ts. It fetches LOCATIONS_URL, parses with the existing parseLocations in src/data/normalize.ts, and returns Train[]. Reuse the parser; do not rewrite it.
- Heading: keep the previous poll in memory (Map keyed by Train.id). For trains that moved, compute heading in degrees clockwise from north from the old to the new position. Leave heading undefined when speed is 0 or the position did not change. Put the math in a pure function so it is easy to test.
- Offline mode: if the fetch fails, or the page URL has ?offline=1, import fixtures/locations.json directly and add small random movement on each call so the map still animates.
- startPolling(onUpdate: (trains: Train[]) => void): () => void. Polls no faster than POLL_INTERVAL_MS, never starts a new request while one is still running, calls onUpdate after each success, and returns a function that stops polling. A failed poll must not crash it.
- Tests in tests/data.test.ts (use the fixture; mock fetch): heading math, no overlapping requests, offline fallback.
```

## 2. Map agent (folder `src/map/`, branch `agent/map`)

```
You are the MAP agent. Your folder is src/map/.
Build the Leaflet map for the live train map:
- createMap(container: HTMLElement) and renderTrains(trains: Train[]).
- One marker per Train.id. Reuse markers between calls; update their position; remove markers for trains that are gone. Never recreate all markers on every update.
- Dots are small (trains pile up at Helsinki station). Color by speed: 0 parked (grey), 1-59 slow, 60-119 medium, 120 and above fast, using a color-blind-safe scale. Stale trains are drawn dimmed.
- Smooth movement: glide each marker from its old to its new position over about 1 second.
- Click a dot: popup with train number, speed in km/h and the last update time in Europe/Helsinki local time. Build popup text with textContent, never innerHTML with API data. If heading is present, show it.
- Map starts centered on Finland (about lat 64.5, lon 26, zoom 5). Remember GeoJSON is [lon, lat] but Leaflet wants [lat, lon]; the Train type already has lat and lon separately.
- Also export these for the search panel (signatures are in SEARCH.md): focusStation(station), showRoute(from, to), focusTrain(id): boolean, focusPoint(lat, lon), clearRoute().
- Develop against the fixture: parse fixtures/locations.json with parseLocations and pass the result to renderTrains in your dev page. Do not wait for the data agent.
- Tests for pure helpers (speed color bands, bearing or position interpolation) in tests/map.test.ts.
```

## 3. Insights agent (folder `src/panels/`, branch `agent/insights`)

```
You are the INSIGHTS agent. Your folder is src/panels/.
Build the stats panel, filters and legend:
- Pure functions first, with tests: computeStats(trains) returns { total, moving, fastest } where moving means speed > 0 and fastest is the train with the highest speed (or null for an empty list); filterTrains(trains, { movingOnly, hideStale }).
- Speed bands (use these exact thresholds, the map agent uses the same): 0 parked, 1-59 slow, 60-119 medium, 120 and above fast. Export speedBand(speed) and the band labels.
- mountStatsPanel(container, handlers): shows "N trains running, M moving", "Fastest right now: train X at Y km/h" (clicking it calls handlers.onFocusTrain(id)), two toggles "Moving trains only" and "Hide old positions" (call handlers.onFilterChange(filters)), and a legend that explains the colors in plain words.
- Panel is readable on a phone, clearly labelled, no jargon.
- Develop against the fixture in a dev page inside your folder. Tests in tests/panels.test.ts using the fixture.
```

## 4. Search agent (folder `src/search/`, branch `agent/search`)

```
You are the SEARCH agent. Your folder is src/search/.
Read SEARCH.md completely and build the 3-step "Find my train" panel exactly as specified there: the 1 - 2 - 3 progress bar, the station picker with accent-insensitive matching and quick-pick chips, the From / To card with swap, the list of trains with delay badges, the stops timeline detail view, all loading, empty and error states, and the contract (mountSearchPanel(container, handlers)).
Real-data gotchas are listed in SEARCH.md; handle every one. Station names end in " asema". timeTableRows cover the whole route; use only the rows between From and To. commuterLineID is an empty string for long-distance trains. liveEstimateTime and differenceInMinutes can be missing.
Order of work: 1) station loading and matching with tests, 2) journey fetch and parsing with tests, 3) the three steps UI, 4) the stops timeline, 5) polish and extras. If time is short, stop after step 3 and report; the timeline and extras are optional.
Develop against fixtures/stations.json and fixtures/journeys-HKI-TPE.json. For the dev page, pass stub handlers that just log what the map would do. Do not edit src/map/. Tests in tests/search.test.ts (station matching: "hameenlinna", "Hämeenlinna", "HKI"; journey parsing; time formatting to Europe/Helsinki).
Do not copy HSL branding, colors or logo; use your own look.
```

## 5. QA agent (folder `tests/` and README, branch `agent/qa`; start after the first merge)

```
You are the QA agent. Your area is tests/ and README.md.
- Add a test that fails if fetch( appears anywhere in src/map or src/panels (acceptance criterion 8).
- Add a smoke test or script that runs npm run build.
- Review the existing tests and fill obvious gaps using the fixtures.
- Update README.md: change the status line to match what is really built, and list how to run it. Do not invent features that are not working. Add a screenshot placeholder line.
- Go through the acceptance criteria in SPEC.md and report, for each one, PASS, FAIL or NOT TESTED, with how you checked.
Do not change application code outside tests/ and README.md; report bugs instead.
```

## 6. Orchestrator: merging (you, in the main `train-map` folder)

After an agent reports done and you pass the human gate in REVIEW.md:

```
git switch main
git merge agent/data
npm install
npm test
npm run build
git push
```

Repeat for each branch. The folders are separate, so conflicts should be rare. If one happens, check which file: your own shared files are yours to decide, anything else means two agents touched the same folder.

Wiring prompt for a Codex thread in the main folder, after the first merges:

```
You are the ORCHESTRATOR. Read AGENTS.md and SPEC.md. Wire the merged pieces together in src/main.ts only:
create the map, start data polling, render trains on every update, mount the stats panel and connect its filters and focus callbacks to the map, and (once merged) mount the search panel and connect its handlers to focusStation, showRoute, focusTrain, focusPoint and clearRoute. Make the page full-screen with the sidebar layout described in SEARCH.md. Run npm test and npm run build, then tell me what to check in the browser.
```

## 7. Reviewer pass (new thread, main folder, after the last merge)

```
You are the REVIEWER. Do not edit any code. Read REVIEW.md, AGENTS.md and the acceptance criteria in SPEC.md. Review the full diff of main against the first commit (git diff <first-commit>..HEAD, or the files in src/ and tests/). Report each finding as BLOCKER, FIX or NIT with file and line, and say which acceptance criterion or checklist item it breaks. End with a list of acceptance criteria that you could not verify by reading code, so I can check them by running the app.
```
