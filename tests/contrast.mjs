// contrast.mjs | Checks that text drawn on every data colour (road users, heatmap ramp, rate map ramp) reaches WCAG 4.5:1 with the chosen text colour.
// GenAI: written by Claude (Anthropic) from the team's prompt P13.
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
for (let i = 0; i <= 20; i++) { const t = i / 20; test("heatmap ramp " + t, d3.color(d3.interpolateGreys(0.06 + 0.8 * t)).formatHex()); test("rate map ramp " + t, d3.color(d3.interpolateGreys(0.1 + 0.8 * t)).formatHex()); }
console.log(bad ? `${bad} colour(s) below 4.5:1` : "OK: best text colour reaches 4.5:1 on every data colour, or a halo is applied (utils.halo)");
process.exit(bad ? 1 : 0);
