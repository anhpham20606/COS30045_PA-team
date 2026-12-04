/* config.js | Constants, colour palette, chapter text and transition settings (single source of truth).

   =====================================================================
   GENAI DECLARATION (COS30045 requirement), written in plain language
   =====================================================================
   AI tool used      : Claude (Anthropic), in the claude.ai chat.
   What Claude helped with:
     1. JAVASCRIPT : Claude wrote and revised the JavaScript of this site (data loading, state handling, tooltips,
                     keyboard support, sliders, resize handling, error handling, tests) from the team's prompts.
     2. D3         : Claude wrote and revised the D3 v7 chart code (scales, axes, line, area, bar, dumbbell, lollipop,
                     butterfly (age x sex) bars, state bars, index lines, a linked year/age/sex/state selection across four charts per chapter, an Explore dashboard, transitions).
     3. DESIGN     : Claude suggested the story structure (question, headline, "so what", bridge), the chart types,
                     the colour system, the pixel-art layout, the accessibility design and the wording of captions and notes.
   What the team did : chose the topic and the data, cleaned, joined and exported all CSV files in KNIME, wrote the prompts,
                       ran the site, compared the numbers with the KNIME output and takes responsibility for the final work.
   What Claude did NOT do : build the KNIME workflow, or run the usability and accessibility tests with real participants.
   Every file starts with a header comment that points to this declaration (the same text is in GENAI_DECLARATION.md).

   SUMMARY OF PROMPTS (what we asked, in simple words)
     P1  "Check my KNIME CSV files and suggest a data story about hospitalised road-crash injuries."
         -> Claude checked the files and proposed 7 chapters.
     P2  "Build a 7-chapter scroll story website with D3 v7, one JavaScript file per chart, reading the CSV files."
         -> Claude wrote index.html, css/style.css, js/main.js, js/data.js, js/utils.js and js/charts/ch1..ch7.
     P3  "Make people want to keep scrolling: a question for each chapter, a 'so what' box, a hook to the next chapter."
         -> Claude wrote the chapter text in this file (CHAPTERS).
     P4  "Use a fun pixel-art style with my 8 pixel images and a vehicle that drives past between chapters."
         -> Claude wrote css/style.css, js/transitions.js and js/endscene.js.
     P5  "Check the site against the marking rubric and fix everything."
         -> Claude fixed bugs, made colours consistent, improved keyboard access, corrected claims and added comments.
     P6  "Add road deaths as a second dataset, and check my cleaned CSV files."
         -> Claude added the deaths chart in Chapter 1 and made data.js accept the cleaned files.
     P7  "Review the whole site for story consistency and wording that goes beyond the data, then fix it."
         -> Claude reworded claims (Chapters 1-7), added the indexed deaths-vs-hospitalised chart, a 2014 annotation,
            series-break warnings and direct labels on the stacked area.
     P8  "Update the data sources after adding the Road Trauma Australia 2024 tables."
         -> Claude updated the source lines and added the Table 9 and Table 20 rates.
     P9  "Draw a pixel road from a START point that runs through every chart to the end."
         -> Claude wrote js/trail.js (SVG road, numbered gates, scroll-driven car) and the trail styles in css/style.css.
     P10 "Fix every inconsistency found in the review and show no n.p. label in charts."
         -> Claude edited ch1-ch7, utils.js, config.js, data.js and wrote ACCESSIBILITY_AUDIT.md.
     P11 "Review against the rubric, fix every error, and split the commits between the two team members by chart."
         -> Claude fixed the Chapter 3 share claim and the Chapter 6 label, moved the AIHW rates into a separate rates file (removed again in v19),
            served D3 locally and prepared the commits.
     P12 "Review the website against the rubric, fix the errors you find, write the Design Book and draw the wireframe."
         -> Claude fixed clipped labels (Ch 1.2, 6.1), the axis-title overlap (Ch 2.2), the empty drill-down default (Ch 5.2),
            mobile labels (Ch 5.5) and the Ch 4 lead, and drafted Design Book text and the wireframe image for the team to revise.
     P13 "Fix every rubric and consistency issue found in the review (wording, colours, remoteness chart, First Nations bars, tests)."
         -> Claude corrected the wording in Chapters 2-6 against the CSVs, switched the Chapter 2 heatmap to greys, plotted the
            Table 20 remoteness rates as their own chart, removed percentages that rested on withheld counts, added automatic
            label contrast, tooltips on the small multiples, per-file loading fallback and the checks in tests/.
     P14 "Review the site as a data-visualisation expert, then fix everything for the highest rubric score, and describe in the
          declaration that Claude helped with JavaScript, D3 and design."
         -> Claude redrew Chapter 2's second chart as % change vs 2019 on a zero-based axis (the old axis started at 2,000),
            added the Table 9 rate chart to Chapter 4 (counts vs rates by age), added series-break warnings to Chapters 3, 4 and 6,
            fixed the Chapter 6 age order and small-base flag, the Chapter 5 end labels, wording and colours, removed the
            duplicate state ranking, and rewrote this declaration.

     P15 "Add a second theme for government and policy makers: an audience chooser on arrival, a smooth animated switch, a simpler design
          in the same colours."
         -> Claude wrote js/audience.js (chooser dialog, canvas pixel-wipe transition, switch button), the "Government view" block at the end
            of css/style.css, the briefing section in index.html and the POLICY and SHORT texts in this file. The public view is unchanged.

     P16 "Restructure the site: one chapter per road user (cyclist, pedestrian, motorcyclist, car, van/ute, heavy transport, bus), every chapter
          on a single screen with no scrolling, each with a key finding and a solution; Chapter 8 gives recommendations by category."
         -> Claude wrote js/facts.js, js/roaduser.js (generic one-screen chapter), rewrote js/charts/ch8_actions.js and js/main.js, replaced the
            chapter text below (ROADUSERS) and added the "one-screen slide" block at the end of css/style.css. The old trail/strip scenes are no longer used.

     P17 "Audit the site against the rubric, then link the four charts of each chapter like a dashboard (year slider, age rows, sex buttons,
          state bars, highlight in the other charts)."
         -> Claude rewrote js/roaduser.js (shared chapter state, violet selection, year guide lines, focus kept after redraw), added
            facts.ageRowsAt / selSeries, utils.slider sync/stop, the LINKED VIEW bar CSS, and fixed two wordings (Ch1 share claim, Ch4 title).

     P18 "Add an opening (deaths vs hospital cases, as a chat dialogue with a dot chart) and a finale (older people and cyclists, then solutions for the public and for policy makers) to the pixel-art site."
         -> Claude wrote js/narrative.js and css/narrative.css, added the two sections to index.html and two calls in js/main.js. The chapter charts are unchanged.

     P19 "Refactor the site into one page per road-user chapter: a pixel story map with a road and a driving vehicle, a fixed LINKED VIEW bar at
          the bottom, an Action Plan + Suggested Recommendation per chapter that highlights the chart it comes from, APA 7 citations, a complete
          footer, and stop using the separate rates file everywhere (it was deleted)."
         -> Claude wrote js/router.js, js/chapter.js, js/storymap.js, js/linkedbar.js, js/actions.js, js/refs.js, js/home.js, js/footer.js,
            rewrote js/transitions.js (vehicle intro), js/roaduser.js, js/main.js, js/config.js, css/chapter.css and the tests, and removed
            js/charts/ch8_actions.js. The academic sources in js/refs.js were looked up on the publishers' pages; the team must re-check each
            link before submission (see GENAI_DECLARATION.md).

     P20 "Part 1, story arc and navigation: one chapter order (when, where, cyclists, pedestrians, motorcyclists, cars, smaller groups), a progress trail
          (hook, when, where, who, action), a bridge (finding, question, Next) at the end of every step, context pages without the linked-view bar,
          vans / heavy / buses merged into one page, and remove the 'Two quick checks' block from the overview."
         -> Claude added CHAPTERS / ACTS / HOOK_BRIDGE at the end of this file, wrote js/arc.js and js/context.js, and changed js/main.js, js/chapter.js,
            js/home.js, js/footer.js, js/router.js, index.html, css/chapter.css, the tests and the docs. Chart designs were not changed.

     P21 "Part 2A, Hook chart: replace the 80-dot-per-year chart by a unit chart for 2011 and 2021 (1 square = 500 hospital cases, 10 columns, deaths in a separate
          small block with their own accent colour), plus ONE thin line chart of hospital cases per road death; legend outside the plot, direct labels, reduced-motion
          safe, keyboard and data-table support. Part 2D, heading overflow: long pixel-font headings wrap from 320 to 1440 px."
         -> Claude rewrote introChart() in js/narrative.js, added C.death, rewrote the hook text in index.html (numbers now data-fill), added the heading block at the
            end of css/chapter.css, wrote tests/headings_check.py, and extended tests/smoke.mjs, tests/check_numbers.py and tests/contrast.mjs.

     P22 "Part 2B, chapter When: replace the overlapping 2019/2020/2021 monthly lines by three linked views: a year x month heatmap in greys (lowest month and
          Jul-Oct 2021 outlined in violet, tooltip, arrow keys, data table), a % change vs the same month of 2019 line for 2020 and 2021 (fixed axis, zero line,
          direct end labels), and diverging bars of the annual change 2020 vs 2019 by road user; careful wording (coincides with, no travel or exposure data)."
         -> Claude wrote js/when.js, changed js/context.js and js/narrative.js (old monthly chart removed), the When title and lead here, css/chapter.css, and
            extended tests/smoke.mjs and tests/check_numbers.py.

     P23 "Hook unit chart on ONE scale (1 square = 500 for cases and deaths, ratio line kept); finale headline and text: cyclists are about half of the net rise,
          65+ growth is from a small base, 97% of the rise happened by 2017 (all computed); one ACT numbering for chip, trail and home text; fix label collisions
          in the cyclists chapter (bar value labels at the card edge, Australia label over the axis, % labels over the dashed line)."
         -> Claude changed introChart() and finale() in js/narrative.js, ACTS / HOOK_ACT / ARC / actChip() here, js/arc.js, js/home.js, index.html, label positions in
            js/roaduser.js (drawAge, drawState, drawFn only), css/chapter.css and the tests.

     P24 "Part 2C, chapter Where: replace the 2011 vs 2021 grouped bars by (i) a sorted lollipop of the 2021 crude state rate per 100,000 (open hatched markers for
          Vic and NSW series breaks, never 'lowest: NSW' without the warning) and (ii) ONE remoteness chart: cases indexed to 2011 = 100 for Major Cities, Regional,
          Remote and Missing (own grey class), raw counts in tooltip and table, 'small base' note for Remote, counts-only caveat."
         -> Claude wrote js/where.js, changed js/context.js, removed contextCharts() from js/narrative.js, stateRateRange() in js/facts.js (comparable option), the
            policy-view brief in index.html / js/home.js (lowest comparable state), the Where title and lead here, css/chapter.css and the tests.

     P25 "Part 3, chapter Smaller groups (#/c/small): role=tablist with arrow keys synced with ?ru= and ?y=, ONE small indexed chart (2011 = 100) of vans, heavy
          transport and buses above the tabs, the shared sentence 'These three groups are small, so read exact counts, not percentages', and the share thresholds
          ('under 1%', 'under 0.5%') computed from the CSVs instead of typed."
         -> Claude wrote js/small.js, changed js/chapter.js (small-page intro + tablist; mountCharts() untouched), js/main.js (keep scroll, announce the group),
            underPct() and two finding texts here, css/chapter.css and the tests.

     P26 "Chapter When heatmap: change the ramp from grey to a blue tone (the team's decision). NOTE: blue is also the Car occupant colour; this ramp is a light-to-dark
          single-hue ramp for counts, with no meaning as a road user. This is a deliberate exception to 'counts-as-intensity = greys' for this one chart."
         -> Claude changed js/when.js (ramp, legend label, white underlay under the violet outlines) and the tests (smoke, contrast, check_numbers).

   COLOUR RULES (one meaning per colour inside a chapter)
     - Road-user colours (colour-blind safe Okabe-Ito set) are used only for road users (chapter trend lines and swatches, state bars, Explore dashboard).
     - Sex uses dark and light greys; First Nations vs non-Indigenous use dark ink vs slate (never road-user colours). Slate means
       "non-Indigenous" only: road deaths (Chapter 1) are drawn in dark ink with a dashed line and a direct label.
     - Counts shown as intensity and rates (Explore dashboard, Chapter 8) use greys, never a road-user hue.
     - Totals (Chapters 1, 2, 5, 7) use dark ink. Violet (C.acc) is the one "look here" accent; orange-red (C.hi) belongs to Pedal cyclist only.
     - Road deaths (Hook chart only) use C.death, a deep magenta that no road user, sex group or "look here" mark uses.
     - Rate maps and rate lines use neutral greys and line styles, so no hue is reused with a second meaning. */

