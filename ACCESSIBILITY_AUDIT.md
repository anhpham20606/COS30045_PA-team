# Accessibility audit (copy into Design Book 4.1)
Contrast ratios computed with the WCAG 2.x formula. Graphical marks need >= 3:1 against the background (WCAG 1.4.11); text needs >= 4.5:1 (1.4.3).

| Colour | Hex | vs white | vs ink text | Graphics (>=3:1 on white) |
|---|---|---|---|---|
| Car occupant | #0072B2 | 5.2 | 3.2 | pass |
| Motorcyclist | #E69F00 | 2.3 | 7.4 | low: always outlined in ink |
| Pedal cyclist | #D55E00 | 3.9 | 4.3 | pass |
| Pedestrian | #009E73 | 3.4 | 4.9 | pass |
| Pick-up / van | #56B4E9 | 2.3 | 7.2 | low: always outlined in ink |
| Heavy transport | #CC79A7 | 3.1 | 5.4 | pass |
| Bus occupant | #F0E442 | 1.3 | 12.6 | low: always outlined in ink |
| Other / unknown | #999999 | 2.8 | 5.8 | low: always outlined in ink |
| Accent (violet) | #5E35B1 | 8.0 | 2.1 | pass |
| First Nations ink | #1B1B3A | 16.6 | 1.0 | pass |
| Non-Indigenous slate | #6B7A8F | 4.4 | 3.8 | pass |

Design measures: Okabe-Ito road-user palette (colour-blind safe); every mark also has an ink outline, direct labels or dash patterns, so colour is never the only cue; series-break and withheld data use dashed/open shapes; chart text 12-15 px; one Tab stop per chart with arrow-key movement; Esc closes tooltips; every chart has a text data table; reduced-motion respected.

## Still to run and record (results not available to the writer)
| Test | Tool | Result (team fills in) |
|---|---|---|
| Automated page audit | Lighthouse accessibility score | |
| Rule violations | axe DevTools / WAVE | |
| Colour-blind simulation (deuteranopia, protanopia) | Chrome DevTools > Rendering | |
| Keyboard-only walk-through: overview, progress trail (one Tab stop per step), bridges, 7 chapter pages (intro Skip, linked bar, Show on the chart, Remove highlight / Esc, prev / next), Explore, footer | Manual | |
| Screen reader pass (Ch1, Ch5) | NVDA or VoiceOver | |
| 200% zoom and 360 px width | Browser | |


## v19 accessibility measures (code)
- **Motion:** `prefers-reduced-motion`: no vehicle intro, the road vehicle stays parked at START, no blinking highlight (static thick violet frame, dashed ring). The guide vehicle has a Pause / Drive button for everyone (WCAG 2.2.2). The intro can be skipped with a button, click, Esc or Space.
- **Highlight:** never colour only: thick frame + dashed ring + text banner that explains the data point; other charts are faded with a 72% white layer (their text stays readable); Remove highlight button and Esc.
- **Fixed linked bar:** all controls are real buttons / selects / range with labels (age and state are selects, so keyboard users do not need to click chart marks); on phones the extra filters open from a Filters button (aria-expanded). The bar's height is reserved (`--barh`) so it never hides the Action Plan or footer.
- **Layout:** the story map recomputes on resize; cards never overlap (tests/layout.mjs); phones get a normal vertical flow. Chart text >= 12 px, touch targets >= 32 px in the bar and >= 36 px for navigation buttons.
- **Focus:** after a route change focus moves to the chapter heading; the highlight banner takes focus when it opens; in-page links (skip link, ACTION PLAN sign) move focus to their target.
- **Contrast (tests/contrast.mjs):** v19 UI pairs (violet bar, highlight banner, yellow signs, footer links, muted citation text) all >= 4.5:1. The test found two failing pairs (white on vermilion 3.87:1); both were changed to ink backgrounds.
- **Known limits:** the road and the vehicle are decorative (`aria-hidden`); in 'compact' cards (short windows) the chart subtitle is cut to one line with an ellipsis (the full text is still in the page and in the data table); FN-chart end labels need a card >= 290 px wide.

