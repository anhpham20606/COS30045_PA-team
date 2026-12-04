/* narrative.js | Hook chart (unit chart + hospital cases per road death, v20 part 2A) and the finale chart, drawn in D3 from the CSV data (D).
   Charts animate once when scrolled into view; no motion with prefers-reduced-motion.
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file; the team reviewed it. See js/config.js. */
import { C, group } from "./config.js";
import { fmt, pct } from "./utils.js";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; // A11Y

// ---------- Hook (v20 part 2A): unit chart 2011 vs 2021 + ONE thin line "hospital cases per road death" ----------
// Unit chart on ONE scale (v20 step): 1 square = 500 for hospital cases AND for road deaths (10 columns for the cases; the deaths are only 2 whole squares + a part
// of a third, drawn at the same size in C.death in a separate block). A partial square is filled by width, never dropped. The line chart below gives the ratio.
// Hospital cases = national_year_summary.csv (patients who died within 30 days of admission are excluded, see the data dictionary); deaths = road_deaths_year.csv.
// Legend is outside the plot (HTML), labels are direct, one Tab stop per chart (arrow keys), tooltip also on focus, "View data table" for both charts.
export const HOOK_UNIT = { unit: 500, cols: 10 }; // one scale for cases and deaths; exported for the tests
export function introChart(D) {
  const host = document.getElementById("introChart");
  if (!host || !D.deaths || !D.summary.length) return;
  const { unit: U, cols: COLS } = HOOK_UNIT;
  const rows = D.summary.map((d) => { const dd = D.deaths.find((x) => x.year === d.year)?.deaths; return { year: d.year, cases: d.hospitalisations, deaths: dd, ratio: dd ? d.hospitalisations / dd : null }; }).filter((r) => r.deaths != null);
  const y0r = rows[0], y1r = rows[rows.length - 1], two = [y0r, y1r];
  const f1 = d3.format(".1f");
  d3.select(host).selectAll("*").remove();
  const root = d3.select(host);

  // --- legend, OUTSIDE the plot; swatches use the same fills and the same relative sizes as the marks ---
  const leg = root.append("ul").attr("class", "hk-legend").attr("aria-label", "Legend");
  leg.append("li").html(`<span class="hk-sw" style="background:${C.ink}"></span><span>Hospital cases: 1 square = ${fmt(U)} cases</span>`);
  leg.append("li").html(`<span class="hk-sw" style="background:${C.death}"></span><span>Road deaths: 1 square = ${fmt(U)} deaths (the same scale)</span>`);

  // --- unit chart ---
  root.append("h3").attr("class", "hk-title").text(`Road deaths and hospital cases, ${y0r.year} and ${y1r.year}`);
  const unitBox = root.append("div").attr("class", "hk-units").node();
  // --- ratio line ---
  root.append("h3").attr("class", "hk-title").text(`Hospital cases per road death, ${y0r.year} to ${y1r.year}`);
  const ratioBox = root.append("div").attr("class", "hk-ratio").node();
  root.append("p").attr("class", "sub hk-cap").text("Dashed lines mark counting changes (series breaks): Victoria 2012 and NSW 2017. They lower the recorded cases from then on, so the ratio after them is not like-for-like.");
  const noteEl = document.getElementById("hookNote");
  if (noteEl) noteEl.textContent = `Counts, not rates. Every square is ${fmt(U)}, for hospital cases and for road deaths alike, so block sizes can be compared directly (the line shows the ratio). Road deaths are counted by crash year and hospital cases by year of separation (discharge, transfer or death), so the two are close but not identical in timing. Sources: BITRE (2023b); Road Safety Data Hub (2025).`;

  let animated = reduce; // reduced motion: everything is drawn at once, no scroll-in animation (A11Y)

  function drawUnits() {
    const W = Math.max(260, unitBox.clientWidth || 300), side = W >= 640, gutter = 40, panelW = side ? (W - gutter) / 2 : W;
    const dCols = Math.ceil(Math.max(...two.map((r) => r.deaths)) / U), c = Math.min(28, Math.floor((panelW - 24) / (COLS + dCols))), nRows = Math.ceil(Math.max(...two.map((r) => r.cases)) / U / COLS);
    const blockH = nRows * c, titleH = 30, subH = 22, panelH = titleH + blockH + subH + 8, H = side ? panelH : panelH * 2 + 14;
    d3.select(unitBox).selectAll("*").remove();
    const svg = d3.select(unitBox).append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("width", W).attr("height", H).attr("role", "group")
      .attr("aria-label", `Unit chart. ${two.map((r) => `${r.year}: ${fmt(r.cases)} hospital cases and ${fmt(r.deaths)} road deaths`).join("; ")}. One square is ${U} cases or ${U} deaths, the same scale for both.`);
    const hits = [];
    // n units in a grid filled from the bottom-left, row by row; the last square is filled by width (partial squares are never dropped)
    const grid = (g, n, unit, size, color, cls) => {
      const full = Math.floor(n / unit), frac = n / unit - full;
      d3.range(full + (frac > 0.001 ? 1 : 0)).forEach((i) => {
        const x = (i % COLS) * size, y = -(Math.floor(i / COLS) + 1) * size, w = i < full ? size - 3 : (size - 3) * frac;
        if (i >= full) g.append("rect").attr("x", x).attr("y", y).attr("width", size - 3).attr("height", size - 3).attr("fill", "none").attr("stroke", color).attr("stroke-width", 1).attr("opacity", 0.5); // the empty part of the last square
        g.append("rect").attr("class", "hk-sq " + cls).attr("x", x).attr("y", y).attr("width", w).attr("height", size - 3).attr("fill", color).attr("opacity", animated ? 1 : 0);
      });
    };
    two.forEach((r, k) => {
      const ox = side ? k * (panelW + gutter) : 0, oy = side ? 0 : k * (panelH + 14);
      const g = svg.append("g").attr("transform", `translate(${ox},${oy})`);
      // direct label above the block: "2011: 34,033 cases, 1,277 deaths"
      g.append("text").attr("x", 0).attr("y", 18).attr("font-size", 15).attr("font-weight", 700).style("fill", C.ink).text(`${r.year}: ${fmt(r.cases)} cases, ${fmt(r.deaths)} deaths`);
      const base = titleH + blockH, gc = g.append("g").attr("transform", `translate(0,${base})`), gd = g.append("g").attr("transform", `translate(${COLS * c + 24},${base})`);
      grid(gc, r.cases, U, c, C.ink, "hk-c");
      grid(gd, r.deaths, U, c, C.death, "hk-d");
      g.append("text").attr("x", COLS * c + 24).attr("y", base - c - 6).attr("font-size", 13).attr("font-weight", 700).style("fill", C.death).text(fmt(r.deaths)); // the death count above its block (the squares alone are only 2.5 and 2.3 units)
      g.append("text").attr("x", 0).attr("y", base + 17).attr("font-size", 13).style("fill", C.ink).text("Hospital cases");
      g.append("text").attr("x", COLS * c + 24).attr("y", base + 17).attr("font-size", 13).style("fill", C.death).attr("font-weight", 700).text("Road deaths");
      // transparent hit areas = the focusable marks (one per block)
      hits.push({ el: g.append("rect").attr("x", 0).attr("y", titleH).attr("width", COLS * c).attr("height", blockH).attr("fill", "transparent"), r, kind: "cases" });
      hits.push({ el: g.append("rect").attr("x", COLS * c + 24).attr("y", base - Math.ceil(r.deaths / U / COLS) * c - 2).attr("width", Math.min(COLS, Math.ceil(r.deaths / U)) * c).attr("height", Math.ceil(r.deaths / U / COLS) * c + 4).attr("fill", "transparent"), r, kind: "deaths" });
    });
    const sel = d3.selectAll(hits.map((h) => h.el.datum(h).node()));
    sel.attr("class", "hk-hit").style("cursor", "pointer");
    tipOn(sel, (h) => h.kind === "cases" ? `<b>${h.r.year}</b><br>${fmt(h.r.cases)} hospital cases<br>1 square = ${fmt(U)}` : `<b>${h.r.year}</b><br>${fmt(h.r.deaths)} road deaths<br>1 square = ${fmt(U)} (same scale as the cases)`);
    sel.attr("aria-label", (h) => h.kind === "cases" ? `${h.r.year}: ${fmt(h.r.cases)} hospital cases` : `${h.r.year}: ${fmt(h.r.deaths)} road deaths`);
  }

  function drawRatio() {
    const { svg, g, w, h } = svgIn(ratioBox, 210, { t: 26, r: 76, b: 40, l: 46 }, `Line chart: hospital cases per road death, ${y0r.year} ${f1(y0r.ratio)}, ${y1r.year} ${f1(y1r.ratio)}.`);
    const x = d3.scalePoint().domain(rows.map((r) => r.year)).range([0, w]).padding(0.1), y = d3.scaleLinear().domain([0, 40]).range([h, 0]); // zero-based axis (graphical integrity)
    g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(4)).call((a) => a.selectAll("text").attr("font-size", 12));
    g.selectAll(".axis .tick line").attr("x2", w).attr("stroke", "#d8d8e6");
    g.append("g").attr("transform", `translate(0,${h})`).call(d3.axisBottom(x).tickValues(rows.filter((r, i) => i % 2 === 0 || i === rows.length - 1).map((r) => r.year))).call((a) => a.selectAll("text").attr("font-size", 12));
    svg.append("text").attr("x", 4).attr("y", 14).attr("font-size", 12).style("fill", C.ink).text("Cases per road death");
    // series breaks: Victoria 2012, NSW 2017 (counting changes lower the recorded cases from then on; the ratio after them is not like-for-like)
    [[2012, "Vic 2012"], [2017, "NSW 2017"]].forEach(([yr, lab]) => {
      if (x(yr) == null) return;
      g.append("line").attr("x1", x(yr)).attr("x2", x(yr)).attr("y1", 0).attr("y2", h).attr("stroke", C.grey).attr("stroke-dasharray", "3 3");
      if (w >= 460) g.append("text").attr("x", x(yr) + 4).attr("y", 11).attr("font-size", 12).style("fill", "#4a4a68").text(lab); // on phones the caption under the chart names the breaks instead
    });
    const line = d3.line().x((r) => x(r.year)).y((r) => y(r.ratio));
    const path = g.append("path").datum(rows).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 2).attr("d", line);
    const pts = g.selectAll("circle.hk-pt").data(rows).join("circle").attr("class", "hk-pt").attr("cx", (r) => x(r.year)).attr("cy", (r) => y(r.ratio)).attr("r", (r) => (r === y0r || r === y1r ? 5 : 3.5)).attr("fill", C.ink);
    [y0r, y1r].forEach((r, k) => g.append("text").attr("x", x(r.year) + (k ? 9 : 8)).attr("y", y(r.ratio) + (k ? 5 : 24)).attr("text-anchor", "start").attr("font-size", 14).attr("font-weight", 700).style("fill", C.ink).text(`${r.year}: ${f1(r.ratio)}`));
    tipOn(pts, (r) => `<b>${r.year}</b><br>${f1(r.ratio)} hospital cases per road death<br>${fmt(r.cases)} cases, ${fmt(r.deaths)} deaths`);
    if (!animated) { const L = path.node().getTotalLength?.() || 0; if (L) path.attr("stroke-dasharray", L).attr("stroke-dashoffset", L); path.classed("hk-line", true); pts.attr("opacity", 0); }
  }

  drawUnits(); drawRatio();
  // A11Y: text alternative for both charts
  const card = host.closest(".card");
  if (card) addTable({ f: d3.select(card) }, ["Year", "Hospital cases", "Road deaths", "Hospital cases per road death"], rows.map((r) => [r.year, fmt(r.cases), fmt(r.deaths), f1(r.ratio)]));
  onResize(() => { drawUnits(); drawRatio(); });

  // scroll-in animation, once (squares one after another, then the line); never under prefers-reduced-motion
  if (!animated && typeof IntersectionObserver === "function") {
    new IntersectionObserver((es, o) => {
      if (!es[0].isIntersecting) return;
      animated = true; o.disconnect();
      d3.select(host).selectAll("rect.hk-sq").transition().delay((d, i) => i * 6).duration(260).attr("opacity", 1);
      d3.select(host).selectAll("path.hk-line").transition().delay(500).duration(900).attr("stroke-dashoffset", 0);
      d3.select(host).selectAll("circle.hk-pt").transition().delay(900).duration(400).attr("opacity", 1);
    }, { threshold: 0.2 }).observe(host);
  }
}

