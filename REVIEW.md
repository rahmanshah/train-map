# Review checklist

Used by the reviewer agent (run it over the full diff before the final merge) and by you at every human gate.

## Human gate: before merging any agent's work
Read the agent's report and `git diff --stat`. Merge only if ALL are true:
- [ ] The report says what was built, which files changed, and how to verify it.
- [ ] Only files in that agent's own folder changed (contract files untouched).
- [ ] `npm test` and `npm run build` pass on that branch.
- [ ] You can describe in one sentence what the change does. If not, ask the agent to explain.

## Reviewer agent: instructions
Review the diff against `AGENTS.md`, `SPEC.md` (acceptance criteria) and the list below.
Report findings as: BLOCKER (breaks an acceptance criterion or the contract), FIX (real bug or risk), NIT (style).
Do not edit code. Do not review what is not in the diff.

### Contract and structure
- [ ] UI code (`src/map/`, `src/panels/`) never calls `fetch`; data only via `getTrains()`.
- [ ] Only the `Train` type is used across modules; `src/types.ts` unchanged unless the orchestrator did it.
- [ ] Each agent stayed inside its own folder.
- [ ] No new dependencies without a stated reason.

### Correctness
- [ ] Coordinates passed to Leaflet are `[lat, lon]`, not `[lon, lat]`.
- [ ] Trains are keyed by `id` (date + number), never by `trainNumber` alone.
- [ ] Markers are reused between polls and removed when a train disappears (no marker leak).
- [ ] Heading is skipped when speed is 0 or the position did not change.
- [ ] Stale trains are visibly distinct; timestamps shown in local time (Europe/Helsinki), not raw UTC.
- [ ] Polling is not faster than `POLL_INTERVAL_MS`; no overlapping requests if a fetch is slow.
- [ ] A failed fetch does not crash the page (offline fallback or clear message).

### Search feature
- [ ] The panel shows the 1 - 2 - 3 progress bar and the current step is obvious without reading anything else.
- [ ] Station matching ignores case and accents; tested with "hameenlinna" and "HKI".
- [ ] Station list fetched once; journeys fetched only after both stations are chosen, not on every keystroke, and not more often than every 30 s.
- [ ] Times shown in Europe/Helsinki; delay badge and cancelled state are correct.
- [ ] Empty, loading and error states have plain text and a next action.
- [ ] Works with keyboard only and at 375 px width; tap targets at least 44 px.
- [ ] Sidebar plus map on desktop, bottom sheet on phone; From / To card with swap; stops timeline with a back arrow.
- [ ] No HSL logo, name or copied styling; our own look.

### Quality and safety
- [ ] Tests exist for new pure logic (heading math, stats, filters) and use the fixture.
- [ ] No secrets, tokens or personal data committed.
- [ ] No console errors on load.
- [ ] Popup and panel text is escaped (no `innerHTML` with API data).

## Verify by running, not just by tests
Tests passing is not enough. Before the demo, run `npm run dev` and check by eye:
- [ ] Dots appear on Finland, clustered along the main lines and Helsinki area.
- [ ] Dots update about every 10 s; counts in the panel change accordingly.
- [ ] Clicking a dot opens a popup; filters change what is shown.
- [ ] Search: pick Helsinki, then Tampere, then a train. Ask someone who hasn't seen the app to do it without help.
- [ ] Reload with `?offline=1`: map still works from the fixture.
- [ ] Reload with the network off: page shows a message, does not go blank or throw.
