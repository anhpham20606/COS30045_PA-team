/* ch2_heatmap.js | Chapter 2: calendar heatmap (year x month) + 2020 and 2021 change vs the same month of 2019 (zero-based).
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { C } from "../config.js";
import { fmt, pct, makeFig, addTable, svgIn, tipOn, onResize, halo } from "../utils.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const inFirstWave = (d) => d.year === 2020 && d.month_num >= 3 && d.month_num <= 5; // Mar-May 2020 (solid outline)
const inSecondDip = (d) => d.year === 2021 && d.month_num >= 7 && d.month_num <= 10; // Jul-Oct 2021 (dashed outline)

export function render(el, D) {
  const rows = D.monthly;
  const cases = (year, month) => rows.find((d) => d.year === year && d.month_num === month)?.hospitalisations;

  const heatFig = makeFig(el, {
    title: "The April 2020 dip stands out",
    sub: "Hospitalisations per month, darker = more cases. Solid outline = Mar–May 2020; dashed outline = Jul–Oct 2021.",
  });
  const lineFig = makeFig(el, {
    title: "April 2020 was 32% below April 2019",
    sub: "Change in monthly cases compared with the same month of 2019 (0% = same as 2019). The axis is centred on zero, so the size of each dip is not exaggerated.",
  });
  addTable(
    heatFig,
    ["Year", "Month", "Cases"],
    rows.map((d) => [d.year, MONTHS[d.month_num - 1], fmt(d.hospitalisations)]),
  );
  // % change vs the same month of 2019 (the baseline of the line chart); null when a month is missing
  const vs2019 = (year, month) => {
    const base = cases(2019, month),
      now = cases(year, month);
    return base && now != null ? (now / base - 1) * 100 : null;
  };
  addTable(
    lineFig,
    ["Month", "2019 cases", "2020 cases", "2020 vs 2019", "2021 cases", "2021 vs 2019"],
    d3.range(1, 13).map((m) => [MONTHS[m - 1], fmt(cases(2019, m)), fmt(cases(2020, m)), pct(vs2019(2020, m)), fmt(cases(2021, m)), pct(vs2019(2021, m))]),
  );

  function drawHeatmap() {
    const years = d3.range(2011, 2022);
    const s = svgIn(
      heatFig.box,
      430,
      { t: 36, r: 10, b: 44, l: 50 },
      "Heatmap of monthly hospitalisations by year; April 2020 is the lowest month",
    );
    const x = d3.scaleBand(d3.range(1, 13), [0, s.w]).padding(0.06);
    const y = d3.scaleBand(years, [0, s.h]).padding(0.08);


    const lo = d3.min(rows, (d) => d.hospitalisations), // bỏ "* 0.85" để ô thấp nhất (Apr 2020) là ô nhạt nhất
      hi = d3.max(rows, (d) => d.hospitalisations);
// YlGnBu: vàng nhạt (ít ca) → xanh navy (nhiều ca); cắt 2 đầu để không quá trắng/quá đen
    const ramp = (v) => d3.interpolateYlGnBu(0.1 + 0.85 * v);
    const colour = d3.scaleSequential(ramp).domain([lo, hi]);
    s.g
      .selectAll(".mt")
      .data(d3.range(1, 13))
      .join("text")
      .attr("x", (d) => x(d) + x.bandwidth() / 2)
      .attr("y", -10)
      .attr("text-anchor", "middle")
      .attr("font-size", 13)
      .text((d) => MONTHS[d - 1]);
    s.g
      .selectAll(".yt")
      .data(years)
      .join("text")
      .attr("x", -8)
      .attr("y", (d) => y(d) + y.bandwidth() / 2 + 5)
      .attr("text-anchor", "end")
      .attr("font-size", 14)
      .text((d) => d);

    const cells = s.g
      .selectAll("rect")
      .data(rows)
      .join("rect")
      .attr("x", (d) => x(d.month_num))
      .attr("y", (d) => y(d.year))
      .attr("width", x.bandwidth())
      .attr("height", y.bandwidth())
      .attr("fill", (d) => colour(d.hospitalisations))
      .attr("stroke", (d) => (inFirstWave(d) ? C.acc : inSecondDip(d) ? C.ink : "none"))
      .attr("stroke-width", 4)
      .attr("stroke-dasharray", (d) => (inSecondDip(d) ? "6 3" : null))
      .attr("aria-label", (d) => `${MONTHS[d.month_num - 1]} ${d.year}: ${fmt(d.hospitalisations)} cases`);
    tipOn(cells, (d) => {
      const previous = cases(d.year - 1, d.month_num);
      return (
        `<b>${MONTHS[d.month_num - 1]} ${d.year}</b><br>${fmt(d.hospitalisations)} cases` +
        (previous ? `<br>${pct((d.hospitalisations / previous - 1) * 100)} vs ${MONTHS[d.month_num - 1]} ${d.year - 1}` : "")
      );
    });

    // Value text inside each cell when there is room; text colour flips for contrast
    if (x.bandwidth() > 40) {
      s.g
        .selectAll(".v")
        .data(rows)
        .join("text")
        .attr("x", (d) => x(d.month_num) + x.bandwidth() / 2)
        .attr("y", (d) => y(d.year) + y.bandwidth() / 2 + 4)
        .attr("text-anchor", "middle")
        .attr("font-size", 13)
        .style("pointer-events", "none")
        .call(halo, (d) => d3.color(colour(d.hospitalisations)).formatHex())
        .text((d) => fmt(d.hospitalisations));
    }

    // Colour legend (previously missing)
    const legendW = Math.min(220, s.w),
      legend = s.g.append("g").attr("transform", `translate(0,${s.h + 14})`);
    const gradient = s.svg.append("defs").append("linearGradient").attr("id", "heatLegend");
    d3.range(0, 1.01, 0.25).forEach((t) => gradient.append("stop").attr("offset", t).attr("stop-color", ramp(t)));
    legend.append("rect").attr("width", legendW).attr("height", 12).attr("fill", "url(#heatLegend)").attr("stroke", C.ink);
    legend
      .append("text")
      .attr("y", 28)
      .attr("font-size", 13)
      .text(fmt(Math.round(lo)));
    legend
      .append("text")
      .attr("x", legendW)
      .attr("y", 28)
      .attr("text-anchor", "end")
      .attr("font-size", 13)
      .text(fmt(hi) + " cases");
  }

  function drawLines() {
    const t = svgIn(
      lineFig.box,
      340,
      { t: 24, r: 70, b: 30, l: 92 },
      "Line chart of the monthly change in hospital cases against the same month of 2019: April 2020 is 32 percent lower, July to October 2021 is 6 to 11 percent lower",
    );
    const x = d3.scaleLinear([1, 12], [0, t.w]);
    const y = d3.scaleLinear([-40, 15], [t.h, 0]); // symmetric-looking axis around 0: no truncated baseline
    const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + "%";
    t.g.append("g").attr("class", "ax").attr("transform", `translate(0,${t.h})`).call(d3.axisBottom(x).ticks(12).tickFormat((d) => MONTHS[d - 1]));
    t.g.append("g").attr("class", "ax").call(d3.axisLeft(y).tickValues([-40, -30, -20, -10, 0, 10]).tickFormat((d) => (d === 0 ? "0% (2019)" : signed(d))));
    t.g.append("text").attr("x", -t.h / 2).attr("y", -78).attr("transform", "rotate(-90)").attr("text-anchor", "middle").attr("font-size", 13).text("Change vs same month of 2019");
    // Zero line = the 2019 baseline
    t.g.append("line").attr("x1", 0).attr("x2", t.w).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", C.grey).attr("stroke-width", 3);

    // [year, colour, dash pattern, width, end-label y-offset]; colour AND dash differ so it works without colour
    [
      [2020, C.acc, null, 4, -6],
      [2021, C.ink, "6 4", 3, 12],
    ].forEach(([year, colour, dash, width, dy]) => {
      const points = d3.range(1, 13).map((m) => ({ m, v: vs2019(year, m) }));
      t.g.append("path").datum(points).attr("fill", "none").attr("stroke", colour).attr("stroke-width", width).attr("stroke-dasharray", dash)
        .attr("d", d3.line().defined((d) => d.v != null).x((d) => x(d.m)).y((d) => y(d.v)));
      const dots = t.g.selectAll(".dot" + year).data(points.filter((d) => d.v != null)).join("circle")
        .attr("cx", (d) => x(d.m)).attr("cy", (d) => y(d.v)).attr("r", 5).attr("fill", "#fff").attr("stroke", colour).attr("stroke-width", 3)
        .attr("aria-label", (d) => `${MONTHS[d.m - 1]} ${year}: ${pct(d.v)} vs ${MONTHS[d.m - 1]} 2019`);
      tipOn(dots, (d) => `<b>${MONTHS[d.m - 1]} ${year}</b><br>${fmt(cases(year, d.m))} cases<br>${pct(d.v)} vs ${MONTHS[d.m - 1]} 2019 (${fmt(cases(2019, d.m))})`);
      const last = points[points.length - 1];
      t.g.append("text").attr("x", x(12) + 8).attr("y", y(last.v) + dy).attr("font-weight", 700).text(year);
    });

    // Annotations, placed on empty space (no overlap with the lines): April 2020 drop and the Jul-Oct 2021 dip
    const april = vs2019(2020, 4);
    t.g.append("text").attr("x", x(4) + 12).attr("y", y(april) + 5).attr("font-weight", 700).attr("font-size", 14)
      .text(`${signed(Math.round(april))} in April 2020 (2,357 vs 3,488)`);
    t.g.append("text").attr("x", x(8.5)).attr("y", y(-10.9) + 34).attr("text-anchor", "middle").attr("font-weight", 700).attr("font-size", 14)
      .text("Jul–Oct 2021: −6% to −11%");
    t.g.append("line").attr("x1", x(7)).attr("x2", x(10)).attr("y1", y(-10.9) + 20).attr("y2", y(-10.9) + 20).attr("stroke", C.ink).attr("stroke-width", 2);
  }

  const drawAll = () => {
    drawHeatmap();
    drawLines();
  };
  drawAll();
  onResize(drawAll);
}
