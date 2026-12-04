/* where.js | Chapter WHERE (#/c/where), v20 part 2C. Replaces the grouped 2011 vs 2021 remoteness bars by two views of place:
   (i)  STATE RATE: crude hospital cases per 100,000 residents in 2021 (data/state_year.csv) as a sorted lollipop chart. Victoria (from 2012) and NSW (from 2017) changed
        their counting rules (series_break = 1), so they are drawn as OPEN, HATCHED markers with a "series break" tag and are never described as "lowest" without that warning.
        Grey diamonds show 2011 only for states whose counting did not change (the only fair 2011 vs 2021 comparison).
   (ii) ONE remoteness chart: cases indexed to 2011 = 100 for Major Cities, Regional, Remote and Missing (home area not recorded), direct end labels, raw counts in the
        tooltip and the data table. Counts only: the data has no population by remoteness, so nothing here shows higher or lower risk.
   State totals and national totals are never mixed in one chart. A11Y: one Tab stop per chart (arrow keys inside), Esc closes the tooltip, "View data table" for both,
   chart text >= 12 px, SVGs are redrawn at the real width, line styles AND marker shapes (not colour alone) tell the series apart, no animation.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js (prompt P24). */
import { C } from "./config.js";
import { fmt, pct, makeFig, svgIn, tipOn, addTable } from "./utils.js";
import { spread } from "./when.js";

const sgn1 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%";

