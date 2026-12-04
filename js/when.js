/* when.js | Chapter WHEN (#/c/when), v20 part 2B. Three linked views of the national monthly hospital cases, replacing the overlapping 2019 / 2020 / 2021 lines:
   (i)   month heatmap, year x month 2011-2021, sequential BLUE ramp (light to dark, d3.interpolateBlues; the team chose blue instead of grey in the last revision), the lowest month and Jul-Oct 2021 outlined in violet ("look here");
   (ii)  line of % change against the SAME MONTH OF 2019 for 2020 and 2021 only (fixed y-axis, zero line, direct end labels that never overlap);
   (iii) diverging bars: annual change 2020 vs 2019 by road user (national_year_roaduser_share.csv regrouped with group(), road-user colours, sorted by change).
   Linked = pointing at (or focusing) a month in (i) or (ii) marks that month in both. All numbers are computed from the CSV files; counts are national hospital cases,
   not people and not rates. Wording never claims a cause: the data has no travel or exposure measure.
   A11Y: every mark is keyboard reachable (one Tab stop per chart, arrow keys inside, Esc closes the tooltip and clears the month), each chart has "View data table",
   chart text is >= 12 px, SVGs are redrawn at the real width (no shrinking text), no animation.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js (prompt P22). */
import { C, COL, group } from "./config.js";
import { fmt, pct, makeFig, svgIn, tipOn, addTable, showTip, hideTip } from "./utils.js";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const Y_MIN = -40, Y_MAX = 15; // fixed y-axis of the % change chart (the data stays inside it: -32.4 % to +8.0 %, checked in tests/check_numbers.py)
const pc1 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%"; // one decimal, for tooltips and tables
const lum = (hex) => { const c = d3.rgb(hex); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const textOn = (bg) => (contrast(bg, "#ffffff") >= contrast(bg, "#000000") ? "#ffffff" : "#000000"); // the better of white and black on a blue cell: always >= 4.5:1 (pure black, not ink, so the worst grey still passes)

// push labels apart so they never overlap (items: {y}); keeps them inside [lo, hi]
export function spread(items, gap, lo, hi) {
  items.sort((a, b) => a.y - b.y);
  items.forEach((it, i) => { it.y = Math.max(lo, it.y); if (i && it.y - items[i - 1].y < gap) it.y = items[i - 1].y + gap; });
  const over = items[items.length - 1].y - hi;
  if (over > 0) items.forEach((it) => (it.y -= over));
  return items;
}

export function whenCharts(D, host) {
  if (!host || !D.monthly.length) return { destroy() {} };
  // ---------- data (all from the CSV files) ----------
  const val = (y, m) => D.monthly.find((d) => d.year === y && d.month_num === m)?.hospitalisations ?? null; // null = missing, never 0
  const years = [...new Set(D.monthly.map((d) => d.year))].sort((a, b) => a - b), months = d3.range(1, 13);
  const cells = years.flatMap((y) => months.map((m) => ({ y, m, v: val(y, m) })));
  const vals = cells.map((c) => c.v).filter((v) => v != null), vmin = d3.min(vals), vmax = d3.max(vals);
  const low = cells.find((c) => c.v === vmin); // the lowest month of the whole period (April 2020 in this data)
  const chg = (y, m) => (val(y, m) != null && val(2019, m) ? (val(y, m) / val(2019, m) - 1) * 100 : null); // % change vs the same month of 2019
  const lowChg = chg(low.y, low.m), lowTxt = `${MON[low.m - 1]} ${low.y}: ${fmt(low.v)} cases (${pct(lowChg)} vs ${MON[low.m - 1]} 2019)`;
  const autumn = [7, 8, 9, 10].map((m) => val(2021, m)); // Jul-Oct 2021
  const autumnTxt = `Jul–Oct 2021 also lower (${autumn.map(fmt).join(" / ")})`;
  const first = years[0], last = years[years.length - 1];
  // road-user annual change 2020 vs 2019 (national_year_roaduser_share.csv regrouped with group() into the chapter groups)
  const roll = d3.rollup(D.share.filter((d) => d.year === 2019 || d.year === 2020), (v) => d3.sum(v, (d) => d.hospitalisations), (d) => group(d.road_user), (d) => d.year);
  const ru = [...roll].map(([k, m]) => ({ k, a: m.get(2019) || 0, b: m.get(2020) || 0 })).filter((r) => r.a > 0).map((r) => ({ ...r, chg: (r.b / r.a - 1) * 100 })).sort((p, q) => q.chg - p.chg);
  const tot19 = d3.sum(ru, (r) => r.a), tot20 = d3.sum(ru, (r) => r.b), totChg = (tot20 / tot19 - 1) * 100;

  // ---------- shared month cursor (the link between the views) ----------
  let selMonth = null;
  const redrawCursor = []; // functions registered by the views
  const setMonth = (m) => { selMonth = m; redrawCursor.forEach((f) => f()); };

  // ---------- figure cards ----------
  host.innerHTML = "";
  const f1 = makeFig(host, { title: `${MON[low.m - 1]} ${low.y} is the lowest month in ${first}–${last}: ${fmt(low.v)} cases`, sub: "National hospital cases per month (counts of hospital cases, not people, not rates). The dip coincides with the first COVID-19 lockdowns. The data has no travel or exposure measure, so it cannot show why.", src: "Source: BITRE (2023b), national monthly table. Counts are national." });
  const f2 = makeFig(host, { title: "2020 and 2021 against the same month of 2019", sub: "Percent change in monthly hospital cases. 0% = the same as that month in 2019. National counts.", src: "Source: BITRE (2023b), national monthly table." });
  const f3 = makeFig(host, { title: `Annual cases, 2020 vs 2019: all road users ${pct(totChg)}; ${ru[0].k} ${pct(ru[0].chg)}, ${ru[ru.length - 1].k} ${pct(ru[ru.length - 1].chg)}`, sub: "National hospital cases by road user, 2020 against 2019, sorted by change. Small groups move by a few dozen cases, so read the counts beside each name. The data has no road-user breakdown by month.", src: "Source: BITRE (2023b), national road-user table, regrouped into the chapter groups." });

  // legend of the heatmap ramp: OUTSIDE the plot (in the controls row of the card)
  const ramp = d3.scaleSequential((t) => d3.interpolateBlues(0.08 + 0.82 * t)).domain([vmin, vmax]);
  const stops = d3.range(0, 1.01, 0.125).map((t) => ramp(vmin + t * (vmax - vmin))).join(",");
  f1.ctl.append("div").attr("class", "hm-legend").html(`<span>Fewer cases (${fmt(vmin)})</span><span class="hm-ramp" role="img" aria-label="Blue ramp from ${fmt(vmin)} cases (light) to ${fmt(vmax)} cases (dark)" style="background:linear-gradient(90deg,${stops})"></span><span>More cases (${fmt(vmax)})</span>`);
  const readout = f2.ctl.append("p").attr("class", "ln-read").attr("aria-hidden", "true"); // visual readout of the selected month (the tooltip and the table carry the same numbers)
  const hmNotes = f1.f.insert("ul", "figcaption").attr("class", "hm-notes"); // annotations as a list on narrow screens
  f1.f.insert("p", "figcaption").attr("class", "sub hm-cap").text("Dashed lines mark counting changes (series breaks): Victoria from 2012 and NSW from 2017. They lower the recorded cases from then on, so compare rows before and after them with care.");

  // ---------- (i) month heatmap ----------
  function drawHeat() {
    const W = Math.max(260, f1.box.clientWidth || 300), wide = W >= 860, L = 44, T = 26, R = wide ? 250 : 6;
    const cw = (W - L - R) / 12, chH = Math.max(24, Math.min(34, cw * 0.6)), H = T + years.length * chH + 6;
    const s = svgIn(f1.box, H, { t: T, r: R, b: 6, l: L }, `Heatmap of national monthly hospital cases, ${first} to ${last}: rows are years, columns are months, darker is more cases. ${lowTxt}. ${autumnTxt}.`);
    const g = s.g, gx = (m) => (m - 1) * cw, gy = (y) => years.indexOf(y) * chH;
    months.forEach((m) => g.append("text").attr("x", gx(m) + cw / 2).attr("y", -9).attr("text-anchor", "middle").attr("font-size", 12).style("fill", C.ink).text(cw < 32 ? MON[m - 1][0] : MON[m - 1])); // narrow screens: one letter per month (full names are in the tooltip, labels and table)
    years.forEach((y) => g.append("text").attr("x", -6).attr("y", gy(y) + chH / 2 + 4).attr("text-anchor", "end").attr("font-size", 12).style("fill", C.ink).text(y));
    const cur = g.append("rect").attr("class", "hm-cursor").attr("y", -2).attr("height", years.length * chH + 4).attr("width", cw).attr("fill", "none").attr("stroke", C.acc).attr("stroke-width", 2).attr("pointer-events", "none").style("display", "none");
    const cellSel = g.selectAll("rect.hm-cell").data(cells).join("rect").attr("class", "hm-cell").attr("x", (d) => gx(d.m) + 1).attr("y", (d) => gy(d.y) + 1).attr("width", cw - 2).attr("height", chH - 2)
      .attr("fill", (d) => (d.v == null ? "#fff" : ramp(d.v))).attr("stroke", (d) => (d.v == null ? C.grey : "none")).attr("stroke-dasharray", "3 2");
    if (cw >= 44) g.selectAll("text.hm-val").data(cells.filter((d) => d.v != null)).join("text").attr("class", "hm-val").attr("x", (d) => gx(d.m) + cw / 2).attr("y", (d) => gy(d.y) + chH / 2 + 4).attr("text-anchor", "middle").attr("font-size", 12).style("fill", (d) => textOn(ramp(d.v))).attr("pointer-events", "none").text((d) => fmt(d.v)); // values only when the cell is big enough
    // series breaks (Victoria 2012, NSW 2017): dashed line above the first affected row
    [2012, 2017].forEach((y) => { if (years.includes(y)) g.append("line").attr("x1", 0).attr("x2", 12 * cw).attr("y1", gy(y)).attr("y2", gy(y)).attr("stroke", C.ink).attr("stroke-width", 1.5).attr("stroke-dasharray", "5 3").attr("pointer-events", "none"); });
    // violet outlines: the lowest month (solid) and Jul-Oct 2021 (dashed)
    // a white underlay (wider, no pointer events) keeps the violet outlines visible on the darker blue cells
    g.append("rect").attr("x", gx(low.m) - 1).attr("y", gy(low.y) - 1).attr("width", cw + 2).attr("height", chH + 2).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 7).attr("pointer-events", "none");
    g.append("rect").attr("x", gx(7) - 1).attr("y", gy(2021) - 1).attr("width", 4 * cw + 2).attr("height", chH + 2).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 6.5).attr("pointer-events", "none");
    g.append("rect").attr("class", "hm-mark hm-mark-low").attr("x", gx(low.m) - 1).attr("y", gy(low.y) - 1).attr("width", cw + 2).attr("height", chH + 2).attr("fill", "none").attr("stroke", C.acc).attr("stroke-width", 3.5).attr("pointer-events", "none");
    g.append("rect").attr("class", "hm-mark hm-mark-autumn").attr("x", gx(7) - 1).attr("y", gy(2021) - 1).attr("width", 4 * cw + 2).attr("height", chH + 2).attr("fill", "none").attr("stroke", C.acc).attr("stroke-width", 3).attr("stroke-dasharray", "7 4").attr("pointer-events", "none");
    // annotations: direct labels in the right margin on wide screens, a list under the chart on narrow ones
    hmNotes.selectAll("*").remove();
    const notes = [{ y: low.y, lines: [`${MON[low.m - 1]} ${low.y}: ${fmt(low.v)} cases`, `(${pct(lowChg)} vs ${MON[low.m - 1]} 2019)`], dash: null, text: lowTxt }, { y: 2021, lines: ["Jul–Oct 2021 also lower", `(${autumn.map(fmt).join(" / ")})`], dash: "7 4", text: autumnTxt }];
    if (wide) {
      const tx = 12 * cw + 18;
      spread(notes.map((n) => (n.row = { y: gy(n.y) + chH / 2 })), 40, 6, years.length * chH - 36);
      notes.forEach((n) => { const t = g.append("text").attr("x", tx).attr("y", n.row.y - 2).attr("font-size", 12).attr("font-weight", 700).style("fill", C.acc); n.lines.forEach((ln, i) => t.append("tspan").attr("x", tx).attr("dy", i ? 15 : 0).text(ln)); g.append("rect").attr("x", tx - 14).attr("y", n.row.y - 12).attr("width", 9).attr("height", 9).attr("fill", "none").attr("stroke", C.acc).attr("stroke-width", 2).attr("stroke-dasharray", n.dash); });
    } else notes.forEach((n) => hmNotes.append("li").html(`<span class="hm-sw" style="border-style:${n.dash ? "dashed" : "solid"}"></span> ${n.text}`));
    // cells: tooltip on hover / focus / tap, 2-D arrow-key navigation (Left/Right = month, Up/Down = year, Home/End = first/last month), Esc closes the tip
    const label = (d) => d.v == null ? `${MON[d.m - 1]} ${d.y}: n/a` : `${MON[d.m - 1]} ${d.y}: ${fmt(d.v)} cases` + ((d.y === 2020 || d.y === 2021) && chg(d.y, d.m) != null ? `, ${pc1(chg(d.y, d.m))} vs ${MON[d.m - 1]} 2019` : "");
    const nodes = cellSel.nodes(), idx = (d) => years.indexOf(d.y) * 12 + d.m - 1, startAt = idx(low);
    cellSel.attr("role", "img").attr("aria-label", label).attr("tabindex", (d) => (idx(d) === startAt ? 0 : -1))
      .on("mousemove focus click", (e, d) => { const r = e.type === "focus" ? e.target.getBoundingClientRect() : null; showTip(`<b>${MON[d.m - 1]} ${d.y}</b><br>${d.v == null ? "n/a" : fmt(d.v) + " cases"}${(d.y === 2020 || d.y === 2021) && chg(d.y, d.m) != null ? `<br>${pc1(chg(d.y, d.m))} vs ${MON[d.m - 1]} 2019` : ""}`, r ? r.left + r.width / 2 : e.clientX, r ? r.top : e.clientY); setMonth(d.m); })
      .on("mouseleave blur", () => { hideTip(); setMonth(null); })
      .on("keydown", (e, d) => {
        const i = idx(d), row = Math.floor(i / 12), step = { ArrowRight: i % 12 < 11 ? 1 : 0, ArrowLeft: i % 12 > 0 ? -1 : 0, ArrowDown: row < years.length - 1 ? 12 : 0, ArrowUp: row > 0 ? -12 : 0, Home: -(i % 12), End: 11 - (i % 12) }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        const nx = nodes[i + step]; if (!nx || nx === e.currentTarget) return;
        e.currentTarget.setAttribute("tabindex", -1); nx.setAttribute("tabindex", 0); nx.focus();
      });
    redrawCursor[0] = () => cur.style("display", selMonth ? null : "none").attr("x", selMonth ? gx(selMonth) : 0);
    redrawCursor[0]();
  }

  // ---------- (ii) % change vs the same month of 2019 ----------
  function drawLine() {
    const narrow = (f2.box.clientWidth || 300) < 520, s = svgIn(f2.box, 290, { t: 22, r: narrow ? 72 : 90, b: 30, l: narrow ? 46 : 52 }, "Line chart: monthly hospital cases in 2020 and 2021 as percent change against the same month of 2019. Dip in April 2020; 2021 is lower again from July to October.");
    const g = s.g, x = d3.scalePoint(months, [0, s.w]).padding(0.12), y = d3.scaleLinear([Y_MIN, Y_MAX], [s.h, 0]);
    const ticks = d3.range(Y_MIN, Y_MAX + 1, 10);
    ticks.forEach((t) => { g.append("line").attr("x1", 0).attr("x2", s.w).attr("y1", y(t)).attr("y2", y(t)).attr("stroke", t === 0 ? C.ink : "#dcdce8").attr("stroke-width", t === 0 ? 2.5 : 1); g.append("text").attr("x", -8).attr("y", y(t) + 4).attr("text-anchor", "end").attr("font-size", 12).attr("font-weight", t === 0 ? 700 : 400).style("fill", C.ink).text(t === 0 ? "0%" : (t > 0 ? "+" : "−") + Math.abs(t) + "%"); });
    months.forEach((m) => g.append("text").attr("x", x(m)).attr("y", s.h + 20).attr("text-anchor", "middle").attr("font-size", 12).style("fill", C.ink).text(narrow ? MON[m - 1][0] : MON[m - 1]));
    s.svg.append("text").attr("x", 4).attr("y", 14).attr("font-size", 12).style("fill", C.ink).text("% change vs the same month of 2019");
    const cur = g.append("line").attr("y1", 0).attr("y2", s.h).attr("stroke", C.acc).attr("stroke-width", 2).attr("stroke-dasharray", "4 3").attr("pointer-events", "none").style("display", "none");
    const series = [{ yr: 2020, col: C.ink, dash: null, w: 3.5 }, { yr: 2021, col: C.slate, dash: "7 4", w: 3 }].map((o) => ({ ...o, pts: months.map((m) => ({ m, yr: o.yr, c: chg(o.yr, m), v: val(o.yr, m), b: val(2019, m) })) }));
    series.forEach((o) => g.append("path").datum(o.pts).attr("fill", "none").attr("stroke", o.col).attr("stroke-width", o.w).attr("stroke-dasharray", o.dash).attr("stroke-linejoin", "round")
      .attr("d", d3.line().defined((d) => d.c != null).x((d) => x(d.m)).y((d) => y(d.c)))); // a missing month leaves a gap, never a zero
    const all = series.flatMap((o) => o.pts.filter((d) => d.c != null).map((d) => ({ ...d, col: o.col })));
    const dots = g.selectAll("circle.ln-pt").data(all).join("circle").attr("class", "ln-pt").attr("cx", (d) => x(d.m)).attr("cy", (d) => y(d.c)).attr("r", 4.5).attr("fill", (d) => (d.yr === 2020 ? C.ink : "#fff")).attr("stroke", (d) => d.col).attr("stroke-width", 2.5);
    tipOn(dots, (d) => `<b>${MON[d.m - 1]} ${d.yr}</b><br>${pc1(d.c)} vs ${MON[d.m - 1]} 2019<br>${fmt(d.v)} cases (${fmt(d.b)} in 2019)`);
    dots.on("mouseenter.link focus.link", (e, d) => setMonth(d.m)).on("mouseleave.link blur.link", () => setMonth(null));
    // the lowest point of 2020 gets its value directly (below the point, so it never touches the line)
    const mn = d3.least(series[0].pts.filter((d) => d.c != null), (d) => d.c);
    g.append("text").attr("x", x(mn.m)).attr("y", y(mn.c) + 22).attr("text-anchor", "middle").attr("font-size", 13).attr("font-weight", 700).style("fill", C.ink).text(pct(mn.c));
    // direct end labels (Dec), pushed apart so they never overlap, plus the zero line label
    const ends = spread([...series.map((o) => ({ y: y(o.pts[11].c), t: String(o.yr), col: o.col, w: 700 })), { y: y(0), t: "2019 level", col: "#4a4a68", w: 400 }], 16, 6, s.h);
    ends.forEach((e) => g.append("text").attr("x", s.w + 8).attr("y", e.y + 4).attr("font-size", narrow ? 12 : 13).attr("font-weight", e.w).style("fill", e.col).text(e.t));
    redrawCursor[1] = () => {
      cur.style("display", selMonth ? null : "none").attr("x1", selMonth ? x(selMonth) : 0).attr("x2", selMonth ? x(selMonth) : 0);
      dots.attr("r", (d) => (d.m === selMonth ? 7 : 4.5));
      readout.text(selMonth ? `${MON[selMonth - 1]}: ` + series.map((o) => { const p = o.pts[selMonth - 1]; return `${o.yr} ${p.c == null ? "n/a" : pc1(p.c)}`; }).join(", ") + " vs 2019" : "Point at a month here or in the heatmap to compare them.");
    };
    redrawCursor[1]();
  }

  // ---------- (iii) diverging bars: annual change by road user, 2020 vs 2019 ----------
  function drawBars() {
    const W = Math.max(260, f3.box.clientWidth || 300), nameW = W < 520 ? 124 : 160, valW = 58, rowH = 46, H = 18 + ru.length * rowH + 42;
    const s = svgIn(f3.box, H, { t: 18, r: valW, b: 42, l: nameW }, `Diverging bars: change in annual hospital cases, 2020 against 2019, by road user. ${ru.map((r) => `${r.k} ${pct(r.chg)}`).join("; ")}.`);
    const g = s.g, lo = Math.floor(d3.min([0, d3.min(ru, (r) => r.chg)]) / 10) * 10, hi = Math.ceil(d3.max([0, d3.max(ru, (r) => r.chg)]) / 10) * 10, x = d3.scaleLinear([lo, hi], [0, s.w]);
    const tickStep = s.w / ((hi - lo) / 10) < 46 ? 20 : 10; // fewer ticks on narrow screens so the labels never touch
    d3.range(lo, hi + 1, tickStep).forEach((t) => { g.append("line").attr("x1", x(t)).attr("x2", x(t)).attr("y1", 0).attr("y2", ru.length * rowH).attr("stroke", "#dcdce8"); g.append("text").attr("x", x(t)).attr("y", ru.length * rowH + 16).attr("text-anchor", "middle").attr("font-size", 12).style("fill", C.ink).text(t === 0 ? "0%" : (t > 0 ? "+" : "−") + Math.abs(t) + "%"); });
    s.svg.append("text").attr("x", nameW + s.w / 2).attr("y", H - 6).attr("text-anchor", "middle").attr("font-size", 12).style("fill", C.ink).text("Change in annual cases, 2020 vs 2019 (national)");
    const rows = g.selectAll("g.rb").data(ru).join("g").attr("class", "rb").attr("transform", (d, i) => `translate(0,${i * rowH})`);
    rows.append("text").attr("x", -10).attr("y", rowH / 2 - 3).attr("text-anchor", "end").attr("font-size", 14).attr("font-weight", 700).style("fill", C.ink).text((d) => d.k);
    rows.append("text").attr("x", -10).attr("y", rowH / 2 + 13).attr("text-anchor", "end").attr("font-size", 12).style("fill", "#4a4a68").text((d) => `${fmt(d.a)} → ${fmt(d.b)}`);
    const bars = rows.append("rect").attr("class", "rb-bar").attr("x", (d) => x(Math.min(0, d.chg))).attr("y", 8).attr("width", (d) => Math.abs(x(d.chg) - x(0))).attr("height", rowH - 16).attr("fill", (d) => COL[d.k] || C.grey).attr("stroke", C.ink).attr("stroke-width", 1.5);
    rows.append("text").attr("x", s.w + 10).attr("y", rowH / 2 + 5).attr("font-size", 14).attr("font-weight", 700).style("fill", C.ink).text((d) => pct(d.chg));
    g.append("line").attr("x1", x(0)).attr("x2", x(0)).attr("y1", -4).attr("y2", ru.length * rowH).attr("stroke", C.ink).attr("stroke-width", 2.5); // zero line on top
    tipOn(bars, (d) => `<b>${d.k}</b><br>${pc1(d.chg)} (${fmt(d.a)} in 2019, ${fmt(d.b)} in 2020)<br>${d.b - d.a > 0 ? "+" : "−"}${fmt(Math.abs(d.b - d.a))} cases`);
  }

  // ---------- tables (text alternative for each chart) ----------
  addTable(f1, ["Year", ...MON], years.map((y) => [y, ...months.map((m) => (val(y, m) == null ? "n/a" : fmt(val(y, m))))]));
  addTable(f2, ["Month", "2019 cases", "2020 cases", "2020 vs 2019", "2021 cases", "2021 vs 2019"], months.map((m) => [MON[m - 1], fmt(val(2019, m)), fmt(val(2020, m)), chg(2020, m) == null ? "n/a" : pc1(chg(2020, m)), fmt(val(2021, m)), chg(2021, m) == null ? "n/a" : pc1(chg(2021, m))]));
  addTable(f3, ["Road user", "2019 cases", "2020 cases", "Change"], [...ru.map((r) => [r.k, fmt(r.a), fmt(r.b), pc1(r.chg)]), ["All road users", fmt(tot19), fmt(tot20), pc1(totChg)]]);

  // ---------- draw, redraw when the width changes, Esc clears the month ----------
  const drawAll = () => { drawHeat(); drawLine(); drawBars(); };
  drawAll();
  let lastW = host.clientWidth, timer;
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (host.clientWidth === lastW) return; lastW = host.clientWidth; clearTimeout(timer); timer = setTimeout(drawAll, 150); }) : null;
  ro?.observe(host);
  const onKey = (e) => { if (e.key === "Escape") setMonth(null); }; // (utils.js already closes the tooltip on Esc)
  host.addEventListener("keydown", onKey);
  return { destroy() { ro?.disconnect(); clearTimeout(timer); host.removeEventListener("keydown", onKey); hideTip(); } };
}
