/* ch3_roaduser.js | Chapter 3: dumbbell chart (2011 vs 2021) + 100% stacked area, with linked highlighting.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { C, KEYS, COL, ICON, group } from "../config.js";
import { fmt, pct, pts, makeFig, addTable, svgIn, tipOn, segmented, onResize, highlight, announce, halo } from "../utils.js";

export function render(el, D) {
  // cases[roadUserGroup][year] = total hospitalisations
  const cases = d3.rollup(
    D.share,
    (v) => d3.sum(v, (d) => d.hospitalisations),
    (d) => group(d.road_user),
    (d) => d.year,
  );
  const totalIn = (year) => d3.sum(KEYS, (k) => cases.get(k)?.get(year) || 0);
  const changePct = (k) => (cases.get(k).get(2021) / cases.get(k).get(2011) - 1) * 100;
  const shareIn = (k, year) => (cases.get(k).get(year) / totalIn(year)) * 100;
  let mode = "count"; // 'count' or 'share'

  const dumbbellFig = makeFig(el, {
    title: "Cyclists up 51%, pedestrians down 15%",
    sub: "Hospitalisations by road user, 2011 (white dot) vs 2021 (coloured dot)",
    cls: "c3",
  });
  const areaFig = makeFig(el, {
    title: "The mix is shifting towards cyclists",
    sub: "Share of all hospitalisations by road user (100% stacked area)",
    cls: "c3",
  });

  // Chips: hover or focus previews a road user in BOTH charts; click locks the choice (click again or press Clear to release)
  let locked = null;
  const chips = dumbbellFig.f
    .insert("div", ".box")
    .attr("class", "chips")
    .attr("role", "group")
    .attr("aria-label", "Highlight a road user");
  const setLock = (k) => {
    locked = locked === k ? null : k;
    chips.selectAll("button.chip").attr("aria-pressed", (d) => d === locked);
    highlight(el, locked);
    announce(locked ? `Highlighting ${locked}` : "Highlight cleared");
  };
  chips
    .selectAll("button.chip")
    .data(KEYS)
    .join("button")
    .attr("class", "chip")
    .attr("type", "button")
    .attr("aria-pressed", false)
    .html((k) => `<i style="background:${COL[k]}"></i>${k}`)
    .on("mouseenter focus", (e, k) => highlight(el, k))
    .on("mouseleave blur", () => highlight(el, locked))
    .on("click", (e, k) => setLock(k));
  chips
    .append("button")
    .attr("class", "chip")
    .attr("type", "button")
    .text("Clear highlight")
    .on("click", () => {
      locked = null;
      chips.selectAll("button.chip").attr("aria-pressed", false);
      highlight(el, null);
      announce("Highlight cleared");
    });
  segmented(
    dumbbellFig.ctl,
    [
      ["count", "Cases"],
      ["share", "Share of all cases (%)"],
    ],
    mode,
    (m) => {
      mode = m;
      draw();
    },
    "Dumbbell units",
  );
  addTable(
    dumbbellFig,
    ["Road user", "2011", "2021", "Change"],
    KEYS.map((k) => [k, fmt(cases.get(k).get(2011)), fmt(cases.get(k).get(2021)), pct(changePct(k))]),
  );

  function draw() {
    const valueOf = (k, year) => (mode === "count" ? cases.get(k).get(year) : shareIn(k, year));
    // Sorted by % change, largest rise first (cyclists on top); small groups such as Bus fall to the bottom (see the data note)
    const order = [...KEYS].sort((a, b) => changePct(b) - changePct(a));

    // ---- dumbbell ----
    const s = svgIn(
      dumbbellFig.box,
      order.length * 44 + 50,
      { t: 30, r: 90, b: 20, l: Math.min(190, innerWidth * 0.4) },
      "Dumbbell chart of change in hospitalisations by road user, cyclists rose most",
    );
    const x = d3.scaleLinear([0, d3.max(order, (k) => Math.max(valueOf(k, 2011), valueOf(k, 2021))) * 1.08], [0, s.w]);
    const y = d3.scaleBand(order, [0, s.h]).padding(0.3);
    s.g
      .append("g")
      .attr("class", "ax")
      .call(
        d3
          .axisTop(x)
          .ticks(5)
          .tickFormat((d) => (mode === "count" ? d3.format(",")(d) : d + "%")),
      );

    const row = s.g
      .selectAll("g.r")
      .data(order)
      .join("g")
      .attr("class", "r")
      .attr("data-g", (k) => k)
      .attr("transform", (k) => `translate(0,${y(k) + y.bandwidth() / 2})`);
    row
      .append("line")
      .attr("x1", (k) => x(valueOf(k, 2011)))
      .attr("x2", (k) => x(valueOf(k, 2021)))
      .attr("stroke", (k) => (COL[k] === C.yellow ? C.ink : COL[k]))
      .attr("stroke-width", 5);
    row
      .append("circle")
      .attr("cx", (k) => x(valueOf(k, 2011)))
      .attr("r", 8)
      .attr("fill", "#fff")
      .attr("stroke", C.ink)
      .attr("stroke-width", 3);
    row
      .append("circle")
      .attr("cx", (k) => x(valueOf(k, 2021)))
      .attr("r", 9)
      .attr("fill", (k) => COL[k])
      .attr("stroke", C.ink)
      .attr("stroke-width", 3);
    row
      .append("text")
      .attr("x", -34)
      .attr("y", 5)
      .attr("text-anchor", "end")
      .attr("font-size", 15)
      .text((k) => k);
    row
      .filter((k) => ICON[k])
      .append("image")
      .attr("href", (k) => `assets/img/${ICON[k]}.png`)
      .attr("x", -30)
      .attr("y", -14)
      .attr("height", 28)
      .attr("width", 28)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .style("image-rendering", "pixelated");
    // Label matches the axis: % change of counts in "Cases" mode, percentage-point change in "Share" mode
    const label = (k) => (mode === "count" ? pct(changePct(k)) : pts(shareIn(k, 2021) - shareIn(k, 2011)));
    row
      .append("text")
      .attr("x", (k) => x(Math.max(valueOf(k, 2011), valueOf(k, 2021))) + 16)
      .attr("y", 5)
      .attr("font-weight", 700)
      .attr("font-size", 15)
      .text(label);
    tipOn(
      row,
      (k) =>
        `<b>${k}</b><br>2011: ${fmt(cases.get(k).get(2011))} (${shareIn(k, 2011).toFixed(1)}%)<br>2021: ${fmt(cases.get(k).get(2021))} (${shareIn(k, 2021).toFixed(1)}%)`,
    )
      .on("mouseenter.h focus.h", (e, k) => highlight(el, k))
      .on("mouseleave.h blur.h", () => highlight(el, locked));

    // ---- 100% stacked area ----
    const years = d3.range(2011, 2022);
    const stackData = years.map((yr) => Object.assign({ year: yr }, ...KEYS.map((k) => ({ [k]: cases.get(k).get(yr) }))));
    const t = svgIn(
      areaFig.box,
      340,
      { t: 10, r: 20, b: 30, l: 48 },
      "100 percent stacked area chart of road-user shares, 2011 to 2021",
    );
    const x2 = d3.scaleLinear([2011, 2021], [0, t.w]);
    const y2 = d3.scaleLinear([0, 1], [t.h, 0]);
    // Stack order keeps the two similar warm colours (motorcyclist, cyclist) apart: pedestrian sits between them
    const STACK_ORDER = ["Car occupant", "Motorcyclist", "Pedestrian", "Pedal cyclist", "Pick-up / van", "Heavy transport", "Bus occupant", "Other / unknown"];
    const layers = d3.stack().keys(STACK_ORDER).offset(d3.stackOffsetExpand)(stackData);
    t.g
      .append("g")
      .attr("class", "ax")
      .attr("transform", `translate(0,${t.h})`)
      .call(
        d3
          .axisBottom(x2)
          .ticks(Math.min(11, Math.floor(t.w / 55)))
          .tickFormat(d3.format("d")),
      );
    t.g
      .append("g")
      .attr("class", "ax")
      .call(d3.axisLeft(y2).ticks(5).tickFormat(d3.format(".0%")));
    // Dark outline (not white) so thin or pale layers such as yellow Bus stay visible
    const areas = t.g
      .selectAll("path.layer")
      .data(layers)
      .join("path")
      .attr("class", "layer")
      .attr("data-g", (d) => d.key)
      .attr("fill", (d) => COL[d.key])
      .attr("stroke", C.ink)
      .attr("stroke-width", 1)
      .attr(
        "d",
        d3
          .area()
          .x((d) => x2(d.data.year))
          .y0((d) => y2(d[0]))
          .y1((d) => y2(d[1])),
      )
      .attr("aria-label", (d) => d.key);
    // Direct labels (A11Y: no need to match colours to a legend) for layers that are tall enough at the left edge
    t.g
      .selectAll(".al")
      .data(layers.filter((d) => (d[0][1] - d[0][0]) * t.h >= 16))
      .join("text")
      .attr("x", 8)
      .attr("y", (d) => y2((d[0][0] + d[0][1]) / 2) + 5)
      .attr("font-size", 13)
      .attr("font-weight", 700)
      .style("pointer-events", "none")
      .call(halo, (d) => COL[d.key])
      .text((d) => d.key);
    // Annotation: the one message of this chart, written on the cyclist layer (right edge, where the layer is tallest)
    const cyc = layers.find((d) => d.key === "Pedal cyclist");
    t.g
      .append("text")
      .attr("x", t.w - 8)
      .attr("y", y2((cyc[10][0] + cyc[10][1]) / 2) + 5)
      .attr("text-anchor", "end")
      .attr("font-size", 14)
      .attr("font-weight", 700)
      .style("pointer-events", "none")
      .call(halo, () => COL["Pedal cyclist"])
      .text(`Cyclists: ${shareIn("Pedal cyclist", 2011).toFixed(1)}% → ${shareIn("Pedal cyclist", 2021).toFixed(1)}%`);
    tipOn(
      areas,
      (d) => `<b>${d.key}</b><br>${shareIn(d.key, 2011).toFixed(1)}% in 2011 → ${shareIn(d.key, 2021).toFixed(1)}% in 2021`,
    )
      .on("mouseenter.h focus.h", (e, d) => highlight(el, d.key))
      .on("mouseleave.h blur.h", () => highlight(el, locked));
  }
  draw();
  onResize(() => {
    draw();
    highlight(el, locked); // keep a locked highlight after a resize redraw
  });
}