export const C = {
  ink: "#1B1B3A",
  hi: "#D55E00", // road-user colour for Pedal cyclist ONLY
  acc: "#5E35B1", // the one "look here" accent (selected state, 2020 line); never a road-user colour
  blue: "#0072B2",
  sky: "#56B4E9",
  green: "#009E73",
  yellow: "#F0E442",
  orange: "#E69F00",
  purple: "#CC79A7",
  grey: "#999999",
  light: "#C9C9DA",
  slate: "#6B7A8F",
  death: "#A8003F", // v20 part 2A: the ONE colour for road DEATHS (Hook chart, deaths line); deep magenta, never a road-user colour, never violet
};
export const SRC = "Source: BITRE Hospitalised Injury Data (AIHW National Hospital Morbidity Database), 2011–2021.";

// Road-user grouping used by every chart (the CSV files use slightly different names)
export const KEYS = [
  "Car occupant",
  "Motorcyclist",
  "Pedal cyclist",
  "Pedestrian",
  "Pick-up / van",
  "Heavy transport",
  "Bus occupant",
  "Other / unknown",
];
export const COL = {
  "Car occupant": C.blue,
  Motorcyclist: C.orange,
  "Pedal cyclist": C.hi,
  Pedestrian: C.green,
  "Pick-up / van": C.sky,
  "Heavy transport": C.purple,
  "Bus occupant": C.yellow,
  "Other / unknown": C.grey,
};
export const ICON = {
  "Car occupant": "car",
  "Pick-up / van": "suv",
  "Bus occupant": "bus",
  Motorcyclist: "scooter",
  "Pedal cyclist": "bicycle",
};
export const group = (n) =>
  /^Car/.test(n)
    ? "Car occupant"
    : /^Heavy/.test(n)
      ? "Heavy transport"
      : /^Pick-up/.test(n)
        ? "Pick-up / van"
        : /^Bus/.test(n)
          ? "Bus occupant"
          : ["Motorcyclist", "Pedal cyclist", "Pedestrian"].includes(n)
            ? n
            : "Other / unknown";

