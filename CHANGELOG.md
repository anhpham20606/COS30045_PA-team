# CHANGELOG: v19 (multi-page) to v20 (story arc and redesigned charts)

Zip root = project root (same folder structure as v19: `index.html`, `css/`, `js/`, `data/`, `assets/`, `tests/`, docs). Nothing in `data/`, `assets/` or `js/vendor/` changed.

## Added
- `js/arc.js`: progress trail (hook, when, where, who, action), bridges (finding + question + Next), chapter / act badges, previous / all-chapters buttons.
- `js/context.js`: the page shell of the context chapters (When, Where) without the fixed linked-view bar.
- `js/when.js`: chapter When, three linked views (year x month heatmap, % change vs the same month of 2019, diverging bars by road user).
- `js/where.js`: chapter Where (2021 crude state-rate lollipop with series-break markers; remoteness index lines + grey Missing strip).
- `js/small.js`: indexed chart (2011 = 100) above the tabs of the merged chapter Smaller groups.
- `tests/headings_check.py`: real-browser (Playwright + Chromium) check for clipped or overflowing headings, 15 widths, every route, both views.
- `CHANGELOG.md`, `REDESIGN_NOTES.md`, `TEST_OUTPUT.txt` (the exact output of the test run for this version).

## Changed
- `js/config.js`: single chapter order `CHAPTERS` (+ `ACTS`, `HOOK_ACT`, `ARC`, `actChip()`, `HOOK_BRIDGE`, `SMALL`, `FINALE_HREF`), `C.death`, `underPct()`, titles / leads of When and Where, prompt summary P20 to P26. `SHORT` was removed (names live in `CHAPTERS`).
- `js/main.js`: nav and routes from `CHAPTERS`, redirects `#/c/vans|heavy|buses` to `#/c/small?ru=...`, `#/?at=finale`, trail updates, scroll kept on tab switches.
- `js/chapter.js`: badges, bridge, tablist and intro of `#/c/small` (`mountCharts()` is untouched), `resolveRu()`.
- `js/home.js`, `js/footer.js`, `js/router.js` (comment only), `index.html`: chapter selector grouped under the act labels, hook text and finale text computed from the CSVs (data-fill), "Two quick checks" removed, trail element, policy-view brief says "Lowest with consistent counting".
- `js/narrative.js`: new Hook chart (unit chart on one scale + ratio line), new finale headline and text; the old monthly and remoteness charts (`contextCharts()`) were removed.
- `js/facts.js`: `stateRateRange().lo` is the lowest state WITHOUT a series break (`loAny`, `breaks` added).
- `js/roaduser.js`: label positions only in `drawAge` (room for the longest value label), `drawState` (Australia label above the bars, % labels that would cross the dashed line start right of it, 3 ticks) and `drawFn` (end labels clear of the selected-year circle). `mountCharts()` logic, interactions and data handling are unchanged (11 lines in the diff).
- `css/chapter.css`, `css/narrative.css`: trail, badges, act groups, bridge, heading wrapping (2D), Hook, When, Where, Smaller groups styles; `.hl` no longer orange.
- `tests/smoke.mjs`, `tests/check_numbers.py`, `tests/layout.mjs`, `tests/contrast.mjs`: updated for the new routes, chapters and numbers (details below).
- `README.md`, `ACCESSIBILITY_AUDIT.md`, `GENAI_DECLARATION.md`: updated for every step.

## Removed
- Overview block "Two quick checks" and the context charts that lived on the overview.
- Separate chapters and nav / footer / selector entries for vans, heavy transport and buses (the old links redirect to `#/c/small?ru=...`).
- 80-dot-per-year Hook chart; overlapping 2019 / 2020 / 2021 monthly lines; grouped 2011 vs 2021 remoteness bars.
- `.subtabs` CSS and the `aria-current` link tabs (replaced by `role="tablist"`).
- Hand-typed numbers in the hook text, the finale chart note and the "under 1%" / "under 0.5%" sentences (now computed).

## Behaviour changes worth knowing
- **When heatmap is blue** (team request, after the v20 test run): `d3.interpolateBlues(0.08 + 0.82 t)`, light = fewer cases. Violet outlines now sit on a white underlay. Exception to the earlier "counts = greys" rule; blue is also the Car colour, so the legend says "Blue ramp" and the chart carries no road-user meaning.
- **1024x700 window:** the 47 px progress trail takes the room the one-window story map needed there, so the map uses the stacked "flow" layout (checked in Chromium: map 1752 px high; `tests/layout.mjs` now expects it). 1024x768 and larger still fit.
- **Missing line colour** on the Where page is `#767676` (4.5:1) instead of the lighter grey (2.8:1).
- **Policy brief:** the lowest state is now the lowest state without a series break (WA 130), with Vic and NSW named as series breaks.

## Tests changed
- `layout.mjs`: constants measured in Chromium (nav 59, trail 47, bar 48), 1024x700 moved from "must fit" to "must be stacked".
- `smoke.mjs`: chapter order from `config.js`; trail, chips and numbering; context pages (When = 3 charts, Where = 2 charts, no story map, no linked bar); hook, finale, heatmap, lollipop, remoteness, small-groups, tablist, redirects, series-break wording.
- `check_numbers.py`: all numbers quoted by the new charts, bridges, finale and thresholds (recomputed from the CSV files).
- `contrast.mjs`: heatmap text (strict, no halo), v20 text pairs, non-text 3:1 for the v20 marks, and an INFO line that makes the halo exemption of the road-user colours visible.
