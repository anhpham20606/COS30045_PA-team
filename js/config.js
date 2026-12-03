/* config.js | Constants, colour palette, chapter text and transition settings (single source of truth).

   =====================================================================
   GENAI DECLARATION (COS30045 requirement), written in plain language
   =====================================================================
   AI tool used      : Claude (Anthropic), in the claude.ai chat.
   What Claude helped with:
     1. JAVASCRIPT : Claude wrote and revised the JavaScript of this site (data loading, state handling, tooltips,
                     keyboard support, sliders, resize handling, error handling, tests) from the team's prompts.
     2. D3         : Claude wrote and revised the D3 v7 chart code (scales, axes, line, area, bar, dumbbell, lollipop,
                     heatmap, pyramid, a custom Sankey, tile map, small multiples, linked highlighting, transitions).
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
         -> Claude fixed the Chapter 3 share claim and the Chapter 6 label, moved the AIHW rates into data/road_trauma_rates.csv,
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

   COLOUR RULES (one meaning per colour inside a chapter)
     - Road-user colours (colour-blind safe Okabe-Ito set) are used only for road users (Chapters 3, 4 Sankey, 5 drill-down).
     - Sex uses dark and light greys; First Nations vs non-Indigenous use dark ink vs slate (never road-user colours). Slate means
       "non-Indigenous" only: road deaths (Chapter 1) are drawn in dark ink with a dashed line and a direct label.
     - Counts shown as intensity (Chapter 2 heatmap) and rates (Chapter 5 map) use greys, never a road-user hue.
     - Totals (Chapters 1, 2, 5, 7) use dark ink. Violet (C.acc) is the one "look here" accent; orange-red (C.hi) belongs to Pedal cyclist only.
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
export const FACING = { car: "r", suv: "l", bus: "r", scooter: "l", bicycle: "r" }; // direction each sprite faces

// One transition strip before each chapter: vehicle, direction (r/l), height, caption
export const TRANS = [
  { v: "car", d: "r", h: 230, cap: "Chapter 1: Is it getting worse?" },
  { v: "bus", d: "r", h: 250, cap: "Chapter 2: What happened in 2020 and 2021?" },
  { v: "scooter", d: "l", h: 220, cap: "Chapter 3: Who gets hurt?" },
  { v: "bicycle", d: "r", h: 220, cap: "Chapter 4: Which ages and sex?" },
  { v: "suv", d: "r", h: 240, cap: "Chapter 5: Where?" },
  { v: "car", d: "l", h: 230, cap: "Chapter 6: First Nations people" },
  { v: "bus", d: "r", h: 250, cap: "Chapter 7: How far can we trust this?", barrier: true },
  { v: "suv", d: "l", h: 240, cap: "Chapter 8: What can we do?" },
];

// Short chapter names for the Government view's text navigation (the public view shows cone icons only)
export const SHORT = ["Trend", "COVID-19", "Road users", "Age and sex", "Regions", "First Nations", "Limits", "Actions"];

// Government view: one "policy relevance" note per chapter. It only says what the data support and what they cannot show
// (no causal claims, no prescriptions). {{tokens}} are filled from data/road_trauma_rates.csv by utils.js fillTokens.
export const POLICY = [
  "Deaths understate the road-trauma burden: about 39,000 hospital cases a year sit behind 1,100 to 1,300 deaths (2011: 27 cases per death, 2021: 35). NSW changed its counting rules in 2017, so treat the plateau after 2017 as provisional until the series are aligned.",
  "Monthly counts can move sharply with outside conditions (April 2020 was 32% below April 2019). The data hold no travel measure, so they cannot show how much of the dip reflects less exposure. Use 2020 and 2021 with care as a baseline when judging programmes.",
  "Cyclist cases rose 51% and their share by about 5 points, while pedestrian cases fell 15%. Without distance or trip data by mode, the data cannot say whether cycling became riskier or simply more common: that is the key information gap for vulnerable road user decisions.",
  "Counts for ages 65+ rose while their rates fell from 2017 to 2021, which fits an ageing population rather than higher individual risk. Ages 17 to 25 have the highest rate in 2021 ({{age1725_2021}} per 100,000). Targets set on counts and on rates can point to different groups.",
  "Remote areas had {{remote_2021}} cases per 100,000 in 2021 against {{major_2021}} in Major Cities, yet remote counts fell while Major Cities rose 21%. Allocating by counts and by rates favours different places. Victoria and NSW levels are understated by counting changes, so do not rank them.",
  "Counts rose faster for First Nations people (+90% against +15%), but this dataset has no First Nations population base, so risk cannot be assessed. Closing that gap needs population denominators and consistent recording of Indigenous status. 2014 counts are understated.",
  "The data describe what happened. They do not prove why, and they do not recommend actions. Use them to frame questions and to decide which extra data to commission.",
  "", // Chapter 8 is itself the policy chapter, so the Government view adds no extra note box
];

// Story text. q = question, lead = headline fact, so = "so what", bridge = curiosity hook to next chapter.
// Every number below is checked against the CSV files (see README "Fact check").
export const CHAPTERS = [
  {
    q: "Is it getting worse?",
    lead: "Hospitalisations rose from 34,033 in 2011 to 39,505 in 2021 (+16%). Almost all of that rise came by 2017 (39,339). Since then the yearly count has levelled off. Over the same years road deaths fell about 12% (1,277 to 1,130).",
    so: "Road crashes put about 39,000 hospital cases on the books every year, while deaths fall. The rise slowed after 2017, but NSW changed its counting rules in 2017, so the plateau may partly be a counting effect, not safer roads. Victoria's 2012 change also means the rise since 2011 may be slightly understated.",
    bridge: "But 2020 looks odd. What happened that year?",
    note: "Counts of hospital cases, not people. Victoria (2012) and NSW (2017) changed counting rules, so later counts are not strictly comparable. Hospital cases exclude patients who died in hospital within 30 days; deaths are counted by year of crash and cases by year of discharge, so the two lines in the deaths comparison are aligned approximately, not exactly.",
  },
  {
    q: "What happened in 2020 and 2021?",
    lead: "April 2020 had 2,357 cases, 32% fewer than April 2019 (3,488). From June to October 2020 monthly cases stayed within about 3% of the same month in 2019; November and December 2020 were 5% and 8% above 2019. Cases then dipped again from July to October 2021 (6% to 11% below 2019).",
    so: "Cases fell by about a third in April 2020 and dipped again, by 6% to 11%, from July to October 2021. These months coincide with COVID-19 restrictions, but this dataset holds no travel data, so it cannot show that less travel caused the dips. Both are one-off shocks to the totals: the next chapters ask who is hurt and where.",
    bridge: "Whatever the cause, a total hides who is hurt. So who gets hurt?",
    note: "National monthly counts of hospital cases by month of discharge. The line chart shows the percentage change against the same month of 2019 on an axis centred on zero, so the size of each dip is not exaggerated. COVID-19 restriction dates come from outside this dataset, so the story shows when cases fell, not why.",
  },
  {
    q: "Who gets hurt?",
    lead: "Cyclist hospitalisations rose 51% (5,391 to 8,163) while pedestrians fell 15% (2,754 to 2,334).",
    so: "Cyclists gained almost 5 points of share (15.8% to 20.7%); no other group gained more than 0.3 points. Motorcyclist counts rose 17% but their share stayed near 22%, pedestrians fell from 8.1% to 5.9%, and car occupants remain the largest group (about 47%). We cannot tell whether cycling became more dangerous or simply more popular.",
    bridge: "Cycling grew fastest. Is it the same for all ages, for men and for women?",
    note: "Counts only. There is no distance-travelled data by mode, so these are not risk rates. The 2011 to 2021 changes cross two counting-rule changes (Victoria 2012, NSW 2017) whose effect differs by road user group (BITRE data dictionary), so read each percentage as approximate. Small groups swing a lot: bus occupants fell 21% (214 to 169), the largest fall in percent but a small count, so the headline names the pedestrian fall (2,754 to 2,334) instead.",
  },
  {
    q: "Which ages and which sex?",
    lead: "Men are about 65% of cases every year. From 2011 to 2021, case counts rose 53% for ages 65–74 (1,968 to 3,018), 29% for ages 75+, 22% for ages 40–64 and 15% for ages 26–39, while ages 17–25 stayed flat (8,094 to 8,010). But counts are not risk: from 2017 to 2021 the rate for ages 65–74 fell from {{age65_2017}} to {{age65_2021}} per 100,000, and for ages 75+ from {{age75_2017}} to {{age75_2021}}.",
    so: "Counts for ages 65+ rose while their rates fell, which fits a growing older population rather than a higher risk for each person. Ages 17–25 have the highest rate of any group in 2021 ({{age1725_2021}} per 100,000) even though their counts are flat. Middle-aged cyclists stand out in counts (ages 40–64, +68%, 2,017 to 3,393), but we have no cycling-exposure data to say why.",
    bridge: "That is the national picture. Does it look the same in every state?",
    note: "The pyramid and Sankey show counts. Age groups have unequal widths (40–64 spans 25 years, 0–7 spans 8), so bars are not comparable across age groups. The 2011 to 2021 changes cross two counting-rule changes (Victoria 2012, NSW 2017), so read them as approximate. The rates in the second chart (Road Trauma Australia 2024, Table 9, AIHW injury data and ABS population, 2017–2021 only) come from a different release and are never mixed with the BITRE counts. Unknown age and sex are left out of the charts but kept in totals.",
  },
  {
    q: "Where?",
    lead: "In 2021 the Northern Territory had 286 cases per 100,000 people and Queensland 200. By home area, the 2021 rate was {{remote_2021}} per 100,000 in Remote areas against {{major_2021}} in Major Cities, while counts grew 21% in Major Cities and fell 4% in Remote areas.",
    so: "Rates let us compare states of different sizes. Victoria and NSW (hatched) changed counting rules, so their levels are understated: do not rank them against other states or read their trends. The small multiples use one scale for every state, so a flat line means a stable rate, not missing data. Remote areas have had the highest rate every year since 2017 (a different national release, Table 20), while their counts fell: counts alone would hide this. Click a state to see who is hurt there.",
    bridge: "State averages hide communities with their own story. What do the counts show for First Nations people?",
    note: "Crude rates per 100,000 people, not age-standardised. The remoteness rate chart (2017–2021: Remote {{remote_2021}}, Regional {{regional_2021}}, Major Cities {{major_2021}} in 2021) comes from Road Trauma Australia 2024, Table 20 (AIHW), a different release from the BITRE data; the remoteness count chart below it uses BITRE counts. The two are never combined in one chart.",
  },
  {
    q: "What about First Nations people?",
    lead: "First Nations hospitalisations rose 90% from 2011 (1,167 to 2,220) and 58% from 2012, compared with 15% and 16% for non-Indigenous people. This compares counts only.",
    so: "Counts are growing faster, but our files have no First Nations population data, so we cannot say whether risk changed, and we cannot tell how much of the rise comes from population growth or from changes in how Indigenous status is recorded. This is a gap in the data, not a conclusion about people.",
    bridge: "We found a lot of change. How far can we trust these numbers?",
    note: "Counts only, not a measure of risk. The 2011 to 2021 changes cross two counting-rule changes (Victoria 2012, NSW 2017). Bars marked * start from fewer than 50 cases in 2011 (First Nations ages 65+: 24 cases), so the percentage is very uncertain. The by-road-user bars come from a separate source table whose totals differ slightly from the age and year totals, and small withheld counts appear as a dash (not zero). 2014 is understated because some small counts were withheld, so the 2014 dip is not a real fall; it is marked on the chart. A withheld count is not zero, and no percentage is shown for road users with a withheld count in 2011 or 2021 (Bus, Heavy transport, Pick-up / van). About 1–3% of national cases are in neither line (cause not confirmed).",
  },
  {
    q: "How far can we trust this?",
    lead: "Here is what the story found, and five limits that matter. Open each card.",
    so: "The data describe what happened. They do not prove why, and they do not say what government should do.",
    bridge: "Knowing these limits, what can the data point to?",
    note: "Data are subject to revision by BITRE/AIHW.",
  },
  {
    q: "What can we do?",
    lead: "The data describe the problem; they do not prescribe the fix. Here is what they point to, and what established road-safety practice adds. Australia’s National Road Safety Strategy 2021–30 aims to cut serious injuries by at least 30% by 2030.",
    so: "Start with better numbers: count injuries as well as deaths, compare places by rate, and fill the data gaps. Whatever else changes, the Safe System asks for roads, vehicles and speeds that forgive mistakes.",
    bridge:
      "Hospitalised injuries are high and shifting toward cyclists. This story helps decision-makers see who and where, while being honest about data limits.",
    note: "Cards marked FROM OUR DATA follow from the charts and say what to measure or ask. Cards marked ESTABLISHED PRACTICE are widely used road-safety advice that this dataset does not test. Figures on the cards are computed from the CSV files.",
  },
];