// Non-road-user categories get their own neutral colours so they never clash with COL
export const SEX_COL = { Female: C.light, Male: "#3B3B4F" };
export const GROUP_COL = { "First Nations people": C.ink, "Non-Indigenous": C.slate };

export const AGES = ["0-7", "8-16", "17-25", "26-39", "40-64", "65-74", "75+"];
export const STATES = ["NSW", "Vic", "Qld", "WA", "SA", "Tas", "ACT", "NT"];

export const FACING = { car: "r", suv: "l", bus: "r", scooter: "l", bicycle: "r", truck: "r", pedestrian: "r" }; // direction each sprite faces

// One animated vehicle intro before each chapter opens (public view only): sprite, direction it drives (r/l), height in px.
// js/transitions.js plays it when a chapter page opens. truck.png and pedestrian.png are pixel sprites drawn for the road users that had none.
export const TRANS = {
  cyclists: { v: "bicycle", d: "r", h: 220 },
  pedestrians: { v: "pedestrian", d: "r", h: 190 },
  motorcyclists: { v: "scooter", d: "l", h: 220 },
  cars: { v: "car", d: "r", h: 230 },
  vans: { v: "suv", d: "l", h: 240 },
  heavy: { v: "truck", d: "r", h: 240 },
  buses: { v: "bus", d: "r", h: 250 },
  small: { v: "truck", d: "r", h: 240 }, // v20: the merged "smaller groups" page (the intro uses the sprite of the selected group, see js/chapter.js)
};

// v20: short chapter names for the navigation and the footer now live in CHAPTERS (end of this file).

/* ROADUSERS: one entry per chapter page (one road user each). Numbers are NOT typed here: every function receives F (computed from the CSVs in
   js/facts.js) and H (formatters), so the text always matches the data.
   finding(F,H)  : three bullets shown as "Key findings" at the end of the chapter and the first one as the headline above the story map.
   rec           : the ONE Suggested Recommendation of the chapter.
   solution[]    : the Action Plan (3 steps). tag "data" = follows from the charts (who to target, what to measure); tag "practice" = widely used
                   road-safety advice that this dataset does not test.
   Every rec / step has:
     ev   : which chart and which data point it points at {chart: trend|age|state|fn, year?, age?, state? ("top" = the state with the highest share)}
     why  : (F,H,X) => one or two sentences saying why the number at that spot leads to the recommendation (X.top = top state row, X.au = Australian share)
     refs : keys of REFS in js/refs.js (APA 7). The "why linked" sentence for each article is in REFS[key].why, so no claim goes beyond the source.
   gap = data we would need to turn counts into risk. */
