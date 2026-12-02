/* ch1_trend.js | Chapter 1: indexed line (toggle to counts from zero) + deaths vs hospitalised cases, both indexed.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { C } from "../config.js";
import { fmt, pct, makeFig, addTable, svgIn, tipOn, segmented, onResize } from "../utils.js";

// Years in which a state changed its counting rules (BITRE data dictionary): [year, label, label y-offset]
const SERIES_BREAKS = [
  [2012, "2012: Victoria counting change", -30],
  [2017, "2017: NSW counting change", -12],
];
const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches; // A11Y

export function render(el, D) {
  const rows = D.summary;
  let mode = "index"; // 'index' (2011 = 100) or 'count'

  const lineFig = makeFig(el, {
    title: "Cases rose 16% in ten years, almost all of it by 2017",
    sub: "Hospitalised road-crash injuries per year, Australia. The index axis does not start at zero; switch to Cases for the full scale.",
  });
  // Deaths vs hospitalisations, both indexed to 2011 = 100 (shows the divergence directly)
  const divFig = D.deaths
    ? makeFig(el, {
        title: "Deaths fell while hospital cases rose",
        sub: "Road deaths and hospitalised cases, both indexed to 2011 = 100",
        src: "Sources: BITRE Hospitalised Injury Data; Road Safety Data Hub, Road Trauma Australia 2024 (Sept 2025), Table 4 (deaths, Australian Road Deaths Database).",
      })
    : null;

  segmented(
    lineFig.ctl,
    [
      ["index", "Index (2011 = 100)"],
      ["count", "Cases"],
    ],
    mode,
    (m) => {
      mode = m;
      drawLine();
    },
    "Chart units",
  );
  addTable(
    lineFig,
    ["Year", "Cases", "Index (2011=100)", "% change vs previous year"],
    rows.map((d) => [
      d.year,
      fmt(d.hospitalisations),
      d.index_2011.toFixed(1),
      d.pct_change == null ? "-" : d.pct_change.toFixed(1) + "%",
    ]),
  );

  // ---------- line / area chart ----------
  function drawLine() {
    const s = svgIn(
      lineFig.box,
      380,
      { t: 44, r: 64, b: 34, l: 62 },
      "Line chart of yearly hospitalisations, 2011 to 2021: rising until 2017 then levelling off",
    );
    const value = (d) => (mode === "index" ? d.index_2011 : d.hospitalisations);
    const x = d3.scaleLinear([2011, 2021], [0, s.w]);
    // Index axis starts at 92 to show the shape; the bar chart below starts at zero (graphical integrity)
    const y = d3.scaleLinear(mode === "index" ? [92, d3.max(rows, value) + 4] : [0, d3.max(rows, value) * 1.1], [s.h, 0]);

    s.g
      .append("g")
      .attr("class", "ax")
      .attr("transform", `translate(0,${s.h})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(Math.min(11, Math.floor(s.w / 55)))
          .tickFormat(d3.format("d")),
      );
    s.g
      .append("g")
      .attr("class", "ax")
      .call(
        d3
          .axisLeft(y)
          .ticks(6)
          .tickFormat(mode === "index" ? d3.format("d") : d3.format(",")),
      );
    s.g
      .append("text")
      .attr("x", -s.h / 2)
      .attr("y", -48)
      .attr("transform", "rotate(-90)")
      .attr("text-anchor", "middle")
      .attr("font-size", 14)
      .text(mode === "index" ? "Index (2011 = 100)" : "Hospitalisations");

    if (mode === "index") {
      s.g
        .append("line")
        .attr("x1", 0)
        .attr("x2", s.w)
        .attr("y1", y(100))
        .attr("y2", y(100))
        .attr("stroke", "#6b6b85")
        .attr("stroke-dasharray", "4 4"); // baseline = 2011
    } else {
      s.g
        .append("path")
        .datum(rows)
        .attr("fill", C.ink)
        .attr("opacity", 0.1)
        .attr(
          "d",
          d3
            .area()
            .x((d) => x(d.year))
            .y0(s.h)
            .y1((d) => y(value(d))),
        );
    }

    // Annotations for counting-rule changes (series breaks); labels flip to the left on narrow screens
    SERIES_BREAKS.forEach(([year, text, dy]) => {
      s.g
        .append("line")
        .attr("x1", x(year))
        .attr("x2", x(year))
        .attr("y1", dy - 4)
        .attr("y2", s.h)
        .attr("stroke", C.ink)
        .attr("stroke-dasharray", "3 4");
      const flip = s.w < 520 && year > 2014;
      s.g
        .append("text")
        .attr("x", x(year) + (flip ? -6 : 6))
        .attr("y", dy)
        .attr("text-anchor", flip ? "end" : "start")
        .attr("font-size", 13)
        .text(text);
    });

    const path = s.g
      .append("path")
      .datum(rows)
      .attr("fill", "none")
      .attr("stroke", C.ink)
      .attr("stroke-width", 4)
      .attr(
        "d",
        d3
          .line()
          .x((d) => x(d.year))
          .y((d) => y(value(d))),
      );
    if (!prefersReducedMotion()) {
      // draw-on animation (skipped for reduced-motion users)
      const length = path.node().getTotalLength();
      path
        .attr("stroke-dasharray", length)
        .attr("stroke-dashoffset", length)
        .transition()
        .duration(1200)
        .ease(d3.easeLinear)
        .attr("stroke-dashoffset", 0);
    }

    const dots = s.g
      .selectAll("circle")
      .data(rows)
      .join("circle")
      .attr("cx", (d) => x(d.year))
      .attr("cy", (d) => y(value(d)))
      .attr("r", 6)
      .attr("fill", "#fff")
      .attr("stroke", C.ink)
      .attr("stroke-width", 3)
      .attr("aria-label", (d) => `${d.year}: ${fmt(d.hospitalisations)} cases`);
    tipOn(
      dots,
      (d) =>
        `<b>${d.year}</b><br>${fmt(d.hospitalisations)} cases<br>${d.pct_change == null ? "Baseline year" : (d.pct_change > 0 ? "+" : "") + d.pct_change.toFixed(1) + "% vs previous year"}`,
    );

    const last = rows[rows.length - 1];
    s.g
      .append("text")
      .attr("x", x(2021) + 10)
      .attr("y", y(value(last)) + 5)
      .attr("font-weight", 700)
      .text(mode === "index" ? "+16%" : fmt(last.hospitalisations));
  }

  // ---------- deaths vs hospitalised cases, both indexed (2011 = 100) ----------
  function drawDivergence() {
    const hospital = new Map(rows.map((r) => [r.year, r.hospitalisations]));
    const deathsBase = D.deaths.find((d) => d.year === 2011).deaths;
    const series = [
      { key: "Hospitalised cases", colour: C.ink, dash: null, width: 5, values: rows.map((r) => ({ year: r.year, v: r.index_2011, raw: r.hospitalisations })) },
      { key: "Road deaths", colour: C.ink, dash: "7 4", width: 3, values: D.deaths.filter((d) => hospital.has(d.year)).sort((a, b) => a.year - b.year).map((d) => ({ year: d.year, v: (d.deaths / deathsBase) * 100, raw: d.deaths })) },
    ];
    // FIX: end labels were clipped at the right edge; the margin now fits the label and shrinks on narrow screens (labels shortened there)
    const compact = (divFig.box.clientWidth || 300) < 520;
    const s = svgIn(divFig.box, 320, { t: 16, r: compact ? 100 : 165, b: 34, l: 56 }, "Line chart: hospitalised cases rose 16 percent while road deaths fell about 12 percent, 2011 to 2021");
    const all = series.flatMap((d) => d.values.map((p) => p.v));
    const x = d3.scaleLinear([2011, 2021], [0, s.w]);
    const y = d3.scaleLinear([Math.floor(d3.min(all) / 5) * 5 - 5, Math.ceil(d3.max(all) / 5) * 5 + 5], [s.h, 0]);
    s.g.append("g").attr("class", "ax").attr("transform", `translate(0,${s.h})`).call(d3.axisBottom(x).ticks(Math.min(11, Math.floor(s.w / 55))).tickFormat(d3.format("d")));
    s.g.append("g").attr("class", "ax").call(d3.axisLeft(y).ticks(6));
    s.g.append("line").attr("x1", 0).attr("x2", s.w).attr("y1", y(100)).attr("y2", y(100)).attr("stroke", "#6b6b85").attr("stroke-dasharray", "4 4");
    series.forEach((ser) => {
      s.g.append("path").datum(ser.values).attr("fill", "none").attr("stroke", ser.colour).attr("stroke-width", ser.width).attr("stroke-dasharray", ser.dash)
        .attr("d", d3.line().x((d) => x(d.year)).y((d) => y(d.v)));
      const dots = s.g.selectAll(".dv" + ser.key.length).data(ser.values).join("circle")
        .attr("cx", (d) => x(d.year)).attr("cy", (d) => y(d.v)).attr("r", 5).attr("fill", "#fff").attr("stroke", ser.colour).attr("stroke-width", 3)
        .attr("aria-label", (d) => `${ser.key} ${d.year}: ${fmt(d.raw)}, index ${d.v.toFixed(0)}`);
      tipOn(dots, (d) => `<b>${ser.key} ${d.year}</b><br>${fmt(d.raw)}<br>Index ${d.v.toFixed(1)}`);
      const last = ser.values[ser.values.length - 1];
      // two-line end label (name, then % change) so it always fits inside the right margin
      const endText = s.g.append("text").attr("x", x(2021) + 10).attr("y", y(last.v) - 2).attr("font-weight", 700).attr("font-size", compact ? 12 : 14);
      endText.append("tspan").attr("x", x(2021) + 10).text(compact ? (ser.key === "Road deaths" ? "Deaths" : "Cases") : ser.key);
      endText.append("tspan").attr("x", x(2021) + 10).attr("dy", "1.2em").text(pct(last.v - 100));
    });
    if (!divFig.f.select("details").size()) {
      addTable(divFig, ["Year", "Road deaths", "Death index", "Hospitalised cases", "Case index"],
        series[0].values.map((p, i) => [p.year, fmt(series[1].values[i].raw), series[1].values[i].v.toFixed(1), fmt(p.raw), p.v.toFixed(1)]));
    }
  }

  const drawAll = () => {
    drawLine();
    if (divFig) drawDivergence();
  };
  drawAll();
  onResize(drawAll);
}
