# GenAI Declaration (copy into the Design Book appendix)

**Tool:** Claude (Anthropic), used in the claude.ai chat.

## What Claude helped with
- **JavaScript:** Claude wrote and revised the JavaScript of the website from our prompts: ES-module structure (`config.js`, `data.js`, `utils.js`, `main.js`, `transitions.js`, `endscene.js`, `trail.js`, `js/charts/ch1` to `ch7`), CSV loading with error fallbacks, state handling, tooltips, keyboard support (roving tabindex), sliders and Play buttons, resize handling, and the automated checks in `tests/`.
- **D3:** Claude wrote and revised the D3 v7 chart code: scales and axes, line, area and 100% stacked area, bar, dumbbell, lollipop, heatmap, population pyramid with year animation, a custom Sankey (plain D3, no d3-sankey), tile map with hatching, small multiples, linked highlighting, and transitions.
- **Design:** Claude suggested the story structure (question, headline fact, "so what", bridge to the next chapter), the chart type for each question, the colour system (colour-blind safe Okabe-Ito road-user colours, neutral greys for rates and sex, one violet accent), the pixel-art layout (vehicle strips, pixel road, END scene), the accessibility design (data tables, direct labels, dashed or open shapes for withheld data and counting-rule changes) and the wording of captions, notes and limitations. Claude also drafted Design Book text and the wireframe image (prompt P12) for the team to revise.

## What our team did
- Chose the topic and the BITRE, ABS and Road Trauma Australia data; cleaned, joined and exported all CSV files in KNIME.
- Wrote the prompts below, ran the site and gave Claude the corrections to make.
- Compared the numbers on the site with the KNIME outputs and takes responsibility for the final website and Design Book.

## What Claude did NOT do
Claude did not build the KNIME workflow and did not run the usability or accessibility tests with participants. Claude only provided the automated checks listed below, which are not a substitute for those tests.

## Summary of prompts
| # | What we asked (simple words) | What Claude produced |
|---|---|---|
| P1 | Check my KNIME CSV files and suggest a data story about hospitalised road-crash injuries. | Claude checked the files and proposed 7 chapters. |
| P2 | Build a 7-chapter scroll story website with D3 v7, one JavaScript file per chart, reading the CSV files. | Claude wrote index.html, css/style.css, js/main.js, js/data.js, js/utils.js and js/charts/ch1..ch7. |
| P3 | Make people want to keep scrolling: a question for each chapter, a 'so what' box, a hook to the next chapter. | Claude wrote the chapter text in this file (CHAPTERS). |
| P4 | Use a fun pixel-art style with my 8 pixel images and a vehicle that drives past between chapters. | Claude wrote css/style.css, js/transitions.js and js/endscene.js. |
| P5 | Check the site against the marking rubric and fix everything. | Claude fixed bugs, made colours consistent, improved keyboard access, corrected claims and added comments. |
| P6 | Add road deaths as a second dataset, and check my cleaned CSV files. | Claude added the deaths chart in Chapter 1 and made data.js accept the cleaned files. |
| P7 | Review the whole site for story consistency and wording that goes beyond the data, then fix it. | Claude reworded claims (Chapters 1-7), added the indexed deaths-vs-hospitalised chart, a 2014 annotation, series-break warnings and direct labels on the stacked area. |
| P8 | Update the data sources after adding the Road Trauma Australia 2024 tables. | Claude updated the source lines and added the Table 9 and Table 20 rates. |
| P9 | Draw a pixel road from a START point that runs through every chart to the end. | Claude wrote js/trail.js (SVG road, numbered gates, scroll-driven car) and the trail styles in css/style.css. |
| P10 | Fix every inconsistency found in the review and show no n.p. label in charts. | Claude edited ch1-ch7, utils.js, config.js, data.js and wrote ACCESSIBILITY_AUDIT.md. |
| P11 | Review against the rubric, fix every error, and split the commits between the two team members by chart. | Claude fixed the Chapter 3 share claim and the Chapter 6 label, moved the AIHW rates into data/road_trauma_rates.csv, served D3 locally and prepared the commits. |
| P12 | Review the website against the rubric, fix the errors you find, write the Design Book and draw the wireframe. | Claude fixed clipped labels (Ch 1.2, 6.1), the axis-title overlap (Ch 2.2), the empty drill-down default (Ch 5.2), mobile labels (Ch 5.5) and the Ch 4 lead, and drafted Design Book text and the wireframe image for the team to revise. |
| P13 | Fix every rubric and consistency issue found in the review (wording, colours, remoteness chart, First Nations bars, tests). | Claude corrected the wording in Chapters 2-6 against the CSVs, switched the Chapter 2 heatmap to greys, plotted the Table 20 remoteness rates as their own chart, removed percentages that rested on withheld counts, added automatic label contrast, tooltips on the small multiples, per-file loading fallback and the checks in tests/. |
| P14 | Review the site as a data-visualisation expert, then fix everything for the highest rubric score, and describe in the declaration that Claude helped with JavaScript, D3 and design. | Claude redrew Chapter 2's second chart as % change vs 2019 on a zero-based axis (the old axis started at 2,000), added the Table 9 rate chart to Chapter 4 (counts vs rates by age), added series-break warnings to Chapters 3, 4 and 6, fixed the Chapter 6 age order and small-base flag, the Chapter 5 end labels, wording and colours, removed the duplicate state ranking, and rewrote this declaration. |

## How the output was checked
- Claude compared every number quoted on the site with the CSV files and with Road Trauma Australia Tables 6, 9 and 20 (`tests/check_numbers.py`, computed with Python).
- Claude ran a smoke test that renders all seven chapters in a simulated browser (jsdom) and a real headless Chrome run at desktop and phone width, with no console errors and no horizontal overflow.
- Claude computed colour contrast ratios for the palette (`ACCESSIBILITY_AUDIT.md`, `tests/contrast.mjs`).
- Browser accessibility tests (Lighthouse, axe, colour-blind simulation, keyboard and screen-reader walk-through) and the usability test are run and recorded by the team in Design Book sections 4.1 and 4.2.

*Keep this file identical to the prompt summary at the top of `js/config.js`.*
