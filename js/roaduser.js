/* roaduser.js | The four linked charts of ONE chapter (one road user). v19: they are the nodes of the story map (js/storymap.js) and the controls moved to the
   fixed LINKED VIEW bar (js/linkedbar.js); the Action Plan (js/actions.js) can highlight a chart and a data point through controller.highlight().
   Four charts, all LINKED like a dashboard:
     1. Trend         : cases per year, counting-rule changes marked (national file)
     2. Age and sex   : butterfly bars for the selected year, dashed outline = 2011 (national file)
     3. Where         : this road user's share of each state's cases in the selected year (state road-user file; composition only)
     4. First Nations : index 2011 = 100 vs non-Indigenous (First Nations road-user file; counts, not risk)
   LINKED VIEW (new): one shared state per chapter {year, age, sex, state}.
     - Year  : click a point in the trend or First Nations chart, drag the Year slider or press Play. Age, state and First Nations charts follow.
     - Age   : click an age row (butterfly). The row is highlighted and the trend chart draws that age group as a violet line.
     - Sex   : Female / Male buttons (or the Female / Male labels above the butterfly). The other side fades, the trend line follows.
     - State : click a state bar. The bar is highlighted and a chip shows the choice (the source has no state x age or state x year x sex table,
               so the state choice does not filter the other charts; each card says when a filter is not available to it).
     - Hover a year in the trend or First Nations chart to see the same year marked in both.
   Violet is the one "selected / look here" colour (see COLOUR RULES in config.js). Withheld small counts are never drawn as zero.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { C, COL, SEX_COL, GROUP_COL, AGES } from "./config.js";
import { fmt, pct, makeFig, addTable, svgIn, tipOn, announce, hideTip } from "./utils.js";
import { facts, stateShares, fnIndex, YEARS } from "./facts.js";

const SRC = "BITRE Hospitalised Injury Data 2011–2021";
const SEL = C.acc; // violet = the current selection
const inkOf = (k) => (COL[k] === C.yellow ? C.ink : COL[k]); // yellow (Bus) is unreadable as a line on white, so the line uses ink and the swatch keeps the colour
const boxH = (box) => Math.max(90, box.clientHeight || 200); // charts fill their card, whatever the window height
const tick = (g) => g.attr("class", "ax");
// "Look here" ring drawn by an Action Plan highlight (static thick dashed outline under reduced motion; blinks otherwise, see css/chapter.css .pulse)
const ring = (g, cx, cy, r) => g.append("circle").attr("class", "pulse").attr("cx", cx).attr("cy", cy).attr("r", r).attr("fill", "none").attr("stroke", SEL).attr("stroke-width", 3).attr("stroke-dasharray", "5 3").style("pointer-events", "none");
const halo = (t) => t.style("paint-order", "stroke").style("stroke", "#fff").style("stroke-width", 3);

// Card with the source and the data table on ONE footer row (saves height); the table opens as an overlay on the card
function card(parent, title, sub) {
  const fig = makeFig(parent, { title, sub, src: SRC });
  const foot = fig.f.append("div").attr("class", "foot");
  foot.node().appendChild(fig.f.select("figcaption").node());
  return fig;
}
// (Re)build the data table of a card after the selection changed; keeps it open if the reader had it open
function setTable(fig, head, rows) {
  const old = fig.f.select("details");
  const wasOpen = !old.empty() && old.property("open");
  old.remove();
  addTable(fig, head, rows);
  const det = fig.f.select("details");
  fig.f.select(".foot").node().appendChild(det.node());
  if (wasOpen) det.property("open", true);
}
// A11Y + interaction: a mark that can be selected is a button (Enter or Space selects it, same as a click)
function pickable(sel, label, onPick) {
  sel
    .style("cursor", "pointer")
    .attr("role", "button")
    .attr("aria-label", (d) => label(d) + ". Press Enter to select.")
    .on("click.pick", (e, d) => onPick(d))
    .on("keydown.pick", (e, d) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPick(d);
      }
    });
}

export function mountCharts(panels, D, ru, S, hooks = {}) {
  const F = facts(D, ru.key);
  const colour = inkOf(ru.key);
  const kpiList = hooks.kpis; // <ul> in the chapter header (optional)
  // S = shared state of the chapter {year, age, sex, state, hl}; owned by js/chapter.js so the fixed LINKED VIEW bar and the charts read the same object
  const li = (t) => `<li>${t}</li>`;
  const hasSel = () => S.age != null || S.sex !== "All";
  const selText = () => [S.age ? `ages ${S.age}` : "all ages", S.sex === "All" ? "women and men" : S.sex === "Female" ? "women" : "men"].join(", ");
  const at = (y) => F.series.find((d) => d.year === y);

  // ---------- the four cards (built once, redrawn when the selection changes) ----------
  const trend = card(panels, "", "");
  const ageCard = card(panels, "", "");
  const stateCard = card(panels, "", "");
  const fnCard = card(panels, "", "");
  [[trend, "trend"], [ageCard, "age"], [stateCard, "state"], [fnCard, "fn"]].forEach(([c, k]) => c.f.attr("data-chart", k).classed("node", true));
  const hovers = []; // functions that mark a hovered year in the trend and First Nations charts
  const hoverYear = (y) => hovers.forEach((f) => f(y));
  const rates = { trend: ["year", "age", "sex"], age: ["year", "age", "sex"], state: ["year", "state"], fn: ["year"] }; // filters each card responds to
  const naNote = (card) => {
    const active = [S.age && "age", S.sex !== "All" && "sex", S.state && "state"].filter(Boolean).filter((k) => !rates[card].includes(k));
    return active.length ? ` (${active.join(" and ")} not split here)` : "";
  };

  // ---------- 1. trend ----------
  function drawTrend() {
    const sel = hasSel() ? F.selSeries(S.age, S.sex) : null;
    const selAt = (y) => sel?.find((d) => d.year === y)?.n;
    const cur = at(S.year);
    trend.f.select("h3").text(sel ? `${fmt(selAt(S.year))} of ${fmt(cur.n)} cases in ${S.year}` : `${fmt(F.n11)} to ${fmt(F.n21)} cases (${pct(F.chg)})`);
    trend.f.select(".sub").text(sel ? `Violet = ${selText()}; faded = all. Click a year to link the charts.` : "Hospital cases per year. Dashed lines: counting-rule changes. Click a year to link the charts.");
    setTable(trend, ["Year", "Cases", "Share of all cases", ...(sel ? ["Selection: " + selText()] : [])], F.series.map((d) => [d.year, fmt(d.n), d.share.toFixed(1) + "%", ...(sel ? [fmt(selAt(d.year))] : [])]));

    const s = svgIn(trend.box, boxH(trend.box), { t: 24, r: 50, b: 24, l: 46 }, `Line chart of yearly hospital cases for ${ru.short}, 2011 to 2021. Selected year ${S.year}.`);
    const x = d3.scaleLinear([2011, 2021], [0, s.w]);
    const y = d3.scaleLinear([0, d3.max(F.series, (d) => d.n) * 1.1], [s.h, 0]).nice(4);
    s.g.append("g").call(tick).attr("transform", `translate(0,${s.h})`).call(d3.axisBottom(x).tickValues([2011, 2013, 2015, 2017, 2019, 2021]).tickFormat(d3.format("d")));
    s.g.append("g").call(tick).call(d3.axisLeft(y).ticks(4).tickFormat(d3.format(",")).tickSize(-s.w)).call((g) => g.selectAll(".tick line").attr("stroke", "#e4e1d6"));
    [[2012, "Vic"], [2017, "NSW"]].forEach(([yr, st]) => {
      s.g.append("line").attr("x1", x(yr)).attr("x2", x(yr)).attr("y1", -4).attr("y2", s.h).attr("stroke", C.ink).attr("stroke-dasharray", "4 3").attr("opacity", 0.55);
      s.g.append("text").attr("x", x(yr) + 4).attr("y", -9).attr("font-size", 12).attr("fill", C.ink).text(`${st} rule change`);
    });
    // selected year (solid violet) and hovered year (dashed violet)
    s.g.append("line").attr("class", "year-guide").attr("x1", x(S.year)).attr("x2", x(S.year)).attr("y1", 0).attr("y2", s.h).attr("stroke", SEL).attr("stroke-width", 2.5).attr("opacity", 0.85);
    const hg = s.g.append("line").attr("y1", 0).attr("y2", s.h).attr("stroke", SEL).attr("stroke-dasharray", "3 3").attr("stroke-width", 2).style("display", "none").style("pointer-events", "none");
    hovers.push((yr) => hg.style("display", yr == null ? "none" : null).attr("x1", x(yr ?? 2011)).attr("x2", x(yr ?? 2011)));

    s.g.append("path").datum(F.series).attr("fill", "none").attr("stroke", colour).attr("stroke-width", 3.5).attr("opacity", sel ? 0.4 : 1).attr("d", d3.line().x((d) => x(d.year)).y((d) => y(d.n)));
    if (sel) {
      s.g.append("path").datum(sel).attr("fill", "none").attr("stroke", SEL).attr("stroke-width", 3.5).attr("d", d3.line().x((d) => x(d.year)).y((d) => y(d.n)));
      s.g.selectAll("circle.sel").data(sel).join("circle").attr("class", "sel").attr("cx", (d) => x(d.year)).attr("cy", (d) => y(d.n)).attr("r", (d) => (d.year === S.year ? 6 : 3.5)).attr("fill", SEL).attr("stroke", "#fff").attr("stroke-width", 1.5).style("pointer-events", "none");
      halo(s.g.append("text").attr("x", x(2021) + 4).attr("y", y(selAt(2021)) + 16).attr("text-anchor", "end").attr("font-size", 13).attr("font-weight", 700).attr("fill", SEL).text(fmt(selAt(2021))));
    }
    const dots = s.g.selectAll("circle.pt").data(F.series).join("circle").attr("class", "pt").attr("cx", (d) => x(d.year)).attr("cy", (d) => y(d.n))
      .attr("r", (d) => (d.year === S.year ? 8 : 4.5)).attr("fill", (d) => (d.year === S.year ? SEL : "#fff")).attr("stroke", (d) => (d.year === S.year ? C.ink : colour)).attr("stroke-width", 2.5).attr("opacity", sel ? 0.7 : 1);
    const tipHtml = (d) => `<b>${d.year}</b><br>${fmt(d.n)} cases<br>${d.share.toFixed(1)}% of all cases` + (sel ? `<br><span style="color:#d9c9ff">Selection (${selText()}): ${fmt(selAt(d.year))}</span>` : "");
    pickable(dots, (d) => `${d.year}, ${fmt(d.n)} cases${sel ? `, selection ${fmt(selAt(d.year))}` : ""}`, (d) => setYear(d.year));
    tipOn(dots, tipHtml).on("mouseenter.link focus.link", (e, d) => hoverYear(d.year)).on("mouseleave.link blur.link", () => hoverYear(null));
    dots.attr("aria-pressed", (d) => d.year === S.year);
    if (S.hl?.chart === "trend") ring(s.g, x(S.year), y(cur.n), 15);
    const end = (d, dx, anchor, dy) => halo(s.g.append("text").attr("x", x(d.year) + dx).attr("y", y(d.n) + dy).attr("text-anchor", anchor).attr("font-size", 13).attr("font-weight", 700).attr("fill", C.ink).text(fmt(d.n)));
    if (!sel) { // with a selection the violet value replaces the end labels, so the chart stays uncluttered
      end(F.series[0], 2, "start", 20); // below the first point so it never touches the y-axis labels
      end(F.series[10], 4, "end", -9);
    }
    if (S.year !== 2011 && S.year !== 2021) end(cur, 0, "middle", -13); // value of the selected year
  }

  // ---------- 2. age and sex ----------
  function drawAge() {
    const rows = F.ageRowsAt(S.year);
    const tot = (k) => d3.sum(rows, (r) => r[k]);
    const male = Math.round((tot("my") / (tot("my") + tot("fy"))) * 100);
    const top = rows.reduce((m, r) => (r.my + r.fy > m.my + m.fy ? r : m), rows[0]).age;
    ageCard.f.select("h3").text(`${S.year}: ${male}% male; ages ${top} largest`);
    ageCard.f.select(".sub").text(`Cases by age and sex.${S.year === 2011 ? "" : " Dashed outline = 2011."} Bands differ in width, so bar length is not risk. Click a row.` + naNote("age"));
    setTable(ageCard, ["Age", `Female ${S.year}`, `Male ${S.year}`, "Female 2011", "Male 2011"], rows.map((r) => [r.age, fmt(r.fy), fmt(r.my), fmt(r.f11), fmt(r.m11)]));

    const s = svgIn(ageCard.box, boxH(ageCard.box), { t: 18, r: 34, b: 4, l: 34 }, `Butterfly chart of ${S.year} cases by age group and sex for ${ru.short}`);
    const gap = 44, hw = (s.w - gap) / 2, cx = s.w / 2;
    const max = d3.max(rows, (r) => Math.max(r.fy, r.my, r.f11, r.m11)) || 1;
    const labW = Math.ceil(fmt(max).length * 7.4) + 6; // v20: room for the value label of the longest bar (12 px digits), so labels never touch the card edge
    const xr = d3.scaleLinear([0, max], [0, hw - labW]);
    const y = d3.scaleBand(AGES, [0, s.h]).padding(0.18);
    const bh = y.bandwidth();
    // Female / Male headers double as sex filters (mouse shortcut; keyboard users have the Female / Male buttons above)
    const head = (label, x, anchor) => s.g.append("text").attr("x", x).attr("y", -6).attr("text-anchor", anchor).attr("font-size", 12).attr("font-weight", 700).attr("aria-hidden", "true")
      .style("cursor", "pointer").style("text-decoration", S.sex === label ? "underline" : "none").attr("fill", S.sex === label ? SEL : C.ink).text(label).on("click", () => setSex(S.sex === label ? "All" : label));
    head("Female", cx - gap / 2, "end");
    head("Male", cx + gap / 2, "start");
    const rowOp = (r) => (S.age == null || S.age === r.age ? 1 : 0.28);
    const fOp = (r) => rowOp(r) * (S.sex === "Male" ? 0.25 : 1);
    const mOp = (r) => rowOp(r) * (S.sex === "Female" ? 0.25 : 1);
    const row = s.g.selectAll("g.r").data(rows).join("g").attr("class", "r").attr("transform", (r) => `translate(0,${y(r.age)})`);
    row.filter((r) => S.age === r.age).append("rect").attr("x", -30).attr("y", -3).attr("width", s.w + 60).attr("height", bh + 6).attr("class", S.hl?.chart === "age" ? "pulse" : null).attr("fill", "#ede7f6").attr("stroke", SEL).attr("stroke-width", 2.5); // highlighted band behind the chosen row
    if (S.year !== 2011) { // 2011 outlines first (behind), then the bars of the selected year
      row.append("rect").attr("x", (r) => cx - gap / 2 - xr(r.f11)).attr("width", (r) => xr(r.f11)).attr("height", bh).attr("fill", "none").attr("stroke", C.ink).attr("stroke-dasharray", "3 2").attr("stroke-width", 1.5).attr("opacity", fOp);
      row.append("rect").attr("x", cx + gap / 2).attr("width", (r) => xr(r.m11)).attr("height", bh).attr("fill", "none").attr("stroke", C.ink).attr("stroke-dasharray", "3 2").attr("stroke-width", 1.5).attr("opacity", mOp);
    }
    row.append("rect").attr("x", (r) => cx - gap / 2 - xr(r.fy)).attr("width", (r) => xr(r.fy)).attr("height", bh).attr("fill", SEX_COL.Female).attr("stroke", C.ink).attr("stroke-width", 1).attr("opacity", fOp);
    row.append("rect").attr("x", cx + gap / 2).attr("width", (r) => xr(r.my)).attr("height", bh).attr("fill", SEX_COL.Male).attr("opacity", mOp);
    row.append("text").attr("x", cx).attr("y", bh / 2).attr("dy", "0.35em").attr("text-anchor", "middle").attr("font-size", 12).attr("font-weight", 700).attr("opacity", rowOp).text((r) => r.age);
    const keepBase = (r, a, b) => xr(Math.max(a, S.year === 2011 ? 0 : b));
    row.append("text").attr("x", (r) => cx - gap / 2 - keepBase(r, r.fy, r.f11) - 3).attr("y", bh / 2).attr("dy", "0.35em").attr("text-anchor", "end").attr("font-size", 12).attr("opacity", fOp).text((r) => fmt(r.fy));
    row.append("text").attr("x", (r) => cx + gap / 2 + keepBase(r, r.my, r.m11) + 3).attr("y", bh / 2).attr("dy", "0.35em").attr("font-size", 12).attr("opacity", mOp).text((r) => fmt(r.my));
    const hit = row.append("rect").attr("width", s.w).attr("height", bh).attr("fill", "transparent");
    pickable(hit, (r) => `Ages ${r.age}, female ${fmt(r.fy)}, male ${fmt(r.my)}`, (r) => setAge(S.age === r.age ? null : r.age));
    tipOn(hit, (r) => `<b>Ages ${r.age}, ${S.year}</b><br>Female: ${fmt(r.fy)} (2011: ${fmt(r.f11)})<br>Male: ${fmt(r.my)} (2011: ${fmt(r.m11)})`);
    hit.attr("aria-pressed", (r) => S.age === r.age);
  }

  // ---------- 3. where (share of each state's cases in the selected year) ----------
  function drawState() {
    const shares = stateShares(D, ru.key, S.year);
    const order = [...shares].sort((a, b) => (b.share ?? -1) - (a.share ?? -1));
    const auShare = at(S.year).share;
    stateCard.f.select("h3").text(`Where: share of each state's cases, ${S.year}`);
    stateCard.f.select(".sub").text(`${ru.short} as a share of all road-user cases in the state. Dashed line = Australia. Click a bar.` + naNote("state"));
    setTable(stateCard, ["State", "Share of state cases", "Note"], order.map((d) => [d.state, d.share == null ? "withheld" : d.share.toFixed(1) + "%", d.status === "atleast" ? "at least (one half-year withheld)" : d.status === "withheld" ? "withheld by the source" : ""]));

    const s = svgIn(stateCard.box, boxH(stateCard.box), { t: 20, r: 62, b: 22, l: 40 }, `Bar chart of the share of each state's ${S.year} cases that are ${ru.short}`);
    const top = d3.max(order, (d) => d.share ?? 0), xmax = Math.max(top, auShare) * 1.12 || 1;
    const x = d3.scaleLinear([0, xmax], [0, s.w]);
    const y = d3.scaleBand(order.map((d) => d.state), [0, s.h]).padding(0.22);
    s.g.append("g").call(tick).attr("transform", `translate(0,${s.h})`).call(d3.axisBottom(x).ticks(3).tickFormat((d) => d + "%")); // v20: 3 ticks, so "20%" and "30%" no longer touch
    s.g.append("g").call(tick).call(d3.axisLeft(y).tickSize(0)).select(".domain").remove();
    const op = (d) => (S.state == null || S.state === d.state ? 1 : 0.3);
    const bars = s.g.selectAll("g.b").data(order).join("g").attr("class", "b").attr("transform", (d) => `translate(0,${y(d.state)})`).attr("opacity", op);
    bars.filter((d) => S.state === d.state).append("rect").attr("x", -38).attr("y", -3).attr("width", s.w + 100).attr("height", y.bandwidth() + 6).attr("class", S.hl?.chart === "state" ? "pulse" : null).attr("fill", "#ede7f6").attr("stroke", SEL).attr("stroke-width", 2.5);
    bars.filter((d) => d.share != null).append("rect").attr("width", (d) => x(d.share)).attr("height", y.bandwidth())
      .attr("fill", (d) => (d.status === "ok" ? colour : "#fff")).attr("stroke", colour).attr("stroke-width", 2).attr("stroke-dasharray", (d) => (d.status === "ok" ? null : "4 3"));
    // v20: a value label that would cross the dashed Australia line starts just right of the line instead (width estimate: 7.4 px per character at 12 px bold)
    const valTxt = (d) => (d.share == null ? "withheld" : (d.status === "atleast" ? "≥ " : "") + d.share.toFixed(1) + "%");
    const labX = (d) => { if (d.share == null) return 4; const a = x(d.share) + 4, w = valTxt(d).length * 7.4, L = x(auShare); return a < L + 3 && a + w > L - 3 ? L + 6 : a; };
    halo(bars.append("text").attr("x", labX).attr("y", y.bandwidth() / 2).attr("dy", "0.35em").attr("font-size", 12).attr("font-weight", 700).attr("fill", C.ink)
      .text((d) => (d.share == null ? "withheld" : (d.status === "atleast" ? "≥ " : "") + d.share.toFixed(1) + "%")));
    s.g.append("line").attr("x1", x(auShare)).attr("x2", x(auShare)).attr("y1", -4).attr("y2", s.h).attr("stroke", C.ink).attr("stroke-dasharray", "5 3").attr("stroke-width", 1.5);
    halo(s.g.append("text").attr("x", x(auShare) + 3).attr("y", -8).attr("font-size", 12).attr("fill", C.ink).text("Australia " + auShare.toFixed(1) + "%")); // v20: above the first bar (was above the axis, over the tick labels)
    const hit = bars.append("rect").attr("width", s.w).attr("height", y.bandwidth()).attr("fill", "transparent");
    pickable(hit, (d) => `${d.state}, ${d.share == null ? "count withheld" : d.share.toFixed(1) + "% of the state's cases"}`, (d) => setState(S.state === d.state ? null : d.state));
    tipOn(hit, (d) => `<b>${d.state}, ${S.year}</b><br>${d.share == null ? "Count withheld by the source" : (d.status === "atleast" ? "At least " : "") + d.share.toFixed(1) + "% of the state's cases"}`);
    hit.attr("aria-pressed", (d) => S.state === d.state);
  }

  // ---------- 4. First Nations vs non-Indigenous (index) ----------
  const fn = fnIndex(D, ru.key);
  setTable(fnCard, ["Year", "First Nations cases", "Non-Indigenous cases"], YEARS.map((yr, i) => [yr, fn.fn[i].n == null ? "withheld" : fmt(fn.fn[i].n), fn.ni[i].n == null ? "withheld" : fmt(fn.ni[i].n)]));
  function drawFn() {
    const i = S.year - 2011;
    const v = (a) => (a[i].v == null ? "withheld" : Math.round(a[i].v));
    fnCard.f.select("h3").text(fn.ok ? `${S.year}: First Nations ${v(fn.fn)} vs non-Indigenous ${v(fn.ni)} (2011 = 100)` : "First Nations: too few cases to compare");
    fnCard.f.select(".sub").text("Cases indexed to 2011 = 100 (counts, not risk). Open dots: small counts withheld. Click a year." + naNote("fn"));
    if (!fn.ok) {
      d3.select(fnCard.box).selectAll("*").remove();
      d3.select(fnCard.box).append("p").attr("class", "nomsg").html(
        `Not drawn. First Nations counts for ${ru.short.toLowerCase()} are ${fn.fn2011 == null ? "withheld by the source in 2011" : "under 50 cases in 2011 (" + fmt(fn.fn2011) + ")"}, so an index would swing on a handful of cases and mislead. ` +
        `2021: First Nations ${fn.fn2021 == null ? "withheld" : fmt(fn.fn2021)}, non-Indigenous ${fn.ni2021 == null ? "withheld" : fmt(fn.ni2021)}.`);
      return;
    }
    const s = svgIn(fnCard.box, boxH(fnCard.box), { t: 22, r: 50, b: 24, l: 40 }, `Line chart of cases for First Nations and non-Indigenous people, ${ru.short}, 2011 = 100. Selected year ${S.year}.`);
    const x = d3.scaleLinear([2011, 2021], [0, s.w]);
    const ymax = d3.max([...fn.fn, ...fn.ni], (d) => d.v ?? 0) * 1.1;
    const y = d3.scaleLinear([0, ymax], [s.h, 0]).nice(4);
    s.g.append("g").call(tick).attr("transform", `translate(0,${s.h})`).call(d3.axisBottom(x).tickValues([2011, 2013, 2015, 2017, 2019, 2021]).tickFormat(d3.format("d")));
    s.g.append("g").call(tick).call(d3.axisLeft(y).ticks(4).tickSize(-s.w)).call((g) => g.selectAll(".tick line").attr("stroke", "#e4e1d6"));
    s.g.append("line").attr("x1", 0).attr("x2", s.w).attr("y1", y(100)).attr("y2", y(100)).attr("stroke", C.ink).attr("stroke-dasharray", "2 3");
    s.g.append("line").attr("class", "year-guide").attr("x1", x(S.year)).attr("x2", x(S.year)).attr("y1", 0).attr("y2", s.h).attr("stroke", SEL).attr("stroke-width", 2.5).attr("opacity", 0.85);
    const hg = s.g.append("line").attr("y1", 0).attr("y2", s.h).attr("stroke", SEL).attr("stroke-dasharray", "3 3").attr("stroke-width", 2).style("display", "none").style("pointer-events", "none");
    hovers.push((yr) => hg.style("display", yr == null ? "none" : null).attr("x1", x(yr ?? 2011)).attr("x2", x(yr ?? 2011)));
    [["First Nations people", fn.fn, 0], ["Non-Indigenous", fn.ni, 150]].forEach(([name, data, lx]) => {
      const col = GROUP_COL[name];
      s.g.append("path").datum(data).attr("fill", "none").attr("stroke", col).attr("stroke-width", 3).attr("d", d3.line().defined((d) => d.v != null).x((d) => x(d.year)).y((d) => y(d.v)));
      const dots = s.g.selectAll(null).data(data.filter((d) => d.v != null)).join("circle").attr("cx", (d) => x(d.year)).attr("cy", (d) => y(d.v)).attr("r", (d) => (d.year === S.year ? 7 : 4))
        .attr("fill", (d) => (d.np > 0 ? "#fff" : col)).attr("stroke", (d) => (d.year === S.year ? SEL : col)).attr("stroke-width", (d) => (d.year === S.year ? 3.5 : 2));
      const label = (d) => `${name}, ${d.year}: ${fmt(d.n)} cases (index ${Math.round(d.v)})${d.np > 0 ? ". Some small counts withheld: understated" : ""}`;
      pickable(dots, label, (d) => setYear(d.year));
      tipOn(dots, (d) => `<b>${name}, ${d.year}</b><br>${fmt(d.n)} cases (index ${Math.round(d.v)})${d.np > 0 ? "<br>Some small counts withheld: understated" : ""}`)
        .on("mouseenter.link focus.link", (e, d) => hoverYear(d.year)).on("mouseleave.link blur.link", () => hoverYear(null));
      dots.attr("aria-pressed", (d) => d.year === S.year);
      s.g.append("circle").attr("cx", lx + 6).attr("cy", -12).attr("r", 5).attr("fill", col);
      s.g.append("text").attr("x", lx + 15).attr("y", -8).attr("font-size", 12).attr("fill", C.ink).text(name === "First Nations people" ? "First Nations" : name);
    });
    if (S.hl?.chart === "fn") [fn.fn, fn.ni].forEach((d) => d[i].v != null && ring(s.g, x(S.year), y(d[i].v), 13));
    // End labels (2021), pushed apart if the two values are close
    const ends = [["First Nations people", fn.fn], ["Non-Indigenous", fn.ni]].map(([n, d]) => ({ n, v: d[10].v, py: y(d[10].v) })).sort((a, b) => a.py - b.py);
    if (ends[1].py - ends[0].py < 14) ends[1].py = ends[0].py + 14;
    ends.forEach((e) => s.g.append("text").attr("x", s.w + 11).attr("y", e.py).attr("dy", "0.35em").attr("font-size", 13).attr("font-weight", 700).attr("fill", GROUP_COL[e.n]).text(Math.round(e.v)));
    // Values of the selected year: the higher point gets its label above, the lower one below, so they never collide
    if (S.year !== 2021) {
      const pts = [["First Nations people", fn.fn], ["Non-Indigenous", fn.ni]].map(([n, d]) => ({ n, d: d[i] })).filter((p) => p.d.v != null).sort((a, b) => b.d.v - a.d.v);
      pts.forEach((p, k) => halo(s.g.append("text").attr("x", x(S.year)).attr("y", y(p.d.v) + (k === 0 ? -11 : 20)).attr("text-anchor", "middle").attr("font-size", 13).attr("font-weight", 700).attr("fill", GROUP_COL[p.n]).text(Math.round(p.d.v))));
    }
  }

  function setYear(y) { S.year = y; refresh(`Year ${y}`); }
  function setAge(a) { S.age = a; refresh(a ? `Age group ${a} selected` : "Age selection cleared"); }
  function setSex(sx) { S.sex = sx; refresh(sx === "All" ? "Sex selection cleared" : `Sex: ${sx}`); }
  function setState(st) { S.state = st; refresh(st ? `State ${st} selected` : "State selection cleared"); }

  function drawKpis() {
    if (!kpiList) return;
    const d = at(S.year);
    const items = [
      `<b>${fmt(d.n)}</b> cases in ${S.year}`,
      S.year === 2011 ? "<b>2011</b> is the baseline" : `<b>${pct((d.n / F.n11 - 1) * 100)}</b> since 2011`,
      `<b>${d.share.toFixed(1)}%</b> of all cases`,
    ];
    kpiList.innerHTML = items.map(li).join("");
    if (hasSel()) {
      const n = F.selSeries(S.age, S.sex).find((z) => z.year === S.year).n;
      kpiList.insertAdjacentHTML("beforeend", `<li class="sel"><b>${fmt(n)}</b> selected (${d.n ? Math.round((n / d.n) * 100) : 0}%)</li>`);
    }
  }

  // Redraw everything from the shared state. Keyboard users keep their place: focus returns to the same mark after the redraw.
  let viaKey = false;
  panels.addEventListener("keydown", () => (viaKey = true), true);
  panels.addEventListener("pointerdown", () => (viaKey = false), true);
  const cards = [trend, ageCard, stateCard, fnCard];
  function refresh(say) {
    const act = document.activeElement;
    const keep = cards.map((c) => ({ c, i: [...c.box.querySelectorAll("[tabindex]")].indexOf(act) })).find((k) => k.i >= 0);
    hideTip();
    hooks.onState?.(S); // the fixed bar and the URL follow the state
    drawKpis();
    drawAll();
    if (keep && viaKey) keep.c.box.querySelectorAll("[tabindex]")[keep.i]?.focus({ preventScroll: true });
    if (say) announce(say);
  }
  const drawAll = () => {
    hovers.length = 0;
    drawTrend(); drawAge(); drawState(); drawFn();
  };
  drawKpis();
  drawAll();
  // Controller used by the LINKED VIEW bar, the Action Plan and the story map
  return {
    cards: cards.map((c) => c.f.node()),
    redraw: drawAll,
    set(patch, say) { Object.assign(S, patch); refresh(say); },
    reset() { Object.assign(S, { year: 2021, age: null, sex: "All", state: null, hl: null }); refresh("Linked view reset"); },
    highlight(hl, say) { S.hl = hl; refresh(say); },
  };
}
