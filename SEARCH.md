# Search: "Find my train" in 3 steps

Goal: anyone can find trains from one place to another within about 10 seconds, with no instructions.
The whole feature is one panel with a visible **1 → 2 → 3** progress bar, one question at a time.

Cut line: if behind schedule at minute 45, ship the plain 3-step flow below and skip everything marked (extra).

## The 3 steps (what the user sees)

```
 ① ── ② ── ③        Step 1 of 3
 Where are you leaving from?
 [ Start typing a station, e.g. Helsinki ]
   Helsinki   Tampere   Turku   Oulu   Rovaniemi      <- tap-to-pick chips
```

| Step | Heading shown to the user | What they do | What happens next |
|------|---------------------------|--------------|-------------------|
| **1** | "Where are you leaving from?" | Type a station or tap a chip | Map flies to that station and marks it. Auto-advance to step 2. |
| **2** | "Where are you going?" | Type a station or tap a chip | Map shows both stations. Auto-advance to step 3. |
| **3** | "Choose your train" | Tap a train in the list | Map shows the route. If that train is running now, the map flies to it. |

Progress bar rules:
- Three numbered circles. Current step is filled and bold; finished steps show a check mark and the chosen value, e.g. "✓ Helsinki". The text "Step 2 of 3" is always shown.
- Tapping a finished step reopens it so the user can change it. Nothing else is lost.
- "Start over" link always visible. In step 3 also a "⇄ Swap direction" button.

### Step 1 and 2: station picker
- Input is focused automatically. Placeholder gives an example. No jargon (say "station", not "stop" or "node").
- Suggestions appear as the user types, at most 6, best match first: name starts with the text, then name contains it, then short code (HKI).
- Matching ignores case and accents: "hameenlinna", "Hämeenlinna" and "HÄMEENLINNA" all find Hämeenlinna. "hki" finds Helsinki.
- Show passenger stations only (`passengerTraffic === true`). Strip the trailing " asema" from names for display (check the real data).
- Keyboard: Up/Down to move, Enter to choose, Esc to clear. Works with a screen reader (combobox pattern).
- No match: "No station found. Check the spelling or try a nearby town."
- Step 2 hides the station already chosen in step 1.
- (extra) "Use my location" button that picks the nearest station. Only if the browser permission prompt is acceptable.

### Step 3: choose your train
Header: "Helsinki → Tampere · next trains". One row per train, sorted by departure time, 5 to 8 rows:

```
 14:34 → 16:02    IC 27        Track 7     ● On time          in 12 min
 14:49 → 16:20    IC 29        Track 5     ● +4 min late      in 27 min
 15:05 → 16:41    S 31         Track 9     ● Cancelled
```
- Times are 24 h, Europe/Helsinki. Delay badge: green "On time", amber "+N min", red "Cancelled".
- A train that has already left and is still on its way is shown first with "On its way".
- Tapping a row opens the detail view below. The map draws the two stations with a dashed line. If that train is in the live positions, also fly to it and open its popup. If not, show "This train hasn't left yet."
- Each row is a large tap target (at least 44 px high).

### States (every one needs plain words and a next action)
| State | Message | Action |
|-------|---------|--------|
| Loading stations or trains | "Looking for trains…" with a spinner | none |
| No trains | "No direct trains between Helsinki and Rovaniemi in the next 24 hours." | "Change destination" and "Swap direction" buttons |
| Service unreachable | "Couldn't reach the train service. Check your connection." | "Try again" button |
| Same station twice | Not possible: step 2 hides the first station | |

### Layout (sidebar + map, like a journey planner)
Inspired by the layout of the HSL route planner: a fixed sidebar on the left, the map filling the rest. Borrow the pattern only. Use our own colors, fonts and wording; no HSL logo or branding.
- Desktop: sidebar about 380 px wide on the left, full height, white background; the map fills the rest of the screen. The live trains stay visible on the map the whole time.
- Phone (375 px wide): the sidebar becomes a bottom sheet that can be pulled up and down; the map stays visible above it.
- Once both stations are chosen, steps 1 and 2 collapse into a compact **From / To card**: two stacked rows, "● Helsinki" and "📍 Tampere", with a **⇄ swap button** on the right (like the HSL card). Tapping a row reopens that step. The 1 - 2 - 3 progress bar stays above the card.
- Step 3 results sit under the card as a list. Picking a train opens the detail view below, with a back arrow "‹" at the top left to return to the list.
- (extra) Small box under the steps: "Know your train number? Type it here" jumps to that train on the map.

### Train detail view: the stops timeline
Shown after the user taps a train in step 3. Same idea as the HSL "Stops" list, but for one train:

```
 ‹  IC 27   Helsinki → Tampere        ● On time
 ─────────────────────────────────────────────
 ●  Helsinki          Track 7         14:34
 │
 ●  Pasila            Track 9         14:41
 │
 ●  Tikkurila                         14:49
 │  ...
 ●  Tampere           Track 3         16:02
```
- A vertical line with a dot per stop where passengers can get on or off (`commercialStop` true), from the chosen From station to the chosen To station. The From and To stops are bold.
- Each row: station name, track if known, and the time. If the train is late, show the expected time in amber with the planned time small and crossed out (14:49 becomes 14:53). Passed stops are greyed.
- Top of the view: train label, "Helsinki → Tampere", and the status badge (On time / +N min / Cancelled / On its way).
- Tapping a stop flies the map to that station.
- No extra API call: the stops come from the same `timeTableRows` the journey list was built from. The `Journey` type carries them in `stops`.