## Automated checks run by the writer (v19, jsdom + headless Chromium, not a substitute for the browser tests above)
| Check | File | Result |
|---|---|---|
| Overview, 7 chapters in the arc (2 context pages with one chart, bridge and no linked bar; 5 road-user pages with 4 cards, >= 3 charts, road, vehicle, plan with 1 recommendation + 3 steps, source buttons with https links, APA in-text citation, reference list, fixed bar, highlight round trip, URL state), Explore and footer at 1200 px and 390 px width in jsdom, no console error, no "n.p.", NaN, undefined or unfilled token | tests/smoke.mjs | pass |
| Label text on every data colour: best of white / ink, plus a halo for mid-tones | tests/contrast.mjs | pass |
| Every number quoted in the text recomputed from the CSV files | tests/check_numbers.py | ALL PASS |
| Story-map layout: no overlap, inside the map, gutters for the road, fit-to-window on common laptops and iPads (18 sizes) | tests/layout.mjs | pass |
| Chart text size | grep of font-size in js/ | all chart text >= 12 px |
Note: chapters 5-7 (heavy transport, bus, other) draw 3 charts because the First Nations index is replaced by a short message when 2011 counts are withheld or under 50 (by design, so no unreliable index is shown).

## v20 part 2A and 2D additions
- **Hook chart:** legend is real HTML outside the plot, swatches use the same fills as the marks; every label is at least 12 px (the chart is redrawn at the real container width, so text does not shrink on phones, and on narrow screens the two years stack); one Tab stop per chart (unit chart: 4 blocks, ratio line: 11 points) with arrow keys, tooltip on focus, Esc closes it; "View data table" lists all 11 years; the scroll-in animation is skipped under prefers-reduced-motion. Deaths are told apart from cases by colour (C.death on white 7.7:1), position, square size and direct labels, not by colour alone.
- **Headings:** `tests/headings_check.py` measures clipped or overflowing headings, badges, buttons and card titles at 15 widths from 320 to 1440 px on every route in both views (result: none).

## v20 part 2B additions (chapter When)
- Heatmap text is pure black or white, whichever has more contrast on that blue cell (tested strictly on 101 ramp steps in tests/contrast.mjs). Values are printed only when a cell is at least 44 px wide; on phones the cells show no numbers and months shrink to one letter, and the tooltip, aria-label and "View data table" carry every value. Violet is used only for "look here" (outlines, month cursor, readout).
- One Tab stop per chart (heatmap, % change line, bars); heatmap uses a 2-D arrow-key grid; the line and bars use the shared arrow-key roving of utils.tipOn; Esc closes the tooltip and clears the linked month.
- **Note for the team:** css/style.css has `svg text { fill: var(--ink) }`, which beats the SVG attribute `fill` on text. New code therefore sets text colour with `.style("fill", ...)` (this also fixed the "Road deaths" label colour of the Hook chart).

## v20 part 2C additions (chapter Where)
- Lollipop: one Tab stop, arrow keys, tooltip on focus; series-break states are told apart by an open hatched marker, a dashed stem and the words "series break 2012 / 2017" (not colour alone). Legend is outside the plot. "View data table" lists rate, cases, population, 2011 rate and counting status.
- Remoteness lines: line style AND marker shape differ per class (circle solid, square dashed, triangle dotted, open diamond grey); 44 markers in one Tab stop with arrow keys; end labels pushed apart; table shows cases and index per class and the total (= national).
- Phones: fewer axis ticks, short labels ("Major", "Regional"), year labels every second year; no text below 12 px.

## v20 part 3 additions (chapter Smaller groups)
- Tabs: `role="tablist"` with `role="tab"` links, `aria-selected`, roving `tabindex` (one Tab stop), Left/Right/Up/Down/Home/End move focus (wrapping), Enter, Space and click open the group (manual activation, so Back is not flooded); `#storymap` is the `tabpanel` (`aria-labelledby` = open tab); after a tab is used the focus returns to the open tab and the scroll position is kept.
- Chart above the tabs: three groups told apart by colour, marker SHAPE (circle, square, triangle) and direct labels with exact counts; the open group is thicker and underlined in its label; bus yellow is an ink line with yellow markers; one Tab stop, tooltip on focus, Esc closes it, "View data table".
