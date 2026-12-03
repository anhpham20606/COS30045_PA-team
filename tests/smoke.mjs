// smoke.mjs | Renders all 7 chapters in jsdom at desktop and phone width and fails on any error, "n.p.", NaN, undefined, "{{" or empty chart.
// Usage: cd tests && npm i jsdom && node smoke.mjs   (not a real-browser test; see ACCESSIBILITY_AUDIT.md for what still needs a browser)
// GenAI: written by Claude (Anthropic) from the team's prompt P13; run and checked by the team.
import { JSDOM } from "jsdom";
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { pathToFileURL } from "url";
const root = path.resolve(import.meta.dirname, "..");
const width = Number(process.argv[2] || 1200);
const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
const dom = new JSDOM(html, { pretendToBeVisual: true });
const w = dom.window;
Object.defineProperty(w.HTMLElement.prototype, "clientWidth", { get: () => width - 80 });
Object.defineProperty(w.HTMLElement.prototype, "offsetWidth", { get: () => 120 });
Object.defineProperty(w.HTMLElement.prototype, "offsetHeight", { get: () => 100 });
w.SVGElement.prototype.getTotalLength = () => 1000;
w.innerWidth = width; w.innerHeight = 800;
w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
Object.assign(globalThis, { window: w, document: w.document, innerWidth: width, innerHeight: 800, matchMedia: w.matchMedia,
  scrollY: 0, scrollX: 0, pageYOffset: 0, getComputedStyle: w.getComputedStyle.bind(w), addEventListener: () => {}, requestAnimationFrame: (f) => f(), HTMLElement: w.HTMLElement, SVGElement: w.SVGElement, Node: w.Node });
globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} }; // jsdom has no ResizeObserver (used by trail.js)
globalThis.IntersectionObserver = globalThis.ResizeObserver;
const d3 = createRequire(import.meta.url)(path.join(root, "js/vendor/d3.min.js"));
d3.csv = (p, conv) => Promise.resolve(d3.csvParse(fs.readFileSync(path.join(root, p), "utf8"), conv));
globalThis.d3 = d3;
const errors = [];
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ")); };
await import(pathToFileURL(path.join(root, "js/main.js")).href);
await new Promise((r) => setTimeout(r, 1500));
const doc = w.document, problems = [];
doc.querySelectorAll(".charts").forEach((el, i) => {
  if (!el.querySelector("svg") && i < 6) problems.push(`chapter ${i + 1}: no svg`);
  if (el.textContent.includes("Oops")) problems.push(`chapter ${i + 1}: error card shown`);
});
const text = doc.body.textContent, markup = doc.body.innerHTML;
[[/n\.p\./i, "n.p. text"], [/\{\{/, "unfilled token"], [/NaN/, "NaN text"], [/undefined/, "undefined text"], [/Infinity/, "Infinity text"]].forEach(([re, name]) => {
  if (re.test(text)) problems.push(name + " in page text");
});
if (/="NaN"|="undefined"|="Infinity"|NaN,|,NaN/.test(markup)) problems.push("NaN/undefined in an attribute");
if (!doc.querySelector("#ch5 svg .hit")) problems.push("ch5 small multiples have no hit areas");
if (![...doc.querySelectorAll("#ch5 figure h3")].some((h) => /highest rate/.test(h.textContent))) problems.push("ch5 remoteness rate chart missing");
if (errors.length) problems.push(...errors.map((e) => "console.error: " + e.slice(0, 160)));
origError(`width ${width}: ${doc.querySelectorAll("svg").length} svgs, ${doc.querySelectorAll("[tabindex]").length} tab targets, ${doc.querySelectorAll("details").length} details`);
if (problems.length) { origError("PROBLEMS:\n- " + problems.join("\n- ")); process.exit(1); }
origError("OK: no problems found");
process.exit(0);