// ---------- Finale: index 2011 = 100 for all cases, cyclists, age 65+; plus our view ----------
export function finale(D) {
  const by = (f) => d3.rollup(D.agesex.filter(f), (v) => d3.sum(v, (d) => d.hospitalisations), (d) => d.year);
  const all = by(() => true), cyc = by((d) => group(d.road_user) === "Pedal cyclist"), old = by((d) => d.age_group === "65-74" || d.age_group === "75+");
  const cyc65 = by((d) => group(d.road_user) === "Pedal cyclist" && (d.age_group === "65-74" || d.age_group === "75+"));
  const years = [...all.keys()].sort(), lines = [
    { k: "Cyclists", m: cyc, c: C.hi }, { k: "Age 65+", m: old, c: C.acc }, { k: "All cases", m: all, c: C.slate }];
  const W = 1000, H = 420, M = { l: 50, r: 120, t: 20, b: 36 };
  const x = d3.scaleLinear([2011, 2021], [M.l, W - M.r]), y = d3.scaleLinear([90, 170], [H - M.b, M.t]);
  const svg = d3.select("#finalChart").append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("role", "img")
    .attr("aria-label", `Index of cases, 2011 = 100. Cyclists reach ${Math.round((cyc.get(2021) / cyc.get(2011)) * 100)}, age 65+ reach ${Math.round((old.get(2021) / old.get(2011)) * 100)}, all cases reach ${Math.round((all.get(2021) / all.get(2011)) * 100)}.`);
  svg.append("g").attr("transform", `translate(0,${H - M.b})`).call(d3.axisBottom(x).ticks(11).tickFormat(d3.format("d"))).attr("font-size", 13);
  svg.append("g").attr("transform", `translate(${M.l},0)`).call(d3.axisLeft(y).ticks(5)).attr("font-size", 13).call((g) => g.select(".domain").remove());
  svg.append("line").attr("x1", M.l).attr("x2", W - M.r).attr("y1", y(100)).attr("y2", y(100)).attr("stroke", "#999").attr("stroke-dasharray", "4 4");
  lines.forEach((l) => {
    const pts = years.map((yr) => [x(yr), y((l.m.get(yr) / l.m.get(2011)) * 100)]);
    const p = svg.append("path").attr("d", d3.line()(pts)).attr("fill", "none").attr("stroke", l.c).attr("stroke-width", 4).attr("stroke-linecap", "round");
    if (!reduce) { const len = p.node().getTotalLength(); p.attr("stroke-dasharray", len).attr("stroke-dashoffset", len).classed("fin", true); }
    svg.append("text").attr("x", W - M.r + 8).attr("y", pts[pts.length - 1][1] + 5).attr("font-size", 15).attr("font-weight", 700).attr("fill", l.c).text(`${l.k} ${Math.round((l.m.get(2021) / l.m.get(2011)) * 100)}`);
  });
  if (!reduce) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { svg.selectAll("path.fin").transition().duration(1800).attr("stroke-dashoffset", 0); o.disconnect(); } }, { threshold: 0.4 }).observe(svg.node());
  // ---------- v20 finale wording: every number below is computed from the national age x sex x road-user file (the same totals as national_year_summary.csv) ----------
  const g = (m) => [m.get(2011), m.get(2021)], pc1 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%";
  const [all11, all21] = g(all), [cyc11, cyc21] = g(cyc), [old11, old21] = g(old), [c65a, c65b] = g(cyc65);
  const rise = all21 - all11, cycRise = cyc21 - cyc11, oldRise = old21 - old11, cycShare = cycRise / rise;
  const by2017 = (all.get(2017) - all11) / rise, after = (all21 / all.get(2017) - 1) * 100; // share of the rise that had happened by 2017; change 2017 to 2021
  const sgn = (v) => (v < 0 ? "−" : "+") + fmt(Math.abs(v));
  const half = cycShare >= 0.45 && cycShare <= 0.55 ? "about half" : `${Math.round(cycShare * 100)}%`; // "about half" only while the computed share is within 45-55%
  const fh = document.getElementById("fh"); if (fh) fh.textContent = `Cyclists account for ${half} of the net rise in hospital cases.`;
  const fn = document.getElementById("finNote");
  if (fn) fn.textContent = `Cases indexed to 2011 = 100. Percent growth for people aged 65+ and for cyclists aged 65+ comes from a small base (${fmt(old11)} and ${fmt(c65a)} cases in 2011), so read it with care. Counts, not risk: the data has no travel or population-by-age base.`;
  document.getElementById("viewTxt").innerHTML =
    `<b>Our view.</b> Cyclists account for ${half} of the net rise in hospital cases, 2011 to 2021: <b>${sgn(cycRise)} of ${sgn(rise)}</b> (${Math.round(cycShare * 100)}%; cyclist cases ${pct((cyc21 / cyc11 - 1) * 100)}, ${fmt(cyc11)} to ${fmt(cyc21)}). ` +
    `Cases among people aged 65+ rose <b>${pct((old21 / old11 - 1) * 100)}</b> (${fmt(old11)} to ${fmt(old21)}), but that percentage comes from a small base: they were ${((old11 / all11) * 100).toFixed(1)}% of all cases in 2011, so the rise is ${sgn(oldRise)} cases, ${Math.round((oldRise / rise) * 100)}% of the net rise. ` +
    `Where the two meet, cyclists aged 65+, cases went from ${fmt(c65a)} to ${fmt(c65b)}, again from a small base. The data cannot say whether more older people ride and walk or whether each trip became riskier, but it shows where to look first. ` +
    `<b>Timing.</b> ${Math.round(by2017 * 100)}% of the 2011 to 2021 rise had happened by 2017, and 2017 to 2021 is ${Math.abs(after) < 1 ? "almost flat" : "much slower"} (${pc1(after)}), partly because of the NSW counting change in 2017, which lowers recorded cases from then on.`;
}

// Chart helpers used by introChart() above (imports are hoisted).
import { makeFig, svgIn, tipOn, addTable, onResize } from "./utils.js";
// v20 part 2C: the two context charts that used to live here were replaced: the When page is js/when.js, the Where page is js/where.js.
