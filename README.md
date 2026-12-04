# Beyond the Fatality Numbers: Who Is Being Hurt on Australia's Roads? (2011–2021)
COS30045 Data Visualisation Project, team "Pa" (Pham Huy Phuc 105715493, Pham Anh 105977992). D3 v7 pixel-art data story, **version v20 (story arc on the v19 multi-page site)**.

## Run locally
`python -m http.server 8000`, then open http://localhost:8000 (ES modules and CSV loading need a server, not file://).
Add `?view=gov` or `?view=public` before the `#` to skip the audience chooser, e.g. `http://localhost:8000/index.html?view=public#/c/cyclists`.

## What the site is (v19)
One page per view, hash routes (shareable, Back button works):
| URL | Page |
|---|---|
| `#/` | Overview: hero, hook (deaths vs hospital cases, with a bridge to When), **chapter selector grouped under the 4 act labels**, finale, end scene. `#/?at=finale` opens it at the finale |
| `#/c/when`, `#/c/where` | Context chapters (Act 1 and 2): page shell + one chart (monthly cases; cases by remoteness), bridge, no fixed linked-view bar |
| `#/c/<slug>?y=&a=&s=&st=` | Road-user chapters (Act 3): `cyclists`, `pedestrians`, `motorcyclists`, `cars`, `small` (vans, trucks and buses on one page, `?ru=vans\|heavy\|buses`; the old `#/c/vans`, `#/c/heavy`, `#/c/buses` redirect there). The query holds the linked-view state (year, age, sex, state) |
| `#/explore` | Filter dashboard (year, road user, sex, age) |

**Chapter page** (js/chapter.js)
1. **Vehicle intro**: the chapter's pixel vehicle drives across the screen (js/transitions.js), skippable; not played with `prefers-reduced-motion` or in the policy view.
2. **Story map** (js/storymap.js): the four charts sit in ONE window, staggered (2 x 2 with columns of different widths, 1 x 4 high/low on wide short windows, stacked on phones). A pixel road links chart 1 to 4 (START to ACTION PLAN) and a sprite of the chapter's vehicle drives along it, below the cards so it never covers data. Pause button; parked when reduced motion is on. Layout recomputes on resize; cards never overlap (tests/layout.mjs).
3. **Fixed LINKED VIEW bar** (js/linkedbar.js): `position: fixed; bottom: 0`. Year slider + Play, sex, age, state, Reset; clicking a mark in a chart moves the controls. Its height is published as `--barh`, so the page keeps free space under the Action Plan and footer.
4. **Action Plan** (js/actions.js) for that road user only: key findings, one Suggested Recommendation, a 3-step plan tagged DATA / PRACTICE, data still needed. Each item: **Show on the chart** (scrolls to the map, selects the data point, fades the other charts, blinking frame + "look here" ring, banner explaining why the number leads to the advice, **Remove highlight** button or Esc), **Read the source** button with one sentence on how the article relates to the finding, APA 7 in-text citation, and the chapter's APA 7 reference list.
5. Previous / next chapter buttons.

**Story arc (v20)**: Hook -> Act 1 WHEN -> Act 2 WHERE -> Act 3 WHO -> Act 4 ACTION (the finale). The chapter order lives in ONE place, `CHAPTERS` in js/config.js (`{slug, type, title, bridgeText}` plus act, short name, icon); the top nav, footer, overview selector, badges (`CHAPTER n / 7`, `ACT 3 · WHO · Cyclists`), previous / next and router all read it. A slim **progress trail** (js/arc.js, `<nav id="trail">`, one Tab stop per step, `aria-current="step"`) is on every page, and every step ends with a **bridge** (what we found, the question it raises, a Next button; numbers computed from the CSVs).

**Footer** (js/footer.js): data sources (APA 7), quick links to every chapter, project information, all references.