// v20 part 3: "under N%" is never typed: N is the first round threshold above the computed share (tests/check_numbers.py recomputes it from the CSV files).
export const underPct = (v) => [0.5, 1, 2, 5, 10, 25, 50].find((t) => v < t) ?? 100;

export const ROADUSERS = [
  {
    key: "Pedal cyclist", slug: "cyclists", short: "Cyclists", q: "Cyclists: rising fast",
    finding: (F, H) => [
      `<b>${H.pct(F.chg)}</b> since 2011 (${H.fmt(F.n11)} to ${H.fmt(F.n21)}). Cyclists gained far more share of all cases than any other group: ${F.s11.toFixed(1)}% to ${F.s21.toFixed(1)}%.`,
      `Middle-aged and older riders drive the rise: ages 40–64 ${H.fmt(F.age(2011, "40-64"))} to ${H.fmt(F.age(2021, "40-64"))} (${H.pct(F.ageChg("40-64"))}), ages 65–74 ${H.fmt(F.age(2011, "65-74"))} to ${H.fmt(F.age(2021, "65-74"))}.`,
      `${F.male21}% of cases are male. The data cannot say whether more people ride or riding became riskier.`,
    ],
    rec: {
      title: "Separate bikes from fast traffic where riding is growing",
      text: "Build protected lanes and lower speeds on routes where bikes mix with cars, and count riders so a rise in cases can be turned into a risk rate.",
      ev: { chart: "trend", year: 2021 },
      why: (F, H) => `Cyclist cases rose ${H.pct(F.chg)} (${H.fmt(F.n11)} to ${H.fmt(F.n21)}) and their share of all cases grew from ${F.s11.toFixed(1)}% to ${F.s21.toFixed(1)}%. A rising count on a rising share is the signal to act where bikes and cars meet. The data cannot say whether more people ride.`,
      refs: ["teschke2012", "nrss2021"],
    },
    solution: [
      { tag: "practice", text: "Give riders their own space: protected lanes, and lower speeds where bikes mix with cars (Safe System).", ev: { chart: "state", state: "top" }, refs: ["teschke2012"],
        why: (F, H, X) => `${X.top.state} has the highest cyclist share of its cases (${X.top.share.toFixed(1)}% in 2021, Australia ${X.au.toFixed(1)}%). Routes there are a sensible place to start.` },
      { tag: "data", text: "Target ages 40–64 and 65+, where cases grew most, with route, skills and helmet programmes.", ev: { chart: "age", year: 2021, age: "40-64" }, refs: ["olivier2017"],
        why: (F, H) => `Ages 40–64 went from ${H.fmt(F.age(2011, "40-64"))} to ${H.fmt(F.age(2021, "40-64"))} cases (${H.pct(F.ageChg("40-64"))}); ages 65–74 from ${H.fmt(F.age(2011, "65-74"))} to ${H.fmt(F.age(2021, "65-74"))}. Programmes aimed here reach where the rise is.` },
      { tag: "data", text: "Count the riders first: bike counts turn a rise in cases into a risk rate.", ev: { chart: "trend", year: 2021 }, refs: ["bitre2023a"],
        why: (F, H) => `The line shows counts only (${H.fmt(F.n21)} in 2021). Without trips or distance by bike we cannot tell whether risk rose or more people rode.` },
    ],
    gap: "Distance or trips by bike, and whether e-bikes are in the count (the data does not separate them).",
  },
  {
    key: "Pedestrian", slug: "pedestrians", short: "Pedestrians", q: "Pedestrians: falling",
    finding: (F, H) => [
      `<b>${H.pct(F.chg)}</b> since 2011 (${H.fmt(F.n11)} to ${H.fmt(F.n21)}); share ${F.s11.toFixed(1)}% to ${F.s21.toFixed(1)}%.`,
      `The fall is in young people: ages 17–25 ${H.fmt(F.age(2011, "17-25"))} to ${H.fmt(F.age(2021, "17-25"))}, ages 8–16 ${H.fmt(F.age(2011, "8-16"))} to ${H.fmt(F.age(2021, "8-16"))}. Ages 65–74 did not fall (${H.fmt(F.age(2011, "65-74"))} to ${H.fmt(F.age(2021, "65-74"))}).`,
      `Ages 40–64 are the largest group (${H.fmt(F.age(2021, "40-64"))} in 2021). The data cannot say if people walk less or roads got safer.`,
    ],
    rec: {
      title: "Keep speeds low where older people walk",
      text: "Keep lowering speeds and adding safe crossings where people walk, with older pedestrians (65–74, no fall since 2011) as a named priority.",
      ev: { chart: "age", year: 2021, age: "65-74" },
      why: (F, H) => `Overall pedestrian cases fell ${H.pct(F.chg)}, but ages 65–74 did not (${H.fmt(F.age(2011, "65-74"))} to ${H.fmt(F.age(2021, "65-74"))}). A group that is not following the national fall is where a targeted measure adds most.`,
      refs: ["tefft2013", "nrss2021"],
    },
    solution: [
      { tag: "practice", text: "Keep lowering speeds and adding safe crossings where people walk, so the fall continues.", ev: { chart: "trend", year: 2021 }, refs: ["tefft2013"],
        why: (F, H) => `Cases fell ${H.pct(F.chg)} (${H.fmt(F.n11)} to ${H.fmt(F.n21)}). The data cannot say why, so keep the measures that plausibly help and measure walking at the same time.` },
      { tag: "data", text: "Focus on ages 40–64 (largest group) and 65–74 (no fall).", ev: { chart: "age", year: 2021, age: "40-64" }, refs: ["tefft2013"],
        why: (F, H) => `Ages 40–64 are the largest group (${H.fmt(F.age(2021, "40-64"))} cases in 2021). Ages 65–74 are the group with no fall, so both deserve attention.` },
      { tag: "data", text: "Measure walking trips, so a fall from less walking is not mistaken for safer roads.", ev: { chart: "trend", year: 2021 }, refs: ["bitre2023a"],
        why: (F, H) => `The line shows counts only. If people walked less, cases would fall without roads becoming safer; trips by age are the missing denominator.` },
    ],
    gap: "Walking trips or distance by age; where the crash happened (crossing, driveway, road).",
  },
  {
    key: "Motorcyclist", slug: "motorcyclists", short: "Motorcyclists", q: "Motorcyclists: rising counts",
    finding: (F, H) => [
      `<b>${H.pct(F.chg)}</b> since 2011 (${H.fmt(F.n11)} to ${H.fmt(F.n21)}) but the share stayed near ${Math.round(F.s21)}% (${F.s11.toFixed(1)}% to ${F.s21.toFixed(1)}%).`,
      `${F.male21}% are male; ages 40–64 are the largest group (${H.fmt(F.age(2021, "40-64"))}). Fastest growth, from a small base: ages 65–74 ${H.fmt(F.age(2011, "65-74"))} to ${H.fmt(F.age(2021, "65-74"))}, 75+ ${H.fmt(F.age(2011, "75+"))} to ${H.fmt(F.age(2021, "75+"))}.`,
      `Without riding distance, the data cannot say if each rider is at higher risk.`,
    ],
    rec: {
      title: "Make full protective gear the norm for every rider",
      text: "Back rider training and full protective gear (helmet, jacket, gloves), especially for new and returning riders, and watch riders aged 65+.",
      ev: { chart: "trend", year: 2021 },
      why: (F, H) => `Motorcyclist cases rose ${H.pct(F.chg)} (${H.fmt(F.n11)} to ${H.fmt(F.n21)}) while the share stayed near ${Math.round(F.s21)}%: the count is growing with the whole system, so protecting each rider is the practical lever.`,
      refs: ["liu2008"],
    },
    solution: [
      { tag: "practice", text: "Rider training and full protective gear (helmet, jacket, gloves), especially for new and returning riders.", ev: { chart: "age", year: 2021, age: "40-64" }, refs: ["liu2008"],
        why: (F, H) => `Ages 40–64 are the largest group (${H.fmt(F.age(2021, "40-64"))} cases in 2021), so gear and training messages should reach mid-life and returning riders, not only the young.` },
      { tag: "practice", text: "Check roadside hazards on popular riding routes.", ev: { chart: "state", state: "top" }, refs: ["nrss2021"],
        why: (F, H, X) => `${X.top.state} has the highest motorcyclist share of its cases (${X.top.share.toFixed(1)}% in 2021, Australia ${X.au.toFixed(1)}%). Route audits there would reach the most riders per dollar of survey effort.` },
      { tag: "data", text: "Watch riders 65+: small numbers, fastest growth.", ev: { chart: "age", year: 2021, age: "65-74" }, refs: ["bitre2023b"],
        why: (F, H) => `Ages 65–74 went from ${H.fmt(F.age(2011, "65-74"))} to ${H.fmt(F.age(2021, "65-74"))} and 75+ from ${H.fmt(F.age(2011, "75+"))} to ${H.fmt(F.age(2021, "75+"))}. The base is small, so track it every year before concluding.` },
    ],
    gap: "Registrations and distance ridden by age; helmet and gear use.",
  },
  {
    key: "Car occupant", slug: "cars", short: "Cars", q: "Car occupants: nearly half",
    finding: (F, H) => [
      `<b>${H.pct(F.chg)}</b> since 2011 (${H.fmt(F.n11)} to ${H.fmt(F.n21)}). Still the largest group, but its share fell from ${F.s11.toFixed(1)}% to ${F.s21.toFixed(1)}%.`,
      `Fastest in counts: ages 26–39 ${H.pct(F.ageChg("26-39"))} and 75+ ${H.pct(F.ageChg("75+"))}. Ages 17–25 are flat (${H.fmt(F.age(2011, "17-25"))} to ${H.fmt(F.age(2021, "17-25"))}) but make up ${Math.round((F.age(2021, "17-25") / F.n21) * 100)}% of cases.`,
      `Only ${F.male21}% are male, close to an even split (drivers and passengers are combined here).`,
    ],
    rec: {
      title: "Manage speed and protect young and older occupants",
      text: "Manage speeds, favour cars with top safety ratings and keep graduated licensing for young drivers; look at ages 26–39 and 75+, the fastest rises.",
      ev: { chart: "age", year: 2021, age: "17-25" },
      why: (F, H) => `Ages 17–25 are flat (${H.fmt(F.age(2011, "17-25"))} to ${H.fmt(F.age(2021, "17-25"))}) yet still ${Math.round((F.age(2021, "17-25") / F.n21) * 100)}% of car cases in 2021: a large, stable group is where an existing measure such as graduated licensing matters most.`,
      refs: ["russell2022", "who2023"],
    },
    solution: [
      { tag: "practice", text: "Manage speeds and favour cars with top safety ratings; seat-belt use keeps crash forces survivable.", ev: { chart: "trend", year: 2021 }, refs: ["who2023"],
        why: (F, H) => `Car cases rose ${H.pct(F.chg)} (${H.fmt(F.n11)} to ${H.fmt(F.n21)}) while their share fell to ${F.s21.toFixed(1)}%. The largest group still sets the total, so system-wide basics (speed, belts) move the national count most.` },
      { tag: "practice", text: "Keep graduated licensing for young drivers (ages 17–25 are about a quarter of car cases).", ev: { chart: "age", year: 2021, age: "17-25" }, refs: ["russell2022"],
        why: (F, H) => `Ages 17–25 are ${Math.round((F.age(2021, "17-25") / F.n21) * 100)}% of car cases (${H.fmt(F.age(2021, "17-25"))} of ${H.fmt(F.n21)} in 2021).` },
      { tag: "data", text: "Look at ages 26–39 and 75+: the fastest rises in counts.", ev: { chart: "age", year: 2021, age: "26-39" }, refs: ["bitre2023b"],
        why: (F, H) => `Ages 26–39 rose ${H.pct(F.ageChg("26-39"))} and 75+ ${H.pct(F.ageChg("75+"))} between 2011 and 2021, the fastest rises of any age band in this chapter.` },
    ],
    gap: "Driver versus passenger, seating position and distance driven.",
  },
  {
    key: "Pick-up / van", slug: "vans", short: "Vans / utes", q: "Vans and utes: small, growing",
    finding: (F, H) => [
      `<b>${H.pct(F.chg)}</b> since 2011 (${H.fmt(F.n11)} to ${H.fmt(F.n21)}), yet still under ${underPct(F.s21)}% of all cases (${F.s21.toFixed(1)}%).`,
      `Ages 17–25 are the largest group in 2021 (${H.fmt(F.age(2021, "17-25"))}, up from ${H.fmt(F.age(2011, "17-25"))}); ages 65–74 rose ${H.fmt(F.age(2011, "65-74"))} to ${H.fmt(F.age(2021, "65-74"))}. ${F.male21}% are male.`,
      `Counts are small, so a few cases move the percentages a lot.`,
    ],
    rec: {
      title: "Report vans and utes on their own, every year",
      text: "Give this small group its own annual line in injury reports and add fleet-safety rules (speed, fatigue, belts) for work vehicles.",
      ev: { chart: "trend", year: 2021 },
      why: (F, H) => `Cases rose ${H.pct(F.chg)} (${H.fmt(F.n11)} to ${H.fmt(F.n21)}) but the group is only ${F.s21.toFixed(1)}% of all cases, so it hides inside the total unless it is reported separately.`,
      refs: ["bitre2023a", "who2023"],
    },
    solution: [
      { tag: "practice", text: "Fleet safety for work vans and utes: speed and fatigue rules, belts for every occupant.", ev: { chart: "trend", year: 2021 }, refs: ["who2023"],
        why: (F, H) => `Counts rose ${H.pct(F.chg)}; the data does not say how many of these occupants were at work, so fleet rules are practice, not a tested finding.` },
      { tag: "data", text: "Report this group on its own each year: the counts are small and swing.", ev: { chart: "trend", year: 2021 }, refs: ["bitre2023a"],
        why: (F, H) => `${H.fmt(F.n21)} cases in 2021 is ${F.s21.toFixed(1)}% of all cases. A few cases move the line, so a yearly report with the exact counts is safer than percentages.` },
      { tag: "data", text: "Support young occupants (17–25), the largest group.", ev: { chart: "age", year: 2021, age: "17-25" }, refs: ["bitre2023b"],
        why: (F, H) => `Ages 17–25 are the largest group in 2021 (${H.fmt(F.age(2021, "17-25"))} cases, up from ${H.fmt(F.age(2011, "17-25"))}).` },
    ],
    gap: "Work versus private use, and kilometres driven.",
  },
  {
    key: "Heavy transport", slug: "heavy", short: "Heavy", q: "Heavy transport: falling",
    finding: (F, H) => [
      `<b>${H.pct(F.chg)}</b> since 2011 (${H.fmt(F.n11)} to ${H.fmt(F.n21)}), about ${F.s21.toFixed(1)}% of all cases. ${F.male21}% are male.`,
      `Ages 40–64 are half of cases and fell ${H.fmt(F.age(2011, "40-64"))} to ${H.fmt(F.age(2021, "40-64"))} (${H.pct(F.ageChg("40-64"))}).`,
      `These are injured truck occupants only, not people hurt by trucks. Freight activity is not in the data.`,
    ],
    rec: {
      title: "Pair the fall with freight activity before claiming a gain",
      text: "Keep fatigue and speed rules and driver-assist technology, and add freight kilometres and the other party in the crash before calling the fall a safety gain.",
      ev: { chart: "trend", year: 2021 },
      why: (F, H) => `Heavy-transport cases fell ${H.pct(F.chg)} (${H.fmt(F.n11)} to ${H.fmt(F.n21)}). Freight activity is not in the data, so the fall could reflect less freight rather than safer driving.`,
      refs: ["bitre2023a", "nrss2021"],
    },
    solution: [
      { tag: "practice", text: "Keep fatigue and speed rules, and add driver-assist safety in new trucks.", ev: { chart: "age", year: 2021, age: "40-64" }, refs: ["nrss2021"],
        why: (F, H) => `Ages 40–64 are the largest group (${H.fmt(F.age(2021, "40-64"))} cases in 2021, ${H.pct(F.ageChg("40-64"))} since 2011), so measures aimed at experienced, long-hour drivers reach most of the cases.` },
      { tag: "data", text: "Pair counts with freight kilometres before claiming a safety gain.", ev: { chart: "trend", year: 2021 }, refs: ["bitre2023a"],
        why: (F, H) => `The line falls (${H.fmt(F.n11)} to ${H.fmt(F.n21)}) but has no freight denominator. A fall in kilometres would give the same picture.` },
      { tag: "data", text: "Add the other party in the crash: this count leaves out people hurt by trucks.", ev: { chart: "trend", year: 2011 }, refs: ["bitre2023a"],
        why: (F, H) => `${H.fmt(F.n11)} cases in 2011 are truck occupants only. The BITRE data dictionary lists a counterparty field, which would show who else was hurt.` },
    ],
    gap: "Freight kilometres, and the injured person's counterpart (car, cyclist, pedestrian).",
  },
  {
    key: "Bus occupant", slug: "buses", short: "Buses", q: "Bus occupants: small, swinging",
    finding: (F, H) => [
      `<b>${H.pct(F.chg)}</b> since 2011 (${H.fmt(F.n11)} to ${H.fmt(F.n21)}) but the count peaked at ${H.fmt(F.peak.n)} in ${F.peak.year}: a small count that swings.`,
      `${100 - F.male21}% of cases are female. Ages 40–64 (${H.fmt(F.age(2021, "40-64"))}) and 75+ (${H.fmt(F.age(2021, "75+"))}) are the largest groups.`,
      `Less than 0.5% of all cases, so read the trend as approximate.`,
    ],
    rec: {
      title: "Protect older passengers and report buses on their own",
      text: "Put seat belts on coaches, train drivers in smooth braking and report buses and coaches separately so the swings are visible.",
      ev: { chart: "age", year: 2021, age: "75+" },
      why: (F, H) => `Ages 75+ (${H.fmt(F.age(2021, "75+"))} cases in 2021) are one of the two largest groups, and the count peaked at ${H.fmt(F.peak.n)} in ${F.peak.year}: older passengers carry much of a small, swinging total.`,
      refs: ["who2023", "bitre2023a"],
    },
    solution: [
      { tag: "practice", text: "Seat belts on coaches, and driver training in smooth braking.", ev: { chart: "trend", year: 2021 }, refs: ["who2023"],
        why: (F, H) => `Counts went from ${H.fmt(F.n11)} to ${H.fmt(F.n21)} with a peak of ${H.fmt(F.peak.n)} in ${F.peak.year}. The data does not separate city buses from coaches, so belts are practice, not a tested finding.` },
      { tag: "data", text: "Protect older passengers: ages 75+ are the second-largest group.", ev: { chart: "age", year: 2021, age: "75+" }, refs: ["bitre2023b"],
        why: (F, H) => `Ages 75+ had ${H.fmt(F.age(2021, "75+"))} cases in 2021 against ${H.fmt(F.age(2021, "40-64"))} for ages 40–64.` },
      { tag: "data", text: "Report buses and coaches separately to see which one drives the count.", ev: { chart: "trend", year: 2021 }, refs: ["bitre2023a"],
        why: (F, H) => `${H.fmt(F.n21)} cases in 2021 is under ${underPct(F.s21)}% of all cases, so one extra crash moves the line; separate bus and coach counts would show what drives it.` },
    ],
    gap: "Passenger-kilometres, and city bus versus coach.",
  },
];

