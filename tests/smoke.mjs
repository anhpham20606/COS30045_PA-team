// smoke.mjs | v20: opens the overview, each of the 7 chapters in the story arc (2 context pages + 5 road-user pages, hash routes) and Explore in jsdom, at desktop and phone width, and fails on any error,
// "n.p.", NaN, undefined, "{{", a missing chart / Action Plan / reference list / fixed bar, a wrong progress trail / bridge / badge / redirect (v20), a broken "Show on the chart" highlight, or any mention of the removed
// road-trauma file anywhere in the project.
// Usage: cd tests && npm i jsdom && node smoke.mjs [width]   (jsdom has no layout: pixel layout is checked by layout.mjs; real-browser checks are in ACCESSIBILITY_AUDIT.md)
// GenAI: written by Claude (Anthropic) from the team's prompts P13, P19, P20, P21, P22, P23, P24 and P25; run and checked by the team.
import { JSDOM } from "jsdom";
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { pathToFileURL } from "url";
const root = path.resolve(import.meta.dirname, "..");
const width = Number(process.argv[2] || 1200);
const html = fs.readFileSync(path.join(root, "index.html"), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
const dom = new JSDOM(html, { pretendToBeVisual: true, url: "http://localhost/index.html?view=public" });
const w = dom.window;
Object.defineProperty(w.HTMLElement.prototype, "clientWidth", { get: () => width - 80 });
Object.defineProperty(w.HTMLElement.prototype, "offsetWidth", { get: () => 120 });
Object.defineProperty(w.HTMLElement.prototype, "offsetHeight", { get: () => 100 });
w.SVGElement.prototype.getTotalLength = () => 1000;
w.SVGElement.prototype.getPointAtLength = (l) => ({ x: l % 500, y: 10 });
w.Element.prototype.scrollIntoView = () => {};
w.scrollTo = () => {};
w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
Object.assign(globalThis, { window: w, document: w.document, location: w.location, history: w.history, innerWidth: width, innerHeight: 800, matchMedia: w.matchMedia,
  scrollY: 0, scrollX: 0, pageYOffset: 0, getComputedStyle: w.getComputedStyle.bind(w), addEventListener: w.addEventListener.bind(w), removeEventListener: w.removeEventListener.bind(w),
  requestAnimationFrame: () => 0, cancelAnimationFrame: () => {}, HTMLElement: w.HTMLElement, SVGElement: w.SVGElement, Node: w.Node, MutationObserver: w.MutationObserver });
globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
globalThis.IntersectionObserver = globalThis.ResizeObserver;
const d3 = createRequire(import.meta.url)(path.join(root, "js/vendor/d3.min.js"));
d3.csv = (p, conv) => Promise.resolve(d3.csvParse(fs.readFileSync(path.join(root, p), "utf8"), conv));
globalThis.d3 = d3;
const errors = [], origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ")); };
await import(pathToFileURL(path.join(root, "js/main.js")).href);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(800);
const doc = w.document, problems = [];
const go = async (hash) => { w.location.hash = hash; w.dispatchEvent(new w.HashChangeEvent("hashchange")); await sleep(350); };
// v20: the chapter order is read from js/config.js (single source of truth), not typed again here
const { CHAPTERS, ACTS, ARC, actChip } = await import(pathToFileURL(path.join(root, "js/config.js")).href);
const slugs = CHAPTERS.map((c) => c.slug);
if (slugs.join() !== "when,where,cyclists,pedestrians,motorcyclists,cars,small") problems.push("chapter order changed: " + slugs.join());
const d3rgb = (s) => { const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(s || ""); return m && { r: +m[1], g: +m[2], b: +m[3] }; };
const trailOk = (where, step) => { const cur = [...doc.querySelectorAll("#trail a[aria-current=\"step\"]")]; if (cur.length !== 1 || cur[0].dataset.step !== step) problems.push(`${where}: progress trail should mark exactly "${step}" (found ${cur.map((a) => a.dataset.step).join(",") || "none"})`); };
if (doc.querySelectorAll("#trail a[data-step]").length !== 5) problems.push("progress trail should have 5 steps (hook, when, where, who, action)");

// --- overview ---
if (doc.querySelectorAll("#chapterGrid a").length !== CHAPTERS.length + 2) problems.push("overview: chapter selector should have every chapter + the finale + Explore");
if (doc.querySelectorAll("#chapterGrid .act-label").length !== 4) problems.push("overview: chapter selector should be grouped under 4 act labels");
if (doc.getElementById("ctxCharts") || doc.getElementById("context") || /Two quick checks/i.test(doc.getElementById("viewHome").textContent)) problems.push("overview: the \"Two quick checks\" section should be gone");
if (!doc.getElementById("viewHome").querySelector("#hero, .hero") || !doc.getElementById("introChart") || !doc.getElementById("finale")) problems.push("overview: needs hero, hook chart and finale");
if (!doc.querySelector("#act1 .bridge .bridge-next[href=\"#/c/when\"]")) problems.push("overview: hook bridge with Next to When missing");
trailOk("overview", "hook");
if (/lowest[^.]{0,40}\bNSW\b/i.test(doc.getElementById("viewHome").textContent) || !/Lowest with consistent counting: WA, 130\. NSW and Vic have series breaks\./.test(doc.getElementById("viewHome").textContent)) problems.push("overview brief: lowest state must be the lowest CONSISTENT one (WA) with the series-break warning");
// v20: ONE act numbering (ACTS in js/config.js): chips, trail numbers, act groups and home text agree
if ([...doc.querySelectorAll("#trail .tr-n")].map((e) => e.textContent).join() !== ARC.map((a) => a.n || "•").join()) problems.push("trail numbers must equal the ACT numbers (hook = dot, then 1..4)");
if (doc.getElementById("hookBadge").textContent !== actChip(ARC[0]) || doc.getElementById("finBadge").textContent !== actChip(ACTS[ACTS.length - 1])) problems.push("hook / finale chips must come from ACTS");
if ([...doc.querySelectorAll("#chapterGrid .act-label")].map((e) => e.textContent).join("|") !== ACTS.map(actChip).join("|")) problems.push("overview act labels must equal ACTS chips");
if (!/^Four acts: when, where, who, what to do\.$/.test(doc.getElementById("chH").textContent)) problems.push("overview heading must be built from ACTS");
if (doc.querySelector("#trail a[data-step=who]").getAttribute("aria-label") !== "Act 3: Who" || doc.querySelector("#hookBridge .bridge-tag").textContent !== `BRIDGE · HOOK TO ${actChip(ACTS[0])}`) problems.push("trail aria-label / bridge tag must use the ACT numbers");
// v20: finale wording (all numbers computed)
{ const ft = doc.getElementById("finale").textContent;
  if (!/Cyclists account for about half of the net rise in hospital cases\./.test(doc.getElementById("fh").textContent)) problems.push("finale: headline wrong");
  if (!/\+2,772 of \+5,472/.test(ft) || !/small base/.test(ft) || !/97% of the 2011 to 2021 rise had happened by 2017/.test(ft) || !/almost flat \(\+0\.4%\)/.test(ft) || !/NSW counting change/.test(ft)) problems.push("finale: cyclist share of the rise, small base, 97% by 2017 / flat after 2017 sentences missing or wrong");
  if (/Older people and cyclists are pulling/.test(ft) || /\{\{|NaN|undefined/.test(ft)) problems.push("finale: old headline or bad number"); }
// v20 part 2A: the Hook chart (unit chart + ratio line), legend outside the plot, data table, no orange for deaths, numbers in the hook text filled from the CSVs
{
  const hk = doc.getElementById("introChart"), txt = hk.textContent;
  if (hk.querySelectorAll(".hk-legend li").length !== 2 || hk.querySelector("svg .hk-legend")) problems.push("hook: legend must be 2 items outside the svg");
  if (hk.querySelectorAll("rect.hk-c").length < 147 || hk.querySelectorAll("rect.hk-d").length < 6) problems.push("hook: one-scale unit chart needs >=147 case squares (68 + 79) and 6 death squares (2 + part of a 3rd, per year)");
  if (hk.querySelectorAll("rect.hk-d").length > 8 || !/Every square is 500/.test(doc.getElementById("hookNote").textContent) || !/1 square = 500 deaths/.test(hk.querySelector(".hk-legend").textContent) || /small square/.test(hk.textContent + doc.getElementById("hookNote").textContent)) problems.push("hook: cases and deaths must share ONE scale (1 square = 500) in squares, legend and note");
  { const sq = (c) => [...new Set([...hk.querySelectorAll("rect." + c)].map((e) => e.getAttribute("width")).filter((x) => +x > 5))]; if (sq("hk-c").length !== 1 || sq("hk-d")[0] !== sq("hk-c")[0]) problems.push("hook: death squares must be the same size as case squares"); }
  if (!/2011: 34,033 cases, 1,277 deaths/.test(txt) || !/2021: 39,505 cases, 1,130 deaths/.test(txt)) problems.push("hook: direct labels above the blocks missing or wrong");
  if (!hk.querySelector(".hk-ratio svg path") || !/2011: 26\.7/.test(txt) || !/2021: 35\.0/.test(txt)) problems.push("hook: ratio line (2011 = 26.7, 2021 = 35.0) missing");
  if (hk.querySelectorAll(".hk-hit[tabindex=\"0\"]").length !== 1 || hk.querySelectorAll(".hk-pt[tabindex=\"0\"]").length !== 1) problems.push("hook: each chart needs exactly one Tab stop");
  if (hk.closest(".card").querySelectorAll("details table tr.r").length !== 11) problems.push("hook: data table should have 11 year rows");
  if ([...hk.querySelectorAll("[fill]")].some((e) => /#D55E00/i.test(e.getAttribute("fill")))) problems.push("hook: reserved orange (#D55E00) used in the hook chart");
  if (!/Counts, not rates/.test(doc.getElementById("hookNote").textContent) || !/crash year/.test(doc.getElementById("hookNote").textContent) || !/separation/.test(doc.getElementById("hookNote").textContent)) problems.push("hook: note about counts / timing missing");
  if (doc.querySelectorAll("#act1 [data-fill]").length < 8 || /n\/a/.test(doc.getElementById("act1").textContent)) problems.push("hook: numbers in the dialogue and lead must be data-fill and filled");
}
if (!doc.querySelector("#viewHome svg")) problems.push("overview: no chart");
// --- chapters ---
for (const [k, s] of slugs.entries()) {
  await go(`#/c/${s}`);
  const ch = CHAPTERS[k], ctx = ch.type === "context", v = doc.getElementById("viewChapter");
  if (v.hidden) { problems.push(`${s}: chapter view hidden`); continue; }
  if (v.textContent.includes("Oops")) problems.push(`${s}: error card shown`);
  const bar = doc.getElementById("bar");
  // v20 arc: trail, badges, bridge, previous / next
  trailOk(s, ch.act);
  const badges = [...v.querySelectorAll(".s-head .badge")].map((b) => b.textContent);
  if (badges[0] !== `CHAPTER ${k + 1} / ${CHAPTERS.length}`) problems.push(`${s}: chapter badge is "${badges[0]}"`);
  const act = ACTS.find((a) => a.id === ch.act), wantAct = `ACT ${act.n} · ${act.label}` + (ctx ? "" : " · " + ch.short);
  if (badges[1] !== wantAct) problems.push(`${s}: act badge is "${badges[1]}", expected "${wantAct}"`);
  const nx = v.querySelector(".bridge .bridge-next"), wantNext = CHAPTERS[k + 1] ? `#/c/${CHAPTERS[k + 1].slug}` : "#/?at=finale";
  if (!v.querySelector(".bridge .bridge-find") || !v.querySelector(".bridge .bridge-q") || nx?.getAttribute("href") !== wantNext) problems.push(`${s}: bridge needs finding + question + Next to ${wantNext}`);
  if (v.querySelector("a[rel=prev]")?.getAttribute("href") !== (k ? `#/c/${CHAPTERS[k - 1].slug}` : "#/")) problems.push(`${s}: previous button wrong`);
  if (ctx) {
    if (v.querySelectorAll(".node").length) problems.push(`${s}: context page should not have the story map`);
    if (!v.querySelector(".ctx-grid svg")) problems.push(`${s}: context chart missing`);
    if (!bar.hidden || doc.body.dataset.page !== "context") problems.push(`${s}: context page must not show the fixed linked-view bar`);
    if (v.querySelectorAll(".ctx-grid figure").length !== (s === "when" ? 3 : 2)) problems.push(`${s}: wrong number of chart cards (when = 3, where = 2)`);
    if (/lowest[^.]{0,40}\bNSW\b|\bNSW\b[^.]{0,20}lowest/i.test(v.textContent)) problems.push(`${s}: never write "lowest: NSW" (series break)`);
    if (s === "where") {
      // v20 part 2C: state lollipop + ONE remoteness chart
      const t = v.textContent;
      if (v.querySelectorAll("circle.lol-dot").length !== 8 || v.querySelectorAll("circle.lol-dot[fill^=\"url(\"]").length !== 2) problems.push("where: lollipop needs 8 states, 2 of them open/hatched (Vic, NSW)");
      const lab = [...v.querySelectorAll("circle.lol-dot")].map((e) => e.getAttribute("aria-label")); if (lab.some((l, i) => i && +/: ([\d.]+) cases/.exec(l)[1] > +/: ([\d.]+) cases/.exec(lab[i - 1])[1])) problems.push("where: lollipop must be sorted from highest to lowest rate");
      if (!/series break/.test(lab.filter((l) => /^NSW/.test(l))[0] || "") || !/series break/.test(lab.filter((l) => /^Vic/.test(l))[0] || "")) problems.push("where: Vic and NSW must carry the series-break warning");
      if (v.querySelectorAll("path.lol-11").length !== 6) problems.push("where: 2011 diamonds only for the 6 states without a break");
      if (!/not age-standardised/.test(t) || !/Compare 2011 with 2021 only for states without a break/.test(t)) problems.push("where: crude-rate / comparison caveat missing");
      if (!/highest NT 286; lowest with consistent counting WA 130/.test(t)) problems.push("where: title must name the highest state and the lowest CONSISTENT state");
      if (v.querySelectorAll(".ctx-grid figure:nth-of-type(2) svg path[stroke-width]").length < 4 || v.querySelectorAll("path.rm-pt").length !== 44) problems.push("where: remoteness chart needs 4 series x 11 years = 44 markers");
      if (!/no population by remoteness/.test(t) || !/do not show higher or lower risk/.test(t)) problems.push("where: counts-only caveat missing");
      if (!/Remote is a small base \(1,156 cases in 2011, 1,114 in 2021\)/.test(t)) problems.push("where: Remote small-base note missing");
      if (!/Missing is its own grey class/.test(t) || !/546 cases in 2011 \(34,033 minus the three classes\) and 629 in 2021/.test(t)) problems.push("where: Missing class explanation missing");
      if (!/Major Cities \+21%, Regional \+9%, Remote −4%/.test(t)) problems.push("where: remoteness title numbers wrong");
      if (v.querySelectorAll("rect.rb-bar, .ctx-grid .grouped").length) problems.push("where: old grouped bars still present");
      if (v.querySelectorAll("circle.lol-dot[tabindex=\"0\"]").length !== 1 || v.querySelectorAll("path.rm-pt[tabindex=\"0\"]").length !== 1) problems.push("where: each chart needs exactly one Tab stop");
      if (v.querySelectorAll("details table").length !== 2) problems.push("where: each chart needs a data table");
    }
    if (s === "when") {
      // v20 part 2B: three linked views
      const t = v.textContent;
      if (v.querySelectorAll("rect.hm-cell").length !== 132) problems.push("when: heatmap needs 11 years x 12 months = 132 cells");
      if (v.querySelectorAll(".hm-mark").length !== 2) problems.push("when: needs 2 violet outlines (lowest month, Jul-Oct 2021)");
      if ([...v.querySelectorAll(".hm-mark")].some((e) => e.getAttribute("stroke") !== "#5E35B1")) problems.push("when: outlines must be violet");
      if ([...v.querySelectorAll("rect.hm-cell")].some((e) => { const c = d3rgb(e.getAttribute("fill")); return !c || !(c.b > c.r && c.b >= c.g); })) problems.push("when: heatmap ramp must be blue (blue channel highest in every cell)");
      { const L = (e) => { const c = d3rgb(e.getAttribute("fill")); return c.r + c.g + c.b; }; const cs = [...v.querySelectorAll("rect.hm-cell")], lo = cs.find((e) => /Apr 2020/.test(e.getAttribute("aria-label"))), hi = cs.find((e) => /Mar 2021/.test(e.getAttribute("aria-label"))); if (!(L(lo) > L(hi))) problems.push("when: lowest month must be the lightest blue and the highest month the darkest"); }
      if (!/Apr 2020: 2,357 cases\s?\(−32% vs Apr 2019\)/.test(t) || !/Jul–Oct 2021 also lower\s?\(3,002 \/ 2,928 \/ 3,003 \/ 3,151\)/.test(t)) problems.push("when: annotations missing or wrong");
      if (v.querySelectorAll("rect.hm-cell[tabindex=\"0\"]").length !== 1 || v.querySelectorAll(".ln-pt[tabindex=\"0\"]").length !== 1 || v.querySelectorAll(".rb-bar[tabindex=\"0\"]").length !== 1) problems.push("when: each chart needs exactly one Tab stop");
      if (v.querySelectorAll(".ln-pt").length !== 24 || v.querySelectorAll(".rb-bar").length !== 8) problems.push("when: line needs 24 points (2020, 2021), bars need 8 road-user groups");
      const bars = [...v.querySelectorAll(".rb-bar")].map((e) => +e.__data__.chg); if (bars.some((c, i) => i && c > bars[i - 1])) problems.push("when: bars must be sorted by change (largest rise first)");
      if (v.querySelectorAll("details table").length !== 3) problems.push("when: each chart needs a data table");
      if (!/coincides with the first COVID-19 lockdowns\. The data has no travel or exposure measure, so it cannot show why\./.test(t)) problems.push("when: required wording missing");
      if (/lockdown dip is clear|caused by|because of the lockdown/i.test(t)) problems.push("when: causal wording found");
      if (!/National/.test(t)) problems.push("when: must say the counts are national");
      // linked views: focusing a heatmap cell marks the month in the line chart
      const cell = v.querySelector('rect.hm-cell[aria-label^="Apr 2020"]'); cell.dispatchEvent(new w.Event("focus")); await sleep(30);
      if (v.querySelector(".hm-cursor").style.display === "none" || !/Apr: 2020 −32\.4%/.test(v.querySelector(".ln-read").textContent)) problems.push("when: heatmap focus should mark the month in both views");
      cell.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await sleep(30);
      if (!doc.activeElement || !/Apr 2021/.test(doc.activeElement.getAttribute("aria-label") || "")) problems.push("when: ArrowDown in the heatmap should move to the same month of the next year");
    }
    continue;
  }
  if (v.querySelectorAll(".node").length !== 4) problems.push(`${s}: expected 4 chart cards`);
  if (v.querySelectorAll(".node svg").length < 3) problems.push(`${s}: fewer than 3 charts`);
  if (!v.querySelector("svg.road path.t-centre")?.getAttribute("d")) problems.push(`${s}: pixel road not drawn`);
  if (!v.querySelector("img.road-veh")) problems.push(`${s}: no vehicle on the road`);
  if (v.querySelectorAll(".plan .card.rec, .plan .steps li").length < 4) problems.push(`${s}: Action Plan needs 1 recommendation + 3 steps`);
  if (v.querySelectorAll(".plan button.show").length < 4) problems.push(`${s}: "Show on the chart" buttons missing`);
  const arts = [...v.querySelectorAll(".plan a.art")];
  if (arts.length < 4 || arts.some((a) => !/^https:\/\//.test(a.href))) problems.push(`${s}: each recommendation needs a source button with an https link`);
  if (v.querySelectorAll(".plan .refs li").length < 2) problems.push(`${s}: reference list missing`);
  if (!/\([A-Z][^)]*\d{4}[ab]?\)/.test(v.querySelector(".plan .rec .cite")?.textContent || "")) problems.push(`${s}: recommendation has no APA in-text citation`);
  if (bar.hidden || !bar.querySelector("input[type=range]") || !bar.querySelector("select")) problems.push(`${s}: fixed linked-view bar missing`);
  // highlight round trip
  v.querySelector(".plan button.show").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await sleep(60);
  if (!v.querySelector(".map.hl-on") || v.querySelector("#hlBanner").hidden || !v.querySelector(".node.is-hl")) problems.push(`${s}: highlight did not apply`);
  if (!v.querySelector(".pulse")) problems.push(`${s}: no "look here" mark inside the highlighted chart`);
  v.querySelector(".hl-clear")?.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await sleep(60);
  if (v.querySelector(".map.hl-on") || !v.querySelector("#hlBanner").hidden) problems.push(`${s}: Remove highlight did not reset`);
}
// v20: merged page "small": three groups chosen by ?ru=, and the old chapter links redirect
for (const [ru, label] of [["vans", "Vans / utes"], ["heavy", "Heavy"], ["buses", "Buses"]]) {
  await go(`#/c/small?ru=${ru}`);
  const v = doc.getElementById("viewChapter");
  if (v.querySelector('[role="tab"][aria-selected="true"]')?.textContent !== label || v.querySelectorAll(".node").length !== 4) problems.push(`small?ru=${ru}: tab or charts wrong`);
  if (!v.querySelector(".plan .card.rec") || v.querySelectorAll(".plan button.show").length < 4) problems.push(`small?ru=${ru}: Action Plan or "Show on the chart" missing`);
  // v20 part 3: tablist, tabpanel, roving tabindex, the chart above the tabs, the shared sentence, computed share thresholds
  const tl = v.querySelector('[role="tablist"]'), tabsEl = [...v.querySelectorAll('[role="tab"]')];
  if (!tl || tabsEl.length !== 3 || tabsEl.filter((t) => t.getAttribute("tabindex") === "0").length !== 1 || tabsEl.filter((t) => t.getAttribute("aria-selected") === "true").length !== 1) problems.push(`small?ru=${ru}: needs role=tablist with 3 tabs, one selected, one Tab stop`);
  if (v.querySelector("#storymap")?.getAttribute("role") !== "tabpanel" || v.querySelector("#storymap")?.getAttribute("aria-labelledby") !== `tab-${ru}`) problems.push(`small?ru=${ru}: story map must be the tabpanel of the open tab`);
  if (v.querySelector("#smallChart").compareDocumentPosition(tl) !== 4 /* tablist follows the chart */ || !v.querySelector("#smallChart svg") || v.querySelectorAll("#smallChart path.sm-pt").length !== 33 || v.querySelectorAll("#smallChart details table").length !== 1) problems.push(`small?ru=${ru}: ONE indexed chart (3 groups x 11 years, with a table) must sit above the tabs`);
  if (v.querySelectorAll("#smallChart svg").length !== 1 || !/These three groups are small, so read exact counts, not percentages\./.test(v.querySelector(".small-note")?.textContent || "")) problems.push(`small?ru=${ru}: one chart and the shared sentence required`);
  if (ru === "vans" && !/under 1% of all cases \(0\.9%\)/.test(v.querySelector(".headline").textContent)) problems.push("small vans: 'under 1%' threshold wrong (computed from the data)");
  if (ru === "buses") { // the "under 0.5%" sentence is the 'why' of one recommendation, shown in the highlight banner after "Show on the chart"
    let seen = ""; for (const btn of v.querySelectorAll(".plan button.show")) { btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await sleep(40); seen += " " + v.querySelector("#hlBanner").textContent; v.querySelector(".hl-clear")?.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await sleep(40); }
    if (!/is under 0\.5% of all cases/.test(seen)) problems.push("small buses: 'under 0.5%' threshold wrong (computed from the data)");
    await sleep(520); // the highlight banner takes focus after 450 ms: wait for it before the keyboard check
  }
  if (!/Vic 2012|NSW changed how it counts in 2017/.test(v.querySelector("#smallChart").textContent)) problems.push("small chart: series-break note missing");
  // keyboard: arrows move focus without opening a tab; the hrefs carry the year
  tabsEl[0].focus(); tabsEl[0].dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); await sleep(20);
  if (doc.activeElement?.id !== "tab-heavy" || !/^#\/c\/small\?ru=heavy/.test(doc.activeElement.getAttribute("href")) || w.location.hash.includes("ru=heavy") && ru !== "heavy") problems.push(`small?ru=${ru}: ArrowRight should move focus to the next tab (manual activation) [active=${doc.activeElement?.id || doc.activeElement?.tagName}]`);
  tabsEl[0].dispatchEvent(new w.KeyboardEvent("keydown", { key: "End", bubbles: true })); await sleep(20);
  await go(`#/c/${ru}?y=2015`); await sleep(150);
  if (!w.location.hash.startsWith(`#/c/small?`) || !w.location.hash.includes(`ru=${ru}`) || !w.location.hash.includes("y=2015")) problems.push(`#/c/${ru} should redirect to #/c/small?ru=${ru}&y=2015 (got ${w.location.hash})`);
}
await go("#/c/small?ru=nonsense");
if (doc.getElementById("viewChapter").querySelector('[role="tab"][aria-selected="true"]')?.textContent !== "Vans / utes") problems.push("small: unknown ?ru= should fall back to vans");
// ?y= is carried by the tabs, and a tab link keeps the year
await go("#/c/small?ru=buses&y=2015");
{ const v = doc.getElementById("viewChapter"), hs = [...v.querySelectorAll('[role="tab"]')].map((t) => t.getAttribute("href")); if (hs.some((h) => !/&y=2015$/.test(h)) || v.querySelector('[role="tab"][aria-selected="true"]').textContent !== "Buses") problems.push("small: tabs must keep ?ru= and ?y= in sync (" + hs.join(" ") + ")"); }
// finale deep link
await go("#/?at=finale"); trailOk("#/?at=finale", "action");
// state in the URL
await go("#/c/cyclists?y=2015&a=40-64&st=NSW");
{ const bar = doc.getElementById("bar"); if (bar.querySelector("select#lbAge")?.value !== "40-64" || bar.querySelector("select#lbState")?.value !== "NSW") problems.push("URL state (a=, st=) not applied to the linked bar"); }
await go("#/c/nonsense"); await sleep(100);
if (!doc.getElementById("viewHome") || doc.getElementById("viewHome").hidden) problems.push("unknown chapter should fall back to the overview");
// --- explore ---
await go("#/explore");
trailOk("explore", "action");
if (!doc.querySelector("#viewExplore svg")) problems.push("Explore dashboard: no chart");
if (!doc.getElementById("bar").hidden) problems.push("linked bar should be hidden outside chapter pages");
// --- footer ---
const foot = doc.getElementById("siteFooter");
if (foot.querySelectorAll(".foot-links a").length !== CHAPTERS.length + 2) problems.push("footer: quick links should list the overview, every chapter and Explore");
if (foot.querySelector('.foot-links a[href="#/c/vans"], .foot-links a[href="#/c/heavy"], .foot-links a[href="#/c/buses"]')) problems.push("footer: removed vans / heavy / buses chapters still linked");
if (doc.querySelector('#navLinks a[href="#/c/vans"], #navLinks a[href="#/c/heavy"], #navLinks a[href="#/c/buses"]') || doc.querySelectorAll("#navLinks a").length !== CHAPTERS.length + 2) problems.push("top nav should list Overview, every chapter in CHAPTERS and Explore only");
if (foot.querySelectorAll(".refs li").length < 10) problems.push("footer: reference lists missing");
// --- page-wide checks ---
await go("#/");
const text = doc.body.textContent, markup = doc.body.innerHTML;
[[/n\.p\./i, "n.p. text"], [/\{\{/, "unfilled token"], [/NaN/, "NaN text"], [/undefined/, "undefined text"], [/Infinity/, "Infinity text"], [/>n\/a</, "n/a placeholder from a missing value"]].forEach(([re, name]) => { if (re.test(text) || (name.startsWith("n/a") && re.test(markup))) problems.push(name + " in page text"); });
if (/="NaN"|="undefined"|="Infinity"|NaN,|,NaN/.test(markup)) problems.push("NaN/undefined in an attribute");
// --- the removed file must not be mentioned or fetched anywhere ---
const needle = ["road", "trauma", "rates"].join("_");
const scan = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return /node_modules|vendor|\.git/.test(e.name) ? [] : scan(p);
  if (!/\.(js|mjs|css|html|md|py|json|csv)$/.test(e.name) || e.name === "package-lock.json") return [];
  return fs.readFileSync(p, "utf8").includes(needle) || e.name.includes(needle) ? [path.relative(root, p)] : [];
});
const hits = scan(root).filter((f) => f !== "GENAI_DECLARATION.md" && f !== "README.md");
if (hits.length) problems.push(`removed file still referenced in: ${hits.join(", ")}`);
if (fs.existsSync(path.join(root, "data", needle + ".csv"))) problems.push("data/ still contains the removed file");
if (errors.length) problems.push(...errors.map((e) => "console.error: " + e.slice(0, 200)));
origError(`width ${width}: ${doc.querySelectorAll("svg").length} svgs`);
if (problems.length) { origError("PROBLEMS:\n- " + problems.join("\n- ")); process.exit(1); }
origError("OK: no problems found");
process.exit(0);
