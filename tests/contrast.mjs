// contrast.mjs | Checks that text drawn on every data colour (road users, heatmap ramp, rate map ramp) reaches WCAG 4.5:1 with the chosen text colour.
// v20: the heatmap ramp is the one of js/when.js (0.06 + 0.86 t, text pure black or white, NO halo, so it is tested strictly), plus the non-text contrast (3:1, WCAG 1.4.11) of the v20 marks.
// GenAI: written by Claude (Anthropic) from the team's prompts P13 and P26.
import path from "path"; import { createRequire } from "module";
const root = path.resolve(import.meta.dirname, "..");
const d3 = createRequire(import.meta.url)(path.join(root, "js/vendor/d3.min.js"));
const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const L = (c) => { const { r, g, b } = d3.rgb(c); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const ratio = (a, b) => { const [h, l] = [L(a), L(b)].sort((x, y) => y - x); return (h + 0.05) / (l + 0.05); };
const best = (f) => (ratio(f, "#ffffff") >= ratio(f, "#1B1B3A") ? "#ffffff" : "#1B1B3A");
import fs from "fs";
const usesHalo = /paint-order/.test(fs.readFileSync(path.join(root, "js/utils.js"), "utf8")); // labels get a halo, so mid-tone fills are accepted
let bad = 0;
const test = (name, fill) => { const t = best(fill), r = ratio(fill, t); if (r < 4.5 && !usesHalo) { bad++; console.log(`LOW  ${name} ${fill} text ${t}: ${r.toFixed(2)}`); } };
for (const [n, c] of Object.entries({ blue: "#0072B2", orange: "#E69F00", hi: "#D55E00", green: "#009E73", sky: "#56B4E9", purple: "#CC79A7", yellow: "#F0E442", grey: "#999999" })) test("road user " + n, c);
for (let i = 0; i <= 20; i++) { const t = i / 20; test("rate map ramp " + t, d3.color(d3.interpolateGreys(0.1 + 0.8 * t)).formatHex()); }
// the data colours pass above only because labels get a halo (usesHalo): list what they would score WITHOUT it, so the exemption is visible
if (usesHalo) console.log("INFO halo exemption on road-user colours (best of white / ink, without halo): " + Object.entries({ blue: "#0072B2", orange: "#E69F00", hi: "#D55E00", green: "#009E73", sky: "#56B4E9", purple: "#CC79A7", yellow: "#F0E442", grey: "#999999" }).map(([n, c]) => `${n} ${ratio(c, best(c)).toFixed(1)}`).join(", "));
// v20 chapter When heatmap (js/when.js): 132 cells on d3.interpolateBlues(0.08 + 0.82 t), value text = pure black or white (whichever is better), no halo: STRICT 4.5:1 on 101 steps of the ramp
const bestBW = (f) => (ratio(f, "#ffffff") >= ratio(f, "#000000") ? "#ffffff" : "#000000");
let worstHeat = 99;
for (let i = 0; i <= 100; i++) { const bg = d3.color(d3.interpolateBlues(0.08 + 0.82 * (i / 100))).formatHex(), r = ratio(bg, bestBW(bg)); worstHeat = Math.min(worstHeat, r); if (r < 4.5) { bad++; console.log(`LOW  heatmap cell ${bg} text ${bestBW(bg)}: ${r.toFixed(2)}`); } }
console.log(`INFO heatmap value text, worst of 101 ramp steps: ${worstHeat.toFixed(2)}:1`);
// v19 UI pairs (css/chapter.css): text colour on background, WCAG AA 4.5:1 for normal text. Only solid colours; each pair is a real rule in the CSS.
const ui = [
  ["linked bar title (white on violet)", "#ffffff", "#5e35b1"], ["violet selected button (white on violet)", "#ffffff", "#5e35b1"],
  ["highlight banner text (ink on lilac)", "#1B1B3A", "#ede7f6"], ["highlight tag (white on violet)", "#ffffff", "#5e35b1"],
  ["recommendation card (ink on yellow)", "#1B1B3A", "#F0E442"], ["START / ACTION PLAN signs (ink on yellow)", "#1B1B3A", "#F0E442"],
  ["ACTION PLAN sign hover (yellow on ink)", "#F0E442", "#1B1B3A"], ["step number (white on ink)", "#ffffff", "#1B1B3A"],
  ["muted citation text (grey on white)", "#555555", "#ffffff"], ["gate number (ink on yellow)", "#1B1B3A", "#F0E442"],
  ["footer text (white on ink)", "#ffffff", "#1B1B3A"], ["footer heading (yellow on ink)", "#F0E442", "#1B1B3A"], ["footer links (light blue on ink)", "#a9d8ff", "#1B1B3A"],
  ["footer table header (ink on yellow)", "#1B1B3A", "#F0E442"], ["chapter tag in level cards (white on ink)", "#ffffff", "#1B1B3A"],
  ["faded chart under highlight (ink on 72% white over white)", "#1B1B3A", "#ffffff"],
  ["road deaths accent C.death on white (Hook chart labels)", "#A8003F", "#ffffff"],
  // v20 story arc (css/chapter.css): trail, act badge, act label, bridge, merged-page tab
  ["trail step (ink on white)", "#1B1B3A", "#ffffff"], ["trail current step (ink on yellow)", "#1B1B3A", "#F0E442"], ["trail number (white on ink)", "#ffffff", "#1B1B3A"], ["trail number, done (white on --mute)", "#ffffff", "#4a4a68"],
  ["act badge (ink on yellow)", "#1B1B3A", "#F0E442"], ["act label and bridge tag (white on ink)", "#ffffff", "#1B1B3A"], ["merged-page tab, open (white on ink)", "#ffffff", "#1B1B3A"],
];
// the muted colour actually used by the CSS variable
  // v20 text colours on white added in parts 2B, 2C, 3 (css/chapter.css and the SVG text in js/when.js, js/where.js, js/small.js)
ui.push(["violet annotation / readout / note text (C.acc on white)", "#5E35B1", "#ffffff"], ["grey strip label and Missing end label (#5f5f5f on white)", "#5f5f5f", "#ffffff"], ["small grey note text (#4a4a68 on white)", "#4a4a68", "#ffffff"],
  ["Missing line colour as text-weight label (#767676 on white)", "#767676", "#ffffff"], ["death-count label (C.death on white)", "#A8003F", "#ffffff"]);
// NON-TEXT contrast (WCAG 1.4.11, 3:1 against the white card) for marks the reader needs and that have no outline of their own. Only colours new in v20 are required to pass.
const nonText = [["death squares and death label C.death", "#A8003F"], ["violet outlines / month cursor (C.acc)", "#5E35B1"], ["Missing line and markers (#767676)", "#767676"], ["2021 dashed slate line (when.js)", "#6B7A8F"], ["Regional line (#5b5b78)", "#5b5b78"], ["ink lines, stems and dots", "#1B1B3A"]];
for (const [name, c] of nonText) { const r = ratio(c, "#ffffff"); if (r < 3) { bad++; console.log(`LOW  non-text ${name} ${c} on white: ${r.toFixed(2)} (needs 3:1)`); } }
// road-user colours drawn as thin lines on white (small chart, trend charts): known to be below 3:1 for sky and pink; they carry marker SHAPES, direct labels and tooltips too. Reported, not failed.
console.log("INFO road-user colours as lines on white (3:1 wanted): " + Object.entries({ blue: "#0072B2", orange: "#E69F00", hi: "#D55E00", green: "#009E73", sky: "#56B4E9", purple: "#CC79A7" }).map(([n, c]) => `${n} ${ratio(c, "#ffffff").toFixed(1)}${ratio(c, "#ffffff") < 3 ? " (LOW)" : ""}`).join(", "));
const mute = (fs.readFileSync(path.join(root, "css/style.css"), "utf8").match(/--mute:\s*(#[0-9a-fA-F]{6})/) || [])[1];
if (mute) ui.push([`--mute text (${mute}) on white and on cream`, mute, "#ffffff"], [`--mute text (${mute}) on cream`, mute, "#fff8e7"]);
for (const [name, fg, bg] of ui) { const r = ratio(fg, bg); if (r < 4.5) { bad++; console.log(`LOW  ${name}: ${r.toFixed(2)}`); } }
console.log(bad ? `${bad} colour(s) below 4.5:1` : "OK: best text colour reaches 4.5:1 on every data colour, or a halo is applied (utils.halo)");
process.exit(bad ? 1 : 0);
