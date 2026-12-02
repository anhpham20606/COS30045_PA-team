/* ch5_states.js | Chapter 5 "Where?": pixel tile map (rates), click-to-drill road-user bars, small multiples,
   and the remoteness lollipop (moved here from Chapter 4). States with a series break are hatched.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { C, SRC, KEYS, COL, group } from "../config.js";
import { fmt, pct, makeFig, addTable, svgIn, tipOn, slider, onResize, traumaValue, halo } from "../utils.js";

// Tile-map grid position [column, row] of each state or territory
const TILE_POS = { NT: [1, 0], Qld: [2, 0], WA: [0, 1], SA: [1, 1], NSW: [2, 1], ACT: [3, 1], Vic: [2, 2], Tas: [2, 3] };
// Rates per 100,000 by remoteness (2017-2021) are read from data/road_trauma_rates.csv (Road Trauma Australia 2024, Table 20; a different release from the BITRE counts)
const REMOTE_AREAS = ["Remote", "Regional", "Major Cities"]; // highest rate first (the story: Remote has the highest rate)
const REMOTE_YEARS = d3.range(2017, 2022);
const RATE_MAX = 350; // highest rate in the data is 337 (NT 2018); one fixed scale is used by map, bars and sparklines

export function render(el, D) {
  const rows = D.state;
  // remoteRates[area] = [{year, v}] from Table 20 (empty when the file is missing: the chart then shows a short notice, never invented numbers)
  const remoteRates = Object.fromEntries(
    REMOTE_AREAS.map((a) => [a, REMOTE_YEARS.map((y) => ({ year: y, v: traumaValue(D, "T20", y, a) })).filter((p) => p.v != null)]),
  );
  const SRC_STATE = SRC + " Population: ABS, National, state and territory population, Table 4 (ERP at 30 June).";
  let year = 2021,
    selected = "NT", // FIX: start with a state selected so the drill-down card is never empty on first view
    refocus = false;
  // Neutral greys: rate is not a road user, so no road-user hue is reused here
  const ramp = (t) => d3.interpolateGreys(0.1 + 0.8 * t);
  const colour = d3.scaleSequential(ramp).domain([60, RATE_MAX]);

  const mapFig = makeFig(el, {
    title: "Cases per 100,000 people, by state",
    sub: "Tile map: one square per state/territory. Hatched = counting rules changed (do not compare trend). Click a tile for details.",
    src: SRC_STATE,
  });
  const drillFig = makeFig(el, {
    title: "Who is hurt in the selected state?",
    sub: "",
    src: SRC + " Small counts are withheld in the source.",
  });
  const sparkFig = makeFig(el, {
    title: "Each state over time",
    sub: "Same scale for all states; the dashed segment marks the year counting rules changed (Victoria 2012, NSW 2017)",
    src: SRC_STATE,
  });
  const remoteRateFig = makeFig(el, {
    title: "Remote areas have the highest rate",
    sub: "Hospitalised injuries per 100,000 people by remoteness of home area, 2017 to 2021. Axis starts at zero. A different release from the BITRE counts (Table 20).",
    src: "Source: Road Safety Data Hub, Road Trauma Australia 2024 (Sept 2025), Table 20 (AIHW injury data, ABS population). Not combined with the BITRE counts.",
  });
  const remoteFig = makeFig(el, {
    title: "Counts by remoteness: a different picture",
    sub: "Percent change in BITRE counts, 2011 to 2021 (counts, not rates). Few people live in Remote areas, so counts are small and say little about risk; the rate chart above is the fair comparison.",
  });

  slider(mapFig.ctl, {
    min: 2011,
    max: 2021,
    value: year,
    label: "Year",
    cb: (v) => {
      year = v;
      draw();
    },
  });
  addTable(
    mapFig,
    ["Year", "State", "Cases", "Population", "Rate per 100,000", "Series break"],
    rows.map((d) => [
      d.year,
      d.state,
      fmt(d.hospitalisations),
      fmt(d.population),
      d.rate_per_100k.toFixed(1),
      d.series_break ? "yes" : "no",
    ]),
  );

  const rowOf = (state, y) => rows.find((d) => d.state === state && d.year === y);
  const tipHtml = (d) =>
    `<b>${d.state} ${d.year}</b><br>${d.rate_per_100k.toFixed(0)} per 100,000<br>${fmt(d.hospitalisations)} cases, population ${fmt(d.population)}` +
    (d.series_break ? "<br><b>Series break: do not compare trend.</b>" : "");
  const toggleState = (state) => {
    selected = selected === state ? null : state;
    refocus = true;
    draw();
  };

  // ---------- 1) tile map ----------
  function drawMap(data) {
    const tile = Math.min(124, (mapFig.box.clientWidth || 320) / 4.4); // larger cap: the map used only a third of the card on desktop
    const s = svgIn(
      mapFig.box,
      tile * 4 + 40,
      { t: 4, r: 4, b: 36, l: 4 },
      `Tile map of hospitalisation rates by state, ${year}`,
    );
    const defs = s.svg.append("defs");
    defs
      .append("pattern")
      .attr("id", "hatch")
      .attr("width", 9)
      .attr("height", 9)
      .attr("patternUnits", "userSpaceOnUse")
      .attr("patternTransform", "rotate(45)")
      .append("rect")
      .attr("width", 3.5)
      .attr("height", 9)
      .attr("fill", C.ink)
      .attr("opacity", 0.45);

    const tiles = s.g
      .selectAll("g")
      .data(data)
      .join("g")
      .attr("transform", (d) => `translate(${TILE_POS[d.state][0] * tile},${TILE_POS[d.state][1] * tile})`)
      .style("cursor", "pointer")
      .attr("role", "button")
      .attr("aria-pressed", (d) => d.state === selected)
      .on("click.select", (e, d) => toggleState(d.state))
      .on("keydown.select", (e, d) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleState(d.state);
        }
      }); // A11Y: keyboard select
    tiles
      .append("rect")
      .attr("width", tile - 6)
      .attr("height", tile - 6)
      .attr("fill", (d) => colour(d.rate_per_100k))
      .attr("stroke", (d) => (d.state === selected ? C.acc : C.ink))
      .attr("stroke-width", (d) => (d.state === selected ? 6 : 3));
    tiles
      .filter((d) => d.series_break)
      .append("rect")
      .attr("width", tile - 6)
      .attr("height", tile - 6)
      .attr("fill", "url(#hatch)")
      .style("pointer-events", "none");
    tiles
      .filter((d) => d.series_break)
      .append("image")
      .attr("href", "assets/img/roadwork_barrier.png")
      .attr("x", tile - 34)
      .attr("y", 2)
      .attr("width", 26)
      .attr("height", 24)
      .style("image-rendering", "pixelated");
    const tileFill = (d) => d3.color(colour(d.rate_per_100k)).formatHex(); // A11Y: label colour = best of white / ink, with a halo (see utils.halo)
    const fontSize = Math.max(13, tile / 6);
    tiles
      .append("text")
      .attr("x", (tile - 6) / 2)
      .attr("y", (tile - 6) / 2 - 2)
      .attr("text-anchor", "middle")
      .attr("font-weight", 700)
      .attr("font-size", fontSize)
      .call(halo, tileFill)
      .text((d) => d.state);
    tiles
      .append("text")
      .attr("x", (tile - 6) / 2)
      .attr("y", (tile - 6) / 2 + Math.max(16, tile / 5))
      .attr("text-anchor", "middle")
      .attr("font-size", fontSize)
      .call(halo, tileFill)
      .text((d) => d.rate_per_100k.toFixed(0));
    tipOn(tiles, tipHtml).attr(
      "aria-label",
      (d) =>
        `${d.state}: ${d.rate_per_100k.toFixed(0)} per 100,000. ${d.state === selected ? "Selected." : "Press Enter to select."}`,
    );

    // colour legend
    const legend = s.g.append("g").attr("transform", `translate(${tile * 3},${tile * 3 + 6})`);
    const gradient = defs.append("linearGradient").attr("id", "rateLegend");
    d3.range(0, 1.01, 0.25).forEach((t) =>
      gradient.append("stop").attr("offset", t).attr("stop-color", ramp(t)),
    );
    legend.append("rect").attr("width", 90).attr("height", 12).attr("fill", "url(#rateLegend)").attr("stroke", C.ink);
    legend.append("text").attr("y", 28).attr("font-size", 13).text("60");
    legend.append("text").attr("x", 90).attr("y", 28).attr("text-anchor", "end").attr("font-size", 13).text(String(RATE_MAX));
    if (refocus && selected) {
      tiles
        .filter((d) => d.state === selected)
        .node()
        ?.focus();
    } // keep keyboard focus after redraw
    refocus = false;
  }

  // ---------- 2) drill-down: road users in the selected state ----------
  function drawDrill() {
    drillFig.f.select("h3").text(selected ? `Who is hurt in ${selected}, ${year}?` : "Who is hurt in the selected state?");
    if (!selected) {
      drillFig.f.select(".sub").text("");
      d3.select(drillFig.box).selectAll("*").remove();
      d3.select(drillFig.box)
        .append("p")
        .attr("class", "note")
        .text("Click a state tile above (or press Enter on it) to see which road users are hurt there.");
      return;
    }
    const breakNote = rowOf(selected, year).series_break
      ? " This state has a series break in this year: compare road users, not trends."
      : "";
    drillFig.f
      .select(".sub")
      .text(`Hospitalisations by road user, counts. Open dashed bar = at least this many (small counts withheld); a dash = count withheld.${breakNote}`);
    const data = KEYS.map((k) => {
      const cells = D.stateRU.filter((d) => d.state === selected && d.year === year && group(d.road_user) === k);
      const known = d3.sum(cells, (d) => d.hospitalisations || 0);
      const hidden = d3.sum(cells, (d) => d.suppressed || 0);
      return { k, known, hidden, missing: cells.length > 0 && cells.every((d) => d.hospitalisations == null) };
    });
    const maxAll =
      d3.max(
        D.stateRU.filter((d) => d.state === selected),
        (d) => d.hospitalisations,
      ) || 1; // stable scale across years
    const s = svgIn(
      drillFig.box,
      KEYS.length * 36 + 20,
      { t: 6, r: 70, b: 14, l: Math.min(150, innerWidth * 0.34) },
      `Bar chart of hospitalisations by road user in ${selected}, ${year}`,
    );
    const x = d3.scaleLinear([0, maxAll * 1.15], [0, s.w]);
    const y = d3.scaleBand(KEYS, [0, s.h]).padding(0.25);
    s.g
      .selectAll(".lb")
      .data(KEYS)
      .join("text")
      .attr("x", -8)
      .attr("y", (k) => y(k) + y.bandwidth() / 2 + 5)
      .attr("text-anchor", "end")
      .attr("font-size", 14)
      .text((k) => k);
    const bars = s.g
      .selectAll("rect")
      .data(data)
      .join("rect")
      .attr("y", (d) => y(d.k))
      .attr("height", y.bandwidth())
      .attr("width", (d) => x(d.known))
      .attr("fill", (d) => (d.hidden > 0 ? "#fff" : COL[d.k]))
      .attr("stroke", C.ink)
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", (d) => (d.hidden > 0 ? "5 3" : null))
      .attr("aria-label", (d) => `${d.k}: ${d.missing ? "count withheld" : fmt(d.known)}`);
    tipOn(
      bars,
      (d) =>
        `<b>${d.k}, ${selected} ${year}</b><br>${d.missing ? "Count withheld (small numbers), not zero" : fmt(d.known) + " cases" + (d.hidden > 0 ? "<br>At least this many (some small counts withheld)" : "")}`,
    );
    s.g
      .selectAll(".v")
      .data(data)
      .join("text")
      .attr("x", (d) => x(d.known) + 8)
      .attr("y", (d) => y(d.k) + y.bandwidth() / 2 + 5)
      .attr("font-weight", 700)
      .attr("font-size", 13)
      .text((d) => (d.missing ? "–" : (d.hidden > 0 ? "≥ " : "") + fmt(d.known)));
  }

  // ---------- 3) small multiples (the tile map already shows every state's value, so the separate ranking bars were removed as duplicates) ----------
  function drawSparklines() {
    const width = sparkFig.box.clientWidth || 320;
    const columns = Math.max(2, Math.min(4, Math.floor(width / 170)));
    const cellW = width / columns,
      cellH = 110;
    const s = svgIn(
      sparkFig.box,
      Math.ceil(8 / columns) * cellH + 10,
      { t: 0, r: 0, b: 0, l: 0 },
      "Small multiples: rate over time for each state",
    );
    const x = d3.scaleLinear([2011, 2021], [8, cellW - 24]);
    const y = d3.scaleLinear([60, RATE_MAX], [cellH - 26, 18]);
    Object.keys(TILE_POS).forEach((state, i) => {
      const g = s.g.append("g").attr("transform", `translate(${(i % columns) * cellW},${Math.floor(i / columns) * cellH})`);
      const series = rows.filter((d) => d.state === state);
      const breakYear = series.find((d) => d.series_break)?.year; // the break happens once; only that segment is dashed
      g.append("text").attr("x", 8).attr("y", 12).attr("font-weight", 700).attr("font-size", 14).text(state);
      // Transparent hit area: gives each small multiple a tooltip, keyboard focus and a text label (A11Y)
      g.append("rect").attr("class", "hit").datum(state).attr("width", cellW).attr("height", cellH).attr("fill", "transparent");
      for (let j = 1; j < series.length; j++) {
        // one segment per year so series-break segments can be dashed
        g.append("line")
          .attr("x1", x(series[j - 1].year))
          .attr("y1", y(series[j - 1].rate_per_100k))
          .attr("x2", x(series[j].year))
          .attr("y2", y(series[j].rate_per_100k))
          .attr("stroke", state === selected ? C.acc : C.ink)
          .attr("stroke-width", 3)
          .attr("stroke-dasharray", series[j].year === breakYear ? "4 3" : null);
      }
      const current = series.find((d) => d.year === year);
      g.append("circle")
        .attr("cx", x(year))
        .attr("cy", y(current.rate_per_100k))
        .attr("r", 5)
        .attr("fill", C.acc)
        .attr("stroke", C.ink)
        .attr("stroke-width", 2);
      g.append("text")
        .attr("x", x(year))
        .attr("y", y(current.rate_per_100k) - 9)
        .attr("text-anchor", "middle")
        .attr("font-size", 13)
        .text(current.rate_per_100k.toFixed(0));
    });
    tipOn(s.g.selectAll("rect.hit"), (state) => {
      const first = rowOf(state, 2011),
        now = rowOf(state, year);
      const brk = rows.find((d) => d.state === state && d.series_break)?.year;
      return `<b>${state}</b><br>2011: ${first.rate_per_100k.toFixed(0)} per 100,000<br>${year}: ${now.rate_per_100k.toFixed(0)} per 100,000` + (brk ? `<br>Counting rules changed in ${brk}: do not read the trend.` : "");
    });
  }

  // ---------- 5) remoteness lollipop (counts only) ----------
  function drawRemoteness() {
    const byArea = d3.rollup(
      D.remote.filter((d) => d.remoteness !== "Missing"),
      (v) => ({ a: v.find((d) => d.year === 2011)?.hospitalisations, b: v.find((d) => d.year === 2021)?.hospitalisations }),
      (d) => d.remoteness,
    );
    const data = ["Major Cities", "Regional", "Remote"].map((r) => ({
      r,
      ...byArea.get(r),
      p: (byArea.get(r).b / byArea.get(r).a - 1) * 100,
    }));
    const remoteCompact = (remoteFig.box.clientWidth || 300) < 520;
    const s = svgIn(
      remoteFig.box,
      215,
      // FIX (mobile): narrower margins and fewer ticks so the axis labels do not collide
      { t: 10, r: remoteCompact ? 60 : 90, b: 30, l: Math.min(160, innerWidth * (remoteCompact ? 0.3 : 0.36)) },
      "Lollipop chart of percent change in hospitalisations by remoteness",
    );
    const x = d3.scaleLinear([Math.min(-10, d3.min(data, (d) => d.p) - 5), Math.max(30, d3.max(data, (d) => d.p) + 5)], [0, s.w]);
    const y = d3
      .scaleBand(
        data.map((d) => d.r),
        [0, s.h],
      )
      .padding(0.4);
    s.g
      .append("g")
      .attr("class", "ax")
      .attr("transform", `translate(0,${s.h})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(remoteCompact ? 3 : 6)
          .tickFormat((d) => d + "%"),
      );
    s.g
      .append("line")
      .attr("x1", x(0))
      .attr("x2", x(0))
      .attr("y1", 0)
      .attr("y2", s.h)
      .attr("stroke", C.ink)
      .attr("stroke-width", 2); // zero line
    const row = s.g
      .selectAll("g.row")
      .data(data)
      .join("g")
      .attr("class", "row")
      .attr("transform", (d) => `translate(0,${y(d.r) + y.bandwidth() / 2})`);
    row
      .append("line")
      .attr("x1", x(0))
      .attr("x2", (d) => x(d.p))
      .attr("stroke", C.ink)
      .attr("stroke-width", 4);
    row
      .append("circle")
      .attr("cx", (d) => x(d.p))
      .attr("r", 9)
      .attr("fill", C.ink)
      .attr("stroke", C.ink)
      .attr("stroke-width", 3);
    row
      .append("text")
      .attr("x", -10)
      .attr("y", 5)
      .attr("text-anchor", "end")
      .attr("font-size", 15)
      .text((d) => d.r);
    row
      .append("text")
      // FIX: a negative value is labelled to the right of the zero line, so it never runs into the row name on the left
      .attr("x", (d) => x(Math.max(d.p, 0)) + 16)
      .attr("text-anchor", "start")
      .attr("y", 5)
      .attr("font-weight", 700)
      .text((d) => pct(d.p));
    tipOn(row, (d) => `<b>${d.r}</b><br>${fmt(d.a)} → ${fmt(d.b)} cases`);
    return data;
  }

  // ---------- 6) remoteness RATES (Table 20, 2017-2021): the fair comparison, so it comes first in the chapter ----------
  // Encoding: position on a common zero-based axis; line style + marker shape differ so colour is never the only cue; direct labels.
  const STYLE = { Remote: { dash: null, width: 5, colour: C.ink }, Regional: { dash: "8 4", width: 3, colour: "#4a4a63" }, "Major Cities": { dash: "2 4", width: 4, colour: "#767676" } };
  function drawRemoteRates() {
    const have = REMOTE_AREAS.every((a) => remoteRates[a].length === REMOTE_YEARS.length);
    if (!have) {
      d3.select(remoteRateFig.box).selectAll("*").remove();
      d3.select(remoteRateFig.box).append("p").attr("class", "note").text("Remoteness rates are not available (data/road_trauma_rates.csv did not load).");
      return;
    }
    const compact = (remoteRateFig.box.clientWidth || 300) < 520;
    const s = svgIn(remoteRateFig.box, 300, { t: 16, r: compact ? 128 : 160, b: 34, l: 56 }, "Line chart of hospitalised injury rate per 100,000 by remoteness, 2017 to 2021: Remote highest, then Regional, then Major Cities");
    const x = d3.scaleLinear([2017, 2021], [0, s.w]);
    const y = d3.scaleLinear([0, 260], [s.h, 0]);
    s.g.append("g").attr("class", "ax").attr("transform", `translate(0,${s.h})`).call(d3.axisBottom(x).ticks(5).tickFormat(d3.format("d")));
    s.g.append("g").attr("class", "ax").call(d3.axisLeft(y).ticks(6));
    s.g.append("text").attr("x", -s.h / 2).attr("y", -42).attr("transform", "rotate(-90)").attr("text-anchor", "middle").attr("font-size", 13).text("Cases per 100,000 people");
    REMOTE_AREAS.forEach((area, i) => {
      const st = STYLE[area],
        pts = remoteRates[area];
      s.g.append("path").datum(pts).attr("fill", "none").attr("stroke", st.colour).attr("stroke-width", st.width).attr("stroke-dasharray", st.dash)
        .attr("d", d3.line().x((d) => x(d.year)).y((d) => y(d.v)));
      const dots = s.g.selectAll(".rr" + i).data(pts).join("circle").attr("cx", (d) => x(d.year)).attr("cy", (d) => y(d.v)).attr("r", 6)
        .attr("fill", "#fff").attr("stroke", st.colour).attr("stroke-width", 3)
        .attr("aria-label", (d) => `${area} ${d.year}: ${d.v.toFixed(0)} per 100,000`);
      tipOn(dots, (d) => `<b>${area} ${d.year}</b><br>${d.v.toFixed(1)} per 100,000`);
      const last = pts[pts.length - 1];
      // one-line label ("Regional 170") so the labels of the two close lines cannot overlap
      s.g.append("text").attr("x", x(2021) + 10).attr("y", y(last.v) + 5).attr("font-weight", 700).attr("font-size", compact ? 12 : 14).text(`${area} ${Math.round(last.v)}`);
    });
  }

  function draw() {
    const data = Object.keys(TILE_POS).map((state) => rowOf(state, year));
    drawMap(data);
    drawDrill();
    drawSparklines();
  }
  draw();
  drawRemoteRates();
  addTable(
    remoteRateFig,
    ["Year", ...REMOTE_AREAS],
    REMOTE_YEARS.map((y) => [y, ...REMOTE_AREAS.map((a) => remoteRates[a].find((p) => p.year === y)?.v?.toFixed(1) ?? "n/a")]),
  );
  const remoteData = drawRemoteness();
  addTable(
    remoteFig,
    ["Remoteness", "2011", "2021", "Change"],
    remoteData.map((d) => [d.r, fmt(d.a), fmt(d.b), pct(d.p)]),
  );
  onResize(() => {
    draw();
    drawRemoteRates();
    drawRemoteness();
  });
}