// Shown under every chapter's Action Plan
export const COMMON_NOTE =
  "Counts are hospital cases, not people or risk. Victoria (2012) and NSW (2017) changed counting rules, so 2011–2021 changes are approximate. DATA = follows from these charts; PRACTICE = widely used advice this dataset does not test.";

// Cross-cutting recommendation for the overview page (figures filled in by js/home.js from data/national_year_summary.csv and data/road_deaths_year.csv)
export const ALL_USERS = {
  gap: "A population base for First Nations people, and travel data by mode (walking, cycling, riding).",
};

// Layout / UI constants (kept here so CSS and JS agree)
export const UI = { introMs: 2600, roadSpeed: 70, mobileMax: 700, tabletMin: 760, minMapH: 540 };

/* ===================================================================================================================================================
   v20 STORY ARC: the ONE place that defines the chapter order. js/main.js (top nav), js/footer.js, js/home.js (overview selector), js/chapter.js and
   js/context.js (badge, previous / next), js/arc.js (progress trail, bridges) and js/router.js all read CHAPTERS; nothing else lists the chapters.
   Arc: Hook (overview) -> Act 1 WHEN -> Act 2 WHERE -> Act 3 WHO -> Act 4 ACTION (the finale, at the end of the overview page).
   =================================================================================================================================================== */

