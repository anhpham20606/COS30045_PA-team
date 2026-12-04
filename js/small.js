/* small.js | Chapter SMALLER GROUPS (#/c/small), v20 part 3: the ONE small chart above the tabs. National hospital cases of the three small road-user groups (vans and utes,
   heavy transport, buses) indexed to 2011 = 100, regrouped from national_year_roaduser_share.csv with group() (js/config.js). Colours are the road-user colours (COL);
   bus yellow is drawn as an ink line with a yellow marker, exactly like inkOf() in js/roaduser.js. The open group is drawn thicker. Exact counts are in the end labels, the
   tooltip and the data table, because these groups are small (the page says: read exact counts, not percentages).
   Series breaks: Victoria 2012 and NSW 2017 are marked (national counts are affected by them). A11Y: one Tab stop (arrow keys), Esc closes the tooltip, "View data table",
   chart text >= 12 px, markers differ by SHAPE as well as colour, redrawn at the real width, no animation.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 chart and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js (prompt P25). */
import { C, COL, ROADUSERS, SMALL, group } from "./config.js";
import { fmt, pct, makeFig, svgIn, tipOn, addTable } from "./utils.js";
import { spread } from "./when.js";

const inkOf = (k) => (COL[k] === C.yellow ? C.ink : COL[k]); // same rule as js/roaduser.js: a yellow line is unreadable on white, so the line is ink and the marker keeps the colour
const SYM = [d3.symbolCircle, d3.symbolSquare, d3.symbolTriangle];