export function whereCharts(D, host) {
  if (!host) return { destroy() {} };
  host.innerHTML = "";
  // ---------- (i) data: state rates, 2021 ----------
  const rows21 = D.state.filter((d) => d.year === 2021 && d.rate_per_100k != null).sort((a, b) => b.rate_per_100k - a.rate_per_100k);
  const breakYear = new Map(); // state -> first year with series_break = 1 (Vic 2012, NSW 2017)
  D.state.filter((d) => d.series_break === 1).sort((a, b) => a.year - b.year).forEach((d) => { if (!breakYear.has(d.state)) breakYear.set(d.state, d.year); });
  const r11 = (st) => D.state.find((d) => d.year === 2011 && d.state === st);
  const comparable = rows21.filter((d) => !breakYear.has(d.state)); // states whose counting did not change in 2011-2021
  const hi = rows21[0], loC = comparable[comparable.length - 1];
  const tag = (d) => (breakYear.has(d.state) ? " (series break)" : "");
  if (rows21.length) {
    var f1 = makeFig(host, {
      title: `2021, crude cases per 100,000: highest ${hi.state}${tag(hi)} ${hi.rate_per_100k.toFixed(0)}; lowest with consistent counting ${loC.state} ${loC.rate_per_100k.toFixed(0)}`,
      sub: `Hospital cases per 100,000 residents in each state, 2021. Crude rates, not age-standardised. Open hatched markers: ${[...breakYear].map(([s, y]) => `${s} (${y})`).join(" and ")} changed their counting rules, so their rates are not comparable with other states or with 2011. Compare 2011 with 2021 only for states without a break (grey diamonds). State figures only: they are not mixed with national totals.`,
      src: "Source: BITRE (2023b) state table; population: ABS 3101.0 at 30 June, so rates are approximate.",
    });
  }

  // ---------- (ii) data: remoteness, indexed to 2011 = 100 ----------
  const SER = [
    { k: "Major Cities", short: "Major", col: C.ink, dash: null, w: 3.5, sym: d3.symbolCircle, fill: C.ink },
    { k: "Regional", short: "Regional", col: "#5b5b78", dash: "10 5", w: 3, sym: d3.symbolSquare, fill: "#5b5b78" },
    { k: "Remote", short: "Remote", col: C.ink, dash: "2 5", w: 3.5, sym: d3.symbolTriangle, fill: C.ink },
    { k: "Missing", short: "Missing", col: "#767676", dash: null, w: 2.5, sym: d3.symbolDiamond, fill: "#fff" }, // its own grey class: home area not recorded (#767676 = 4.5:1 on white; the lighter C.grey was only 2.8:1)
  ];
  const years = [...new Set(D.remote.map((d) => d.year))].sort((a, b) => a - b), y0 = years[0], y1 = years[years.length - 1];
  const cnt = (k, y) => D.remote.find((d) => d.remoteness === k && d.year === y)?.hospitalisations ?? null; // null = missing, never 0
  SER.forEach((s) => { s.pts = years.map((y) => ({ y, n: cnt(s.k, y), n0: cnt(s.k, y0), k: s.k, idx: cnt(s.k, y) != null && cnt(s.k, y0) ? (cnt(s.k, y) / cnt(s.k, y0)) * 100 : null })); });
  const chg = (s) => { const a = s.pts[0], b = s.pts[s.pts.length - 1]; return a.n && b.n ? (b.n / a.n - 1) * 100 : null; };
  const major = SER[0], remote = SER[2], missing = SER[3];
  const tot0 = D.summary.find((d) => d.year === y0)?.hospitalisations, tot1 = D.summary.find((d) => d.year === y1)?.hospitalisations;
  const miss0 = tot0 - d3.sum(SER.slice(0, 3), (s) => s.pts[0].n); // 2011: national total minus the three classes
  let f2;
  if (D.remote.length) {
    f2 = makeFig(host, {
      title: `Remoteness, ${y0} to ${y1}: ${SER.slice(0, 3).map((s) => `${s.k} ${pct(chg(s))}`).join(", ")} (counts, not risk)`,
      sub: "National hospital cases indexed to 2011 = 100, by remoteness of the patient's home. Counts only: the data has no population by remoteness, so these lines do not show higher or lower risk.",
      src: "Source: BITRE (2023b), national remoteness table.",
    });
    const notes = f2.f.insert("ul", "figcaption").attr("class", "where-notes");
    notes.append("li").html(`<b>Remote is a small base</b> (${fmt(remote.pts[0].n)} cases in ${y0}, ${fmt(remote.pts[remote.pts.length - 1].n)} in ${y1}): a few dozen cases move its index by several points. Read with care.`);
    notes.append("li").html(`<b>Missing is its own grey class</b> (the strip below the lines, on its own scale): the patient's home area was not recorded, or was migratory or offshore. It had ${fmt(miss0)} cases in ${y0} (${fmt(tot0)} minus the three classes) and ${fmt(missing.pts[missing.pts.length - 1].n)} in ${y1}. The data cannot say why it changes.`);
  }

  // ---------- (i) draw: sorted lollipop ----------
  function drawStates() {
    if (!f1) return;
    const W = Math.max(260, f1.box.clientWidth || 300), rowH = 42, H = 16 + rows21.length * rowH + 44;
    const s = svgIn(f1.box, H, { t: 16, r: 64, b: 44, l: 52 }, `Lollipop chart of crude hospital cases per 100,000 residents by state in 2021, sorted. ${rows21.map((d) => `${d.state} ${d.rate_per_100k.toFixed(0)}${tag(d)}`).join("; ")}.`);
    const g = s.g, xmax = Math.ceil(d3.max(rows21, (d) => d.rate_per_100k) / 50) * 50, x = d3.scaleLinear([0, xmax], [0, s.w]);
    s.svg.append("defs").html(`<pattern id="where-hatch" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><line x1="0" y1="0" x2="0" y2="5" stroke="${C.ink}" stroke-width="2"/></pattern>`);
    const tstep = s.w / (xmax / 50) < 42 ? 100 : 50; // fewer ticks on narrow screens so the labels never touch
    d3.range(0, xmax + 1, tstep).forEach((t) => { g.append("line").attr("x1", x(t)).attr("x2", x(t)).attr("y1", 0).attr("y2", rows21.length * rowH).attr("stroke", t === 0 ? C.ink : "#dcdce8").attr("stroke-width", t === 0 ? 2 : 1); g.append("text").attr("x", x(t)).attr("y", rows21.length * rowH + 16).attr("text-anchor", "middle").attr("font-size", 12).style("fill", C.ink).text(t); });
    s.svg.append("text").attr("x", 52 + s.w / 2).attr("y", H - 6).attr("text-anchor", "middle").attr("font-size", 12).style("fill", C.ink).text("Hospital cases per 100,000 residents (crude), 2021");
    const row = g.selectAll("g.lol").data(rows21).join("g").attr("class", "lol").attr("transform", (d, i) => `translate(0,${i * rowH + rowH / 2})`);
    row.append("text").attr("x", -12).attr("y", 5).attr("text-anchor", "end").attr("font-size", 14).attr("font-weight", 700).style("fill", C.ink).text((d) => d.state);
    row.append("line").attr("x1", 0).attr("x2", (d) => x(d.rate_per_100k)).attr("stroke", C.ink).attr("stroke-width", 2).attr("stroke-dasharray", (d) => (breakYear.has(d.state) ? "4 3" : null)); // dashed stem = series break
    // 2011 diamonds only where the counting rules did not change (fair comparison)
    row.filter((d) => !breakYear.has(d.state) && r11(d.state)?.rate_per_100k != null).append("path").attr("class", "lol-11").attr("transform", (d) => `translate(${x(r11(d.state).rate_per_100k)},0)`).attr("d", d3.symbol(d3.symbolDiamond, 90)()).attr("fill", "#b9b9c9").attr("stroke", C.ink).attr("stroke-width", 1.2);
    const dots = row.append("circle").attr("class", "lol-dot").attr("cx", (d) => x(d.rate_per_100k)).attr("r", 9).attr("fill", (d) => (breakYear.has(d.state) ? "url(#where-hatch)" : C.ink)).attr("stroke", C.ink).attr("stroke-width", 2.5);
    const labX = (d) => { const dx = !breakYear.has(d.state) && r11(d.state)?.rate_per_100k != null ? x(r11(d.state).rate_per_100k) : null, a = x(d.rate_per_100k) + 15; return dx != null && dx > a - 15 && dx < a + 48 ? dx + 13 : a; }; // a 2011 diamond just right of the dot pushes the value label past it
    const val = row.append("text").attr("x", labX).attr("y", (d) => (breakYear.has(d.state) ? 0 : 5)).attr("font-size", 14).attr("font-weight", 700).style("fill", C.ink).text((d) => d.rate_per_100k.toFixed(1));
    val.filter((d) => breakYear.has(d.state)).append("tspan").attr("x", labX).attr("dy", 15).attr("font-size", 12).attr("font-weight", 400).style("fill", "#4a4a68").text((d) => `series break ${breakYear.get(d.state)}`);
    tipOn(dots, (d) => `<b>${d.state}, 2021</b><br>${d.rate_per_100k.toFixed(1)} cases per 100,000<br>${fmt(d.hospitalisations)} cases, population ${fmt(d.population)}<br>` + (breakYear.has(d.state)
      ? `Series break (${breakYear.get(d.state)}): counting rules changed, so not comparable with other states or with 2011`
      : `2011: ${r11(d.state)?.rate_per_100k == null ? "n/a" : r11(d.state).rate_per_100k.toFixed(1)} (same counting rules)`));
    dots.attr("aria-label", (d) => `${d.state}: ${d.rate_per_100k.toFixed(1)} cases per 100,000 in 2021${breakYear.has(d.state) ? `, series break ${breakYear.get(d.state)}, not comparable` : ""}`);
  }

  // ---------- (ii) draw: indexed lines (Major Cities, Regional, Remote) + a small grey strip for Missing ----------
  // The three classes sit within about 90-125 on the index, while Missing swings from 100 to 214: on one axis it would squash the other lines flat. So Missing keeps its own
  // grey strip below, on its own scale of raw cases and with the same years; the main panel then uses a tight axis around the three classes (line chart, 2011 = 100 stays marked).
  function drawRemote() {
    if (!f2) return;
    const W = f2.box.clientWidth || 300, narrow = W < 520, MAIN = 280, GAP = 50, STRIP = 70, H = 22 + MAIN + GAP + STRIP + 34;
    const s = svgIn(f2.box, H, { t: 22, r: narrow ? 96 : 150, b: 34, l: 50 }, `Line chart of national hospital cases by remoteness of the patient's home, indexed to ${y0} = 100: ${SER.slice(0, 3).map((q) => `${q.k} ${Math.round(q.pts[q.pts.length - 1].idx)} in ${y1}`).join(", ")}; below it a grey strip of the Missing class (home area not recorded) in cases, ${fmt(missing.pts[0].n)} in ${y0} and ${fmt(missing.pts[missing.pts.length - 1].n)} in ${y1}. Counts, not risk.`);
    const g = s.g, main = SER.slice(0, 3), all = main.flatMap((q) => q.pts.map((p) => p.idx)).filter((v) => v != null);
    const lo = Math.floor(d3.min([...all, 100]) / 10) * 10, hi2 = Math.ceil(d3.max([...all, 100]) / 10) * 10, x = d3.scalePoint(years, [0, s.w]).padding(0.1), y = d3.scaleLinear([lo, hi2], [MAIN, 0]);
    const sTop = MAIN + GAP, sMax = Math.ceil(d3.max(missing.pts, (p) => p.n ?? 0) / 400) * 400, ys = d3.scaleLinear([0, sMax], [sTop + STRIP, sTop]);
    const yearLabels = (yy0) => years.filter((yy, i) => (narrow ? i % 2 === 0 : true) || yy === y1).forEach((yy) => g.append("text").attr("x", x(yy)).attr("y", yy0).attr("text-anchor", "middle").attr("font-size", 12).style("fill", C.ink).text(narrow ? String(yy).slice(2) : yy));
    // main panel
    d3.range(lo, hi2 + 1, 10).forEach((t) => { g.append("line").attr("x1", 0).attr("x2", s.w).attr("y1", y(t)).attr("y2", y(t)).attr("stroke", t === 100 ? C.ink : "#dcdce8").attr("stroke-width", t === 100 ? 2 : 1).attr("stroke-dasharray", t === 100 ? "5 3" : null); g.append("text").attr("x", -8).attr("y", y(t) + 4).attr("text-anchor", "end").attr("font-size", 12).attr("font-weight", t === 100 ? 700 : 400).style("fill", C.ink).text(t); });
    yearLabels(MAIN + 18);
    s.svg.append("text").attr("x", 4).attr("y", 14).attr("font-size", 12).style("fill", C.ink).text(`Cases, index (${y0} = 100); dashed line = ${y0} level`);
    // strip: Missing, its own grey class, raw cases on its own scale
    [0, sMax / 2, sMax].forEach((t) => { g.append("line").attr("x1", 0).attr("x2", s.w).attr("y1", ys(t)).attr("y2", ys(t)).attr("stroke", "#dcdce8"); g.append("text").attr("x", -8).attr("y", ys(t) + 4).attr("text-anchor", "end").attr("font-size", 12).style("fill", "#5f5f5f").text(fmt(t)); });
    g.append("text").attr("x", 0).attr("y", sTop - 10).attr("font-size", 12).attr("font-weight", 700).style("fill", "#5f5f5f").text(narrow ? "Missing home area: cases (own scale)" : "Missing (home area not recorded): cases, on its own scale");
    yearLabels(sTop + STRIP + 18);
    const line = (q, f) => g.append("path").datum(q.pts).attr("fill", "none").attr("stroke", q.col).attr("stroke-width", q.w).attr("stroke-dasharray", q.dash).attr("stroke-linecap", "round").attr("stroke-linejoin", "round").attr("d", d3.line().defined((p) => p.n != null).x((p) => x(p.y)).y(f)); // a missing year leaves a gap, never a zero
    main.forEach((q) => line(q, (p) => y(p.idx)));
    line(missing, (p) => ys(p.n));
    const pts = SER.flatMap((q) => q.pts.filter((p) => p.idx != null).map((p) => ({ ...p, q })));
    const py = (p) => (p.k === "Missing" ? ys(p.n) : y(p.idx));
    const marks = g.selectAll("path.rm-pt").data(pts).join("path").attr("class", "rm-pt").attr("transform", (p) => `translate(${x(p.y)},${py(p)})`).attr("d", (p) => d3.symbol(p.q.sym, 70)()).attr("fill", (p) => p.q.fill).attr("stroke", (p) => p.q.col).attr("stroke-width", 2);
    tipOn(marks, (p) => `<b>${p.k}, ${p.y}</b><br>${fmt(p.n)} cases (index ${p.idx.toFixed(1)})<br>${y0}: ${fmt(p.n0)} cases` + (p.k === "Remote" ? "<br>Small base: read with care" : p.k === "Missing" ? "<br>Home area not recorded (own grey class)" : "") + "<br>Counts, not risk");
    // direct end labels, pushed apart so they never overlap
    const lab = (q) => { const last = q.pts[q.pts.length - 1]; return `${narrow ? q.short : q.k} ${Math.round(last.idx)}${q.k === "Remote" ? "*" : ""}`; };
    spread(main.map((q) => ({ y: y(q.pts[q.pts.length - 1].idx), q })), 17, 6, MAIN).forEach((e) => g.append("text").attr("x", s.w + 10).attr("y", e.y + 4).attr("font-size", 13).attr("font-weight", 700).style("fill", C.ink).text(lab(e.q)));
    g.append("text").attr("x", s.w + 10).attr("y", ys(missing.pts[missing.pts.length - 1].n) + 4).attr("font-size", 13).attr("font-weight", 700).style("fill", "#5f5f5f").text(`${narrow ? "Missing" : "Missing"} ${fmt(missing.pts[missing.pts.length - 1].n)}`);
    g.append("text").attr("x", s.w + 10).attr("y", MAIN - 2).attr("font-size", 12).style("fill", "#4a4a68").text("* small base");
  }

  // ---------- tables ----------
  if (f1) addTable(f1, ["State", "Cases per 100,000, 2021", "Cases 2021", "Population 2021", "Rate 2011", "Counting"], rows21.map((d) => [d.state, d.rate_per_100k.toFixed(1), fmt(d.hospitalisations), fmt(d.population), breakYear.has(d.state) ? "not comparable" : r11(d.state)?.rate_per_100k == null ? "n/a" : r11(d.state).rate_per_100k.toFixed(1), breakYear.has(d.state) ? `series break ${breakYear.get(d.state)}` : "consistent 2011-2021"]));
  if (f2) addTable(f2, ["Year", "Major Cities (index)", "Regional (index)", "Remote (index)", "Missing (index)", "Total = national"], years.map((yy) => [yy, ...SER.map((q) => { const p = q.pts.find((z) => z.y === yy); return p.n == null ? "n/a" : `${fmt(p.n)} (${p.idx.toFixed(0)})`; }), fmt(d3.sum(SER, (q) => q.pts.find((z) => z.y === yy).n ?? 0))]));

  // ---------- legend of the lollipop chart: OUTSIDE the plot ----------
  if (f1) {
    const sw = (inner) => `<svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true">${inner}</svg>`;
    f1.ctl.append("ul").attr("class", "hk-legend").attr("aria-label", "Legend").html(
      `<li>${sw(`<circle cx="11" cy="9" r="7" fill="${C.ink}" stroke="${C.ink}" stroke-width="2"/>`)}<span>Counting rules unchanged 2011–2021</span></li>` +
      `<li>${sw(`<defs><pattern id="where-hatch-leg" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><line x1="0" y1="0" x2="0" y2="5" stroke="${C.ink}" stroke-width="2"/></pattern></defs><circle cx="11" cy="9" r="7" fill="url(#where-hatch-leg)" stroke="${C.ink}" stroke-width="2.5"/>`)}<span>Open, hatched: series break, do not compare</span></li>` +
      `<li>${sw(`<path d="M11 2 L18 9 L11 16 L4 9 Z" fill="#b9b9c9" stroke="${C.ink}" stroke-width="1.2"/>`)}<span>2011 rate (only where counting did not change)</span></li>`);
  }

  const drawAll = () => { drawStates(); drawRemote(); };
  drawAll();
  let lastW = host.clientWidth, timer;
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (host.clientWidth === lastW) return; lastW = host.clientWidth; clearTimeout(timer); timer = setTimeout(drawAll, 150); }) : null;
  ro?.observe(host);
  return { destroy() { ro?.disconnect(); clearTimeout(timer); } };
}