// The three road users that share the merged page #/c/small (their charts, texts and Action Plans stay in ROADUSERS; only the nav entries were merged).
export const SMALL = ["vans", "heavy", "buses"];

// ACT NUMBERING, defined ONCE (v20): the chip on every page ("ACT 3 · WHO · Cyclists"), the numbers in the progress trail, the act groups of the overview selector,
// the bridge tags and the heading of the overview all read ACTS / HOOK_ACT / actChip(); nothing types an act number. The Hook is the prologue (no number).
export const HOOK_ACT = { id: "hook", n: 0, label: "HOOK", phrase: "the hook", chip: "THE HOOK" };
export const ACTS = [
  { id: "when", n: 1, label: "WHEN", phrase: "when" },
  { id: "where", n: 2, label: "WHERE", phrase: "where" },
  { id: "who", n: 3, label: "WHO", phrase: "who" },
  { id: "action", n: 4, label: "ACTION", phrase: "what to do" },
];
export const ARC = [HOOK_ACT, ...ACTS]; // the five steps of the story, in order (the progress trail)
export const actChip = (a) => a.chip || `ACT ${a.n} · ${a.label}`;
export const NUMBER_WORD = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"]; // for headings such as "Four acts"

// In-page route of the finale (the end of the overview). js/main.js scrolls to it; the trail and the last bridge link to it.
export const FINALE_HREF = "#/?at=finale";