## Structure
`index.html` · `css/style.css` (base pixel style, audience chooser, gov theme, dashboard) · `css/narrative.css` (opening and finale) · `css/chapter.css` (v19 layout) ·
`js/` : `arc.js` (v20: progress trail, bridges, badges) · `context.js` (v20: When / Where pages) · `main.js` boot + routes · `router.js` · `chapter.js` · `storymap.js` · `linkedbar.js` · `actions.js` · `refs.js` (APA 7 sources, only ones seen on the publisher's page) · `home.js` · `footer.js` · `transitions.js` (vehicle intro) · `roaduser.js` (the four charts) · `narrative.js` · `dashboard.js` · `audience.js` · `endscene.js` · `config.js` (palette, chapter text, GenAI declaration) · `data.js` · `facts.js` (every number is computed from the CSVs) · `utils.js` · `vendor/d3.min.js`.
`data/` holds the 11 KNIME exports. **`road_trauma_rates.csv` was removed in v19**: nothing fetches or computes from it. Remoteness is shown as counts (`national_year_remoteness.csv`), state rates come from `state_year.csv`, months from `national_monthly.csv`, totals from `national_year_summary.csv`, deaths from `road_deaths_year.csv`.

## Tests (run before every submission)
`python3 tests/check_numbers.py` (numbers recomputed from the CSVs) · `node tests/layout.mjs` (story-map layout for 18 window sizes: no overlap, inside the map, gutters for the road) · `cd tests && npm i && node smoke.mjs` and `node smoke.mjs 390` (every route, Action Plan, highlight round trip, URL state, footer, no reference to the removed file) · `node tests/contrast.mjs` (data colours and v19 UI pairs, WCAG 4.5:1). All pass on v19. The writer also ran the site in headless Chromium at 1366x650, 1440x800, 1024x700, 820x1000 and 390x780 (reduced motion on) and checked screenshots; Lighthouse / axe / screen-reader checks are still the team's to run (ACCESSIBILITY_AUDIT.md).

## Data
- BITRE Hospitalised Injury Data (AIHW National Hospital Morbidity Database), 2011–2021: https://www.bitre.gov.au/publications/ongoing/hospitalised-injury
- ABS population for state rates: National, state and territory population (cat. 3101.0), Table 4, ERP at 30 June (310104.xlsx, joined in KNIME, exported as data/state_year.csv).
- data/road_deaths_year.csv (columns `deaths,year`): Annual_Trauma_Report_Tables_2024.xlsx, sheet T4 (Road Safety Data Hub, Road Trauma Australia 2024, Sept 2025).
Full APA 7 entries: footer of the site and js/refs.js.

## Before you submit (team checklist)
- Open every link in js/refs.js once. The DOIs and the WHO link of the six academic / WHO sources were looked up on the publishers' pages by the writer on 2 Dec 2026; `nrss2021`, `bitre2023a/b`, `aihw`, `abs2026`, `roadsafetyhub2025` come from earlier versions and were NOT re-opened.
- The overseas studies (Canada, US, Cochrane reviews) support the PRACTICE steps only; the text says they cannot be tested with this dataset.
- Replace the GitHub link in js/footer.js if the repository URL differs.

## Version history (short)
- v1-v14: scroll story, accessibility audit, number checks, public / government audiences. v15-v16: one chapter per road user, linked charts, Explore. v17-v18: dashboard linking, opening and finale.
- **v20 (part 3)**: chapter Smaller groups (`#/c/small`): an intro with ONE indexed chart (2011 = 100: vans and utes, heavy transport, buses; `js/small.js`), the sentence "These three groups are small, so read exact counts, not percentages.", and a `role="tablist"` (Left/Right/Home/End move focus, Enter/Space/click open a group; hrefs keep `?ru=` and the selected `?y=`; the story map is the tabpanel). Switching tabs keeps the scroll position and returns focus to the open tab. "under 1%" (vans) and "under 0.5%" (buses) are computed by `underPct()` in `js/config.js`; `tests/check_numbers.py` recomputes them from the CSVs. Story map, Action Plan, "Show on the chart" and the First Nations small-count message are unchanged.
- **v20 (part 2C)**: chapter Where (`#/c/where`, `js/where.js`) now has two charts. (i) 2021 crude state rate per 100,000 as a sorted lollipop; Vic (2012) and NSW (2017) are open hatched markers with a "series break" tag and a dashed stem, grey diamonds show 2011 only for the 6 states without a break; the title names the highest state and the lowest state with consistent counting (WA), never "lowest NSW". (ii) ONE remoteness chart: cases indexed to 2011 = 100 for Major Cities, Regional and Remote (direct labels, raw counts in the tooltip and table, "Remote is a small base" note), with Missing (home area not recorded; 546 cases in 2011 = 34,033 minus the three classes, 629 in 2021) as its own grey strip on its own scale below, because on the same axis it would flatten the other lines. Counts only: no population by remoteness, so no higher or lower risk. The policy-view brief now says "Lowest with consistent counting" and names the series breaks. `stateRateRange().lo` is the lowest state WITHOUT a series break.
- **v20 (step 4)**: Hook unit chart on ONE scale (1 square = 500 for hospital cases and road deaths; ratio line kept). Finale headline and text are computed: cyclists account for about half of the net rise (+2,772 of +5,472), 65+ growth is from a small base, 97% of the 2011-2021 rise had happened by 2017 and 2017-2021 is almost flat (partly the NSW counting change). One act numbering (`ACTS`, `HOOK_ACT`, `ARC`, `actChip()` in `js/config.js`) feeds the chips, the trail numbers (Hook = dot, then 1-4), the overview act groups and heading. Cyclists chapter: value labels no longer touch the card edge, the Australia label sits above the bars, and % labels no longer sit on the dashed line (label positions only, in `drawAge`, `drawState`, `drawFn`).
- **v20 (part 2B)**: chapter When (`#/c/when`, `js/when.js`) now has three linked views: (i) year x month heatmap in a blue ramp (changed from grey on the team's request) with the lowest month (Apr 2020) and Jul-Oct 2021 outlined in violet, (ii) % change vs the same month of 2019 for 2020 and 2021 (fixed axis -40% to +15%, zero line, end labels pushed apart), (iii) diverging bars of annual change 2020 vs 2019 by road user (road-user colours, sorted, % and counts). Pointing at or focusing a month in (i) or (ii) marks it in both. Heatmap: arrow keys (Left/Right month, Up/Down year, Home/End), Esc closes the tooltip and clears the month. The old overlapping lines are gone from `narrative.js`.
- **v20 (part 2A + 2D)**: Hook chart redrawn (unit chart 2011 vs 2021: 1 square = 500 hospital cases in ink, road deaths in a separate small block in `C.death`, 1 small square = 50; plus one thin line "hospital cases per road death", 2011 = 26.7, 2021 = 35.0, zero-based axis, series breaks marked). Legend outside the plot, direct labels, one Tab stop per chart, data table, no scroll-in animation under prefers-reduced-motion. The orange-red underline of the dialogue highlight was removed (orange is for cyclists only). Pixel-font headings, badges and labels now wrap instead of clipping; checked from 320 to 1440 px with `tests/headings_check.py` (Playwright + Chromium, optional: `python3 -m http.server 8123`, then `python3 tests/headings_check.py`).
- **v20 (part 1)**: story arc and navigation: one chapter order in `CHAPTERS`, progress trail, bridges, When / Where context pages (the old "Two quick checks" block left the overview), vans / heavy / buses merged into `#/c/small`. Chart designs unchanged; Hook, When and Where charts are redesigned in the next steps.
- **v19**: multi-page routes, story map with pixel road and driving vehicle, fixed linked-view bar, per-chapter Action Plan with chart highlight and APA 7 citations, complete footer, `road_trauma_rates.csv` removed, tests and documents updated.

## GenAI declaration
Claude (Anthropic) helped with the JavaScript, the D3 charts and the design; the team chose the topic and data, processed it in KNIME and checked everything. Full text and prompt summary: GENAI_DECLARATION.md and the top of js/config.js.