## Data (Digitraffic rail API)

In local development (`npm run dev`), Vite proxies `/api` to `rata.digitraffic.fi`.
The deployed site calls Digitraffic directly using `VITE_API_BASE=https://rata.digitraffic.fi`.

Checked against the real fixtures on 2026-12-16: station fields (`stationName`, `stationShortCode`, `latitude`, `longitude`, `passengerTraffic`) and the train fields (`trainNumber`, `departureDate`, `trainType`, `commuterLineID`, `trainCategory`, `cancelled`, `timeTableRows[]` with `type`, `stationShortCode`, `scheduledTime`, `commercialTrack`, `commercialStop`, `cancelled`) exist as described. Still only from third-party docs: the exact shape of `liveEstimateTime` and `differenceInMinutes`, because they were missing on the train we looked at (see gotchas). Look at `fixtures/journeys-HKI-TPE.json` before relying on them.

**Gotchas seen in the real data (handle all of these):**
1. **Station names end in " asema"** (`"Tampere asema"`). Strip it for display and match on the stripped name.
2. **A train's `timeTableRows` covers its whole route, not just From to To.** Train S 39 had 208 rows. Find the From `DEPARTURE` row and the To `ARRIVAL` row, and use only the rows between them.
3. **`commuterLineID` is an empty string `""` for long-distance trains**, not null. Treat empty as missing. Label long-distance trains `trainType + " " + trainNumber` (for example "S 39"); use the commuter line only when it is non-empty.
4. **`liveEstimateTime` and `differenceInMinutes` are absent for trains that haven't started yet.** Default delay to 0 and expected time to the scheduled time. Never crash on missing fields.
5. **`scheduledTime` is UTC** (ends in `Z`). Convert to Europe/Helsinki for display (UTC+2 in winter).
6. `commercialTrack` is a string such as `"7"` and may be missing. Each row has `commercialStop` (true when passengers can use the stop) and its own `cancelled` flag.
7. `trainCategory` is `"Long-distance"` or `"Commuter"`, which would work for a filter chip (extra).

| Need | Endpoint | Notes |
|------|----------|-------|
| Station list | `GET /api/v1/metadata/stations` | About 563 entries, about 215 with passenger traffic. Fields: `stationName`, `stationShortCode`, `latitude`, `longitude`, `passengerTraffic`. Load once per page load, filter locally. Never call per keystroke. |
| Trains between two stations | `GET /api/v1/live-trains/station/{from}/{to}?limit=10` | `{from}` and `{to}` are short codes (HKI, TPE). Results come in train-number order, so sort by departure time yourself. An unknown code returns 200 with `[]`. |
| Time and delay per train | `timeTableRows[]` of each train | Take the row where `stationShortCode` = from and `type` = `DEPARTURE`; the row where it = to and `type` = `ARRIVAL`; ignore every row outside that range. Fields: `scheduledTime` (UTC), `liveEstimateTime` and `differenceInMinutes` (both optional), `commercialTrack` (optional), `cancelled`. |
| Train label | train object | `trainType`, `commuterLineID`, `trainNumber`. Label: non-empty commuter line ID (for example "Commuter P"), else `trainType + " " + trainNumber` (for example "S 39"). |

Rules: send no custom headers from browser code. The local Vite server adds `Digitraffic-User`. Gzip is automatic. Responses are cached for about 30 s on the server, so do not refetch journeys more often than every 30 s. Only fetch journeys after both stations are chosen. Anonymous callers are limited to about 60 requests a minute.

Types and constants are in `src/types.ts` (`Station`, `Journey`, `STATIONS_URL`, `journeysUrl`).
Fixtures: `npm run fixture` saves `fixtures/stations.json` and `fixtures/journeys-HKI-TPE.json`. Build and test against them.

## Contract with the map

Search agent owns `src/search/`. Map agent adds these functions to `src/map/` so the two can be wired in `main.ts` without touching each other's code:
- `focusStation(station: Station): void`: fly to the station and show a marker labelled with its name.
- `showRoute(from: Station, to: Station): void`: show both markers (A and B) and a dashed line, and fit the view.
- `focusTrain(id: string): boolean`: fly to a live train and open its popup; return `false` if the train is not on the map.
- `focusPoint(lat: number, lon: number): void`: fly to a point (used when the user taps a stop in the timeline).
- `clearRoute(): void`: remove the markers and line (used by "Start over").

Search agent exports `mountSearchPanel(container, handlers)` where handlers has `onStationPicked(station)`, `onJourneyPicked(journey, from, to)` and `onReset()`.

## Tests (QA agent, using the fixtures)
- Station matching: "hameenlinna", "Hämeenlinna" and "HKI" each return the right station first; unknown text returns an empty list.
- Journey parsing: HKI→TPE fixture gives rows sorted by departure with correct delay, cancelled flag and track. A train with no `liveEstimateTime` or `differenceInMinutes` shows as on time, and an empty `commuterLineID` is treated as missing.
- Station names: "Tampere asema" is shown as "Tampere", and typing "tampere" finds it.
- Stops: each journey has its commercial stops between From and To, in order, with the From and To stops first and last.
- Time formatting: UTC input shows Europe/Helsinki time.
- Station-already-chosen is excluded from step 2 results.