const RU = (slug) => ROADUSERS.find((r) => r.slug === slug);

/* CHAPTERS, in reading order. type: "context" (page shell + one chart, no linked-view bar) or "roaduser" (story map + linked-view bar + Action Plan).
   bridgeText(D, K) returns { finding, question } for the bridge at the END of the chapter (finding + question + Next button).
   D = loaded data; K = helpers from js/arc.js { fmt, pct, facts, remotenessChange, casesIn, deathsIn, monthVal }. Every number is computed from the CSVs here
   (nothing typed by hand) and the causal wording stays careful ("coincides with", "suggests", "the data cannot say why"). */
export const CHAPTERS = [
  {
    slug: "when", type: "context", act: "when", short: "When", icon: "traffic_light", title: "When: the 2020 dip in hospital cases",
    lead: "National hospital cases by month, 2011 to 2021, and how 2020 and 2021 compare with the same months of 2019. Counts of hospital cases, not people and not rates.",
    bridgeText: (D, K) => {
      const a19 = K.monthVal(D, 2019, 4), a20 = K.monthVal(D, 2020, 4);
      return {
        finding: `April 2020 had ${K.fmt(a20)} hospital cases, ${K.pct((a20 / a19 - 1) * 100)} on April 2019. The data cannot say why: it has no travel data.`,
        question: "A dip in time is one story. What about place: where do the cases come from?",
      };
    },
  },
  {
    slug: "where", type: "context", act: "where", short: "Where", icon: "roadwork_barrier", title: "Where: states and remoteness",
    lead: "Two views of place: crude rates by state in 2021 (Victoria and NSW carry series-break warnings) and national counts by the remoteness of the patient's home. Neither shows risk by remoteness.",
    bridgeText: (D, K) => ({
      finding: `By home area, 2011 to 2021: ${K.remotenessChange(D).map((r) => `${r.cls} ${K.pct(r.chg)}`).join(", ")}. These are counts, not risk.`,
      question: "Counts do not say who is hurt. Which road users are in those hospital beds?",
    }),
  },
  {
    slug: "cyclists", type: "roaduser", act: "who", short: "Cyclists", icon: "bicycle", title: RU("cyclists").q,
    bridgeText: (D, K) => { const F = K.facts(D, RU("cyclists").key); return {
      finding: `Cyclist cases ${K.pct(F.chg)} since 2011 (${K.fmt(F.n11)} to ${K.fmt(F.n21)}), and their share of all cases went from ${F.s11.toFixed(1)}% to ${F.s21.toFixed(1)}%.`,
      question: "Did people on foot follow the same path?" }; },
  },
  {
    slug: "pedestrians", type: "roaduser", act: "who", short: "Pedestrians", icon: "pedestrian", title: RU("pedestrians").q,
    bridgeText: (D, K) => { const F = K.facts(D, RU("pedestrians").key); return {
      finding: `Pedestrian cases ${K.pct(F.chg)} since 2011 (${K.fmt(F.n11)} to ${K.fmt(F.n21)}); their share went from ${F.s11.toFixed(1)}% to ${F.s21.toFixed(1)}%.`,
      question: "Which way did riders of motorcycles go?" }; },
  },
  {
    slug: "motorcyclists", type: "roaduser", act: "who", short: "Motorcyclists", icon: "scooter", title: RU("motorcyclists").q,
    bridgeText: (D, K) => { const F = K.facts(D, RU("motorcyclists").key); return {
      finding: `Motorcyclist cases ${K.pct(F.chg)} since 2011 (${K.fmt(F.n11)} to ${K.fmt(F.n21)}) while their share stayed near ${Math.round(F.s21)}%.`,
      question: "Cars are the biggest group by count. Did they follow the riders?" }; },
  },
  {
    slug: "cars", type: "roaduser", act: "who", short: "Cars", icon: "car", title: RU("cars").q,
    bridgeText: (D, K) => { const F = K.facts(D, RU("cars").key); return {
      finding: `Car-occupant cases ${K.pct(F.chg)} since 2011 (${K.fmt(F.n11)} to ${K.fmt(F.n21)}), but their share fell from ${F.s11.toFixed(1)}% to ${F.s21.toFixed(1)}%.`,
      question: "Vans, trucks and buses are small groups. Do they hide a different story?" }; },
  },
  {
    slug: "small", type: "roaduser", act: "who", short: "Smaller groups", icon: "truck", title: "Smaller groups: vans, trucks and buses", members: SMALL,
    bridgeText: (D, K) => {
      const F = SMALL.map((s) => K.facts(D, RU(s).key));
      return {
        finding: `Since 2011, vans and utes ${K.pct(F[0].chg)}, heavy transport ${K.pct(F[1].chg)} and buses ${K.pct(F[2].chg)}. Together they were ${F.reduce((a, f) => a + f.s21, 0).toFixed(1)}% of all cases in 2021.`,
        question: "Put the pieces together: what should we do, and who should do it?",
      };
    },
  },
];

// The bridge at the end of the Hook (the top of the overview): deaths against hospital cases -> Act 1.
export const HOOK_BRIDGE = {
  bridgeText: (D, K) => {
    const d11 = K.deathsIn(D, 2011), d21 = K.deathsIn(D, 2021), c11 = K.casesIn(D, 2011), c21 = K.casesIn(D, 2021);
    return {
      finding: `Road deaths ${K.pct((d21 / d11 - 1) * 100)} (${K.fmt(d11)} to ${K.fmt(d21)}) while hospital cases ${K.pct((c21 / c11 - 1) * 100)} (${K.fmt(c11)} to ${K.fmt(c21)}), 2011 to 2021.`,
      question: "So when do these cases happen, and did anything interrupt them?",
    };
  },
};
