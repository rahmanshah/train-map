# Decision log

## What I delegated, and to whom
- **Data agent:** live fetching, heading from successive positions, offline fallback, non-overlapping polling. Built in about 2 minutes.
- **Map agent:** Leaflet map with reusable markers, speed colors, dimmed stale trains, 1-second glide, safe popups, plus the handlers the search panel uses. About 2 minutes.
- **Insights agent:** stats panel, filters, clickable fastest train, color legend. About 2 minutes.
- **Search agent:** 3-step "Find my train" panel with station matching, journey list, status badges and stops timeline. About 5 minutes.
- **Orchestrator thread:** wired everything together in `main.ts`, `index.html` and `global.css`.
- **QA agent:** started after the first merge, for missing tests and the acceptance-criteria check.

## What went wrong, and what I changed
- **Node too old.** Node 20.16 could not run Vite 8 and Vitest 5. Upgraded to the current Node before building.
- **API refused a plain request.** Digitraffic requires gzip; a plain curl returned an error message instead of data. Fixed with `curl --compressed`, and wrote the rule into `AGENTS.md`.
- **A test depended on one data capture.** The parser test expected train 94 and a fixed time. Refreshing the fixture broke it, and all four agents reported the same failure. Fixed by deriving "now" from the fixture itself.
- **My prompts contradicted each other.** They said "write tests in tests/" and "edit only your own folder". The map and search agents obeyed the stricter rule and wrote no tests. QA was asked to add them.
- **Spec checked against real data before building.** The real journey data had 208 timetable rows per train, an empty `commuterLineID` for long-distance trains, and missing delay fields for trains that had not left. These gotchas went into `SEARCH.md` so the search agent handled them.

## Where a human had to step in
- Set up the git worktrees so four agents could work at once without overwriting each other.
- Read every agent's report before merging, and merged the branches one at a time with tests in between.
- Noticed the shared failing test and decided how to fix it.
- Checked the merged app in the browser against the acceptance criteria.

## What I would do differently with more time
- Put ownership of tests in one clear rule, so every agent writes its own tests in a named file.
- Start the QA agent earlier, in parallel with the others.
- Freeze a separate sample fixture for tests, so refreshing live data never breaks them.
- Add a visual check (screenshot or browser test) so "tests pass" is not the only evidence.

## Numbers for the demo
- Time from kickoff to first working map:
- Number of agents run in parallel: 4 (plus QA after the first merge)
- Credits used (Codex Usage panel): event credit balance unchanged after the build; usage appears to have come from the included plan allowance
- Tests passing at the end: 12 (before QA additions)