export function smallChart(host, D, selSlug) {
  if (!host) return { destroy() {} };
  host.innerHTML = "";
  const years = [...new Set(D.share.map((d) => d.year))].sort((a, b) => a - b), y0 = years[0], y1 = years[years.length - 1];
  const ser = SMALL.map((slug, i) => {
    const ru = ROADUSERS.find((r) => r.slug === slug);
    const n = (y) => d3.sum(D.share.filter((d) => d.year === y && group(d.road_user) === ru.key), (d) => d.hospitalisations);
    const pts = years.map((y) => ({ y, n: n(y), n0: n(y0), idx: n(y0) ? (n(y) / n(y0)) * 100 : null, ru }));
    return { slug, ru, pts, sym: SYM[i], sel: slug === selSlug, chg: pts[0].n ? (pts[pts.length - 1].n / pts[0].n - 1) * 100 : null };
  });
  const fig = makeFig(host, {
    title: `Since ${y0}: ${ser.map((s) => `${s.ru.short.toLowerCase()} ${pct(s.chg)}`).join(", ")}`,
    sub: `Cases indexed to ${y0} = 100 for the three smaller road-user groups (national counts). NSW changed how it counts in 2017, which lowers recorded cases from then on. The open group is drawn thicker.`,
    src: "Source: BITRE (2023b), national road-user table, regrouped into the chapter groups.",
  });

  function draw() {
    const W = fig.box.clientWidth || 300, narrow = W < 520;
    const s = svgIn(fig.box, 240, { t: 22, r: narrow ? 104 : 168, b: 30, l: 50 }, `Line chart of national hospital cases indexed to ${y0} = 100: ${ser.map((q) => `${q.ru.short} ${Math.round(q.pts[q.pts.length - 1].idx)} in ${y1}, ${fmt(q.pts[0].n)} to ${fmt(q.pts[q.pts.length - 1].n)} cases`).join("; ")}.`);
    const g = s.g, all = ser.flatMap((q) => q.pts.map((p) => p.idx)).filter((v) => v != null);
    const lo = Math.floor(d3.min([...all, 100]) / 10) * 10, hi = Math.ceil(d3.max([...all, 100]) / 10) * 10, x = d3.scalePoint(years, [0, s.w]).padding(0.1), y = d3.scaleLinear([lo, hi], [s.h, 0]);
    d3.range(lo, hi + 1, 10).forEach((t) => { g.append("line").attr("x1", 0).attr("x2", s.w).attr("y1", y(t)).attr("y2", y(t)).attr("stroke", t === 100 ? C.ink : "#dcdce8").attr("stroke-width", t === 100 ? 2 : 1).attr("stroke-dasharray", t === 100 ? "5 3" : null); g.append("text").attr("x", -8).attr("y", y(t) + 4).attr("text-anchor", "end").attr("font-size", 12).attr("font-weight", t === 100 ? 700 : 400).style("fill", C.ink).text(t); });
    years.filter((yy, i) => (narrow ? i % 2 === 0 : true) || yy === y1).forEach((yy) => g.append("text").attr("x", x(yy)).attr("y", s.h + 20).attr("text-anchor", "middle").attr("font-size", 12).style("fill", C.ink).text(narrow ? String(yy).slice(2) : yy));
    s.svg.append("text").attr("x", 4).attr("y", 14).attr("font-size", 12).style("fill", C.ink).text(`Cases, index (${y0} = 100); dashed line = ${y0} level`);
    // series breaks (Victoria 2012, NSW 2017)
    [[2012, "Vic 2012"], [2017, "NSW 2017"]].forEach(([yr, lab]) => { if (x(yr) == null) return; g.append("line").attr("x1", x(yr)).attr("x2", x(yr)).attr("y1", 0).attr("y2", s.h).attr("stroke", C.grey).attr("stroke-dasharray", "3 3"); if (!narrow) g.append("text").attr("x", x(yr) + 4).attr("y", 11).attr("font-size", 12).style("fill", "#4a4a68").text(lab); });
    // the open group is drawn last (on top) and thicker
    [...ser].sort((a, b) => a.sel - b.sel).forEach((q) => g.append("path").datum(q.pts).attr("fill", "none").attr("stroke", inkOf(q.ru.key)).attr("stroke-width", q.sel ? 4.5 : 2.5).attr("stroke-linejoin", "round").attr("d", d3.line().defined((p) => p.idx != null).x((p) => x(p.y)).y((p) => y(p.idx)))); // a missing year leaves a gap, never a zero
    const pts = ser.flatMap((q) => q.pts.filter((p) => p.idx != null).map((p) => ({ ...p, q })));
    const marks = g.selectAll("path.sm-pt").data(pts).join("path").attr("class", "sm-pt").attr("transform", (p) => `translate(${x(p.y)},${y(p.idx)})`).attr("d", (p) => d3.symbol(p.q.sym, p.q.sel ? 90 : 55)()).attr("fill", (p) => COL[p.q.ru.key]).attr("stroke", (p) => inkOf(p.q.ru.key)).attr("stroke-width", (p) => (p.q.sel ? 2.5 : 1.5));
    tipOn(marks, (p) => `<b>${p.q.ru.short}, ${p.y}</b><br>${fmt(p.n)} cases (index ${p.idx.toFixed(1)})<br>${y0}: ${fmt(p.n0)} cases<br>Small group: read exact counts, not percentages`);
    marks.attr("aria-label", (p) => `${p.q.ru.short}, ${p.y}: ${fmt(p.n)} cases, index ${p.idx.toFixed(0)}`);
    // direct end labels with the exact counts, pushed apart so they never overlap
    spread(ser.map((q) => ({ y: y(q.pts[q.pts.length - 1].idx), q })), 34, 8, s.h - 10).forEach((e) => {
      const last = e.q.pts[e.q.pts.length - 1], t = g.append("text").attr("x", s.w + 12).attr("y", e.y).attr("font-size", 13).attr("font-weight", 700).style("fill", C.ink);
      t.append("tspan").attr("x", s.w + 12).text(`${narrow ? e.q.ru.short.split(" ")[0] : e.q.ru.short} ${Math.round(last.idx)}`).style("text-decoration", e.q.sel ? "underline" : null);
      t.append("tspan").attr("x", s.w + 12).attr("dy", 15).attr("font-size", 12).attr("font-weight", 400).text(`${fmt(e.q.pts[0].n)} → ${fmt(last.n)}`);
    });
  }

  addTable(fig, ["Year", ...ser.map((q) => `${q.ru.short} (cases, index)`)], years.map((yy) => [yy, ...ser.map((q) => { const p = q.pts.find((z) => z.y === yy); return p.n == null ? "n/a" : `${fmt(p.n)} (${p.idx.toFixed(0)})`; })]));
  draw();
  let lastW = host.clientWidth, timer;
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (host.clientWidth === lastW) return; lastW = host.clientWidth; clearTimeout(timer); timer = setTimeout(draw, 150); }) : null;
  ro?.observe(host);
  return { destroy() { ro?.disconnect(); clearTimeout(timer); } };
}
