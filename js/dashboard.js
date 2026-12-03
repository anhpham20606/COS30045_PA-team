/* dashboard.js | "Explore the data": filters (year, road user, sex, age group, cases or share) drive four KPI cards and four linked charts.
   Data: data/national_year_roaduser_age_sex.csv (national hospital cases). Counts are cases, not people, and not risk.
   Click a bar to filter the other charts; click it again to clear. Keyboard: Tab to a chart, arrow keys between marks, Enter or Space to filter.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { C, COL, AGES, SEX_COL } from "./config.js";
import { fmt, pct, makeFig, addTable, svgIn, tipOn, onResize, announce } from "./utils.js";

// ---------- constants ----------
const USERS = ["Car occupant", "Motorcyclist", "Pedal cyclist", "Pedestrian", "Other"]; // 5 groups (pick-up/van, heavy transport, bus and unknown are in "Other")
const USER_COL = { ...COL, Other: COL["Other / unknown"] };
const SEXES = ["Male", "Female"];
const YEARS = d3.range(2011, 2022);
const BREAKS = [[2012, "Vic counting change"], [2017, "NSW counting change"]]; // BITRE data dictionary
const userOf = (name) =>
  /^Car/.test(name) ? "Car occupant" : ["Motorcyclist", "Pedal cyclist", "Pedestrian"].includes(name) ? name : "Other";

export function render(root, D) {
  // one row per year x age x sex x road-user group
  const rows = D.agesex.map((d) => ({ year: d.year, age: d.age_group, sex: d.sex, user: userOf(d.road_user), n: d.hospitalisations }));
  const fresh = () => ({ year: 2021, users: new Set(USERS), sex: "All", age: "All", mode: "count" });
  let S = fresh();

  // rows that pass the current filters; `skip` lists filters to ignore (a chart ignores the filter it lets you set)
  const match = (d, skip = []) =>
    (skip.includes("year") || d.year === S.year) &&
    (skip.includes("user") || S.users.has(d.user)) &&
    (skip.includes("sex") || S.sex === "All" || d.sex === S.sex) &&
    (skip.includes("age") || S.age === "All" || d.age === S.age);
  const total = (skip = [], extra = () => true) => d3.sum(rows.filter((d) => match(d, skip) && extra(d)), (d) => d.n);
  const allIn = (year) => d3.sum(rows.filter((d) => d.year === year), (d) => d.n); // national total for a year, no filters
  const isFiltered = () => S.users.size < USERS.length || S.sex !== "All" || S.age !== "All";

  // ---------- layout ----------
  const dash = d3.select(root).append("div").attr("class", "dash");
  const side = dash.append("aside").attr("class", "card dash-side").attr("aria-label", "Filters");
  const main = dash.append("div").attr("class", "dash-main");

  // filters
  const head = side.append("div").attr("class", "dash-head");
  head.append("h3").text("Filters");
  head.append("button").attr("class", "btn").attr("type", "button").text("Reset").on("click", () => {
    S = fresh();
    syncControls();
    update("Filters reset");
  });

  const yearId = "dashYear",
    ageId = "dashAge";
  side.append("label").attr("class", "dash-lab").attr("for", yearId).text("Year");
  const yearSel = side.append("select").attr("id", yearId).on("change", () => {
    S.year = +yearSel.property("value");
    update();
  });
  yearSel.selectAll("option").data(YEARS.slice().reverse()).join("option").attr("value", (d) => d).text((d) => d);

  const userSet = side.append("fieldset").attr("class", "dash-set");
  userSet.append("legend").text("Road user");
  const userBoxes = userSet
    .selectAll("label")
    .data(USERS)
    .join("label")
    .attr("class", "dash-opt");
  userBoxes.append("input").attr("type", "checkbox").attr("value", (d) => d).on("change", (e, d) => {
    if (e.target.checked) S.users.add(d);
    else if (S.users.size > 1) S.users.delete(d);
    else e.target.checked = true; // keep at least one road user selected
    update();
  });
  userBoxes.append("i").attr("aria-hidden", "true").style("background", (d) => USER_COL[d]);
  userBoxes.append("span").text((d) => d);

  const sexSet = side.append("fieldset").attr("class", "dash-set");
  sexSet.append("legend").text("Sex");
  const sexRadios = sexSet.selectAll("label").data(["All", "Male", "Female"]).join("label").attr("class", "dash-opt");
  sexRadios.append("input").attr("type", "radio").attr("name", "dashSex").attr("value", (d) => d).on("change", (e, d) => {
    S.sex = d;
    update();
  });
  sexRadios.append("span").text((d) => d);

  side.append("label").attr("class", "dash-lab").attr("for", ageId).text("Age group");
  const ageSel = side.append("select").attr("id", ageId).on("change", () => {
    S.age = ageSel.property("value");
    update();
  });
  ageSel.selectAll("option").data(["All", ...AGES]).join("option").attr("value", (d) => d).text((d) => (d === "All" ? "All ages" : d));

  const modeSet = side.append("fieldset").attr("class", "dash-set");
  modeSet.append("legend").text("Show");
  const modeBtns = modeSet.append("div").attr("class", "seg").selectAll("button").data([["count", "Cases"], ["share", "Share %"]]).join("button")
    .attr("class", "btn").attr("type", "button").text((d) => d[1])
    .on("click", (e, d) => {
      S.mode = d[0];
      update(`Showing ${d[1]}`);
    });

  // status line, KPI cards, four figures
  const status = main.append("p").attr("class", "dash-status").attr("role", "status");
  const kpiBox = main.append("div").attr("class", "dkpis");
  const grid = main.append("div").attr("class", "dash-grid");
  const figLine = makeFig(grid.node(), {
    title: "Cases over time",
    sub: "Hospital cases per year with the current filters. The selected year is violet. Axis starts at zero.",
    cls: "dchart",
  });
  const figUser = makeFig(grid.node(), {
    title: "Who is hurt",
    sub: "By road user in the selected year. Click a bar to filter the other charts.",
    cls: "dchart",
  });
  const figAge = makeFig(grid.node(), {
    title: "Which ages",
    sub: "By age group in the selected year. Click a bar to filter. Age groups have unequal widths, so counts are not comparable across groups.",
    cls: "dchart",
  });
  const figSex = makeFig(grid.node(), {
    title: "Men and women",
    sub: "By sex in the selected year. Click a bar to filter. Unknown sex (a handful of cases) is left out here but kept in totals.",
    cls: "dchart",
  });

  // ---------- helpers ----------
  const val = (n, base) => (S.mode === "share" ? (base ? n / base : 0) : n); // bars: share of the chart's own total
  const label = (v) => (S.mode === "share" ? d3.format(".1%")(v) : fmt(v));
  const axisFmt = (v) => (S.mode === "share" ? d3.format(".0%")(v) : fmt(v));

  // keep a figure's "View data table" open state while it is rebuilt
  function refreshTable(fig, headRow, body) {
    const old = fig.f.select("details");
    const wasOpen = !old.empty() && old.property("open"); // first draw: no table yet
    old.remove();
    addTable(fig, headRow, body);
    if (wasOpen) fig.f.select("details").property("open", true);
  }
  // A11Y: bar marks are buttons (Enter or Space applies the filter)
  const activate = (sel, fn) => {
    sel.attr("role", "button").on("click.dash", (e, d) => fn(d)).on("keydown.dash", (e, d) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fn(d);
      }
    });
  };

  // ---------- chart 1: cases over time ----------
  function drawLine() {
    const series = YEARS.map((y) => {
      const n = total(["year"], (d) => d.year === y);
      return { year: y, n, v: S.mode === "share" ? (allIn(y) ? n / allIn(y) : 0) : n };
    });
    const s = svgIn(figLine.box, 300, { t: 48, r: 24, b: 34, l: 64 }, "Line chart of hospital cases per year, 2011 to 2021, with the current filters");
    const x = d3.scaleLinear().domain([2011, 2021]).range([0, s.w]);
    const y = d3.scaleLinear().domain([0, d3.max(series, (d) => d.v) || 1]).nice().range([s.h, 0]);
    s.g.append("g").attr("class", "ax").attr("transform", `translate(0,${s.h})`).call(d3.axisBottom(x).tickValues([2012, 2014, 2016, 2018, 2020]).tickFormat(d3.format("d")));
    s.g.append("g").attr("class", "ax").call(d3.axisLeft(y).ticks(5).tickFormat(axisFmt));
    // series breaks (Victoria 2012, NSW 2017): dashed lines + labels, so a later drop is not read as safer roads
    BREAKS.forEach(([yr, text], i) => {
      s.g.append("line").attr("x1", x(yr)).attr("x2", x(yr)).attr("y1", i ? -16 : -30).attr("y2", s.h).attr("stroke", C.ink).attr("stroke-dasharray", "4 4");
      s.g.append("text").attr("x", x(yr)).attr("y", i ? -20 : -34).attr("text-anchor", x(yr) > s.w - 70 ? "end" : "middle").style("font-size", "13px").text(text);
    });
    s.g.append("path").datum(series).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 3)
      .attr("d", d3.line().x((d) => x(d.year)).y((d) => y(d.v)));
    const dots = s.g.selectAll("circle.pt").data(series).join("circle").attr("class", "pt")
      .attr("cx", (d) => x(d.year)).attr("cy", (d) => y(d.v))
      .attr("r", (d) => (d.year === S.year ? 8 : 6))
      .attr("fill", (d) => (d.year === S.year ? C.acc : "#fff")).attr("stroke", C.ink).attr("stroke-width", 2.5)
      .style("cursor", "pointer");
    activate(dots, (d) => {
      S.year = d.year;
      update(`Year ${d.year}`);
    });
    tipOn(dots, (d) => `<b>${d.year}</b><br>${fmt(d.n)} cases${S.mode === "share" ? `<br>${d3.format(".1%")(d.v)} of all national cases` : ""}`);
    dots.attr("aria-pressed", (d) => d.year === S.year);
    refreshTable(figLine, ["Year", "Cases (current filters)", ...(S.mode === "share" ? ["Share of all national cases"] : [])],
      series.map((d) => [d.year, fmt(d.n), ...(S.mode === "share" ? [d3.format(".1%")(d.v)] : [])]));
  }

  // ---------- horizontal bar chart used by the other three ----------
  // items: [{key, n, fill}], selected: (key) => bool, onPick: (key) => void
  function drawBars(fig, items, selected, onPick, name, active) {
    const base = d3.sum(items, (d) => d.n);
    const data = items.map((d) => ({ ...d, v: val(d.n, base) }));
    const h = data.length * 46 + 16;
    const s = svgIn(fig.box, h, { t: 8, r: 78, b: 8, l: 108 }, `Bar chart: ${name}`);
    const x = d3.scaleLinear().domain([0, d3.max(data, (d) => d.v) || 1]).range([0, s.w]);
    const y = d3.scaleBand().domain(data.map((d) => d.key)).range([0, s.h]).padding(0.28);
    s.g.selectAll("text.cat").data(data).join("text").attr("class", "cat").attr("x", -10).attr("y", (d) => y(d.key) + y.bandwidth() / 2)
      .attr("dy", "0.35em").attr("text-anchor", "end").style("font-size", "15px").text((d) => d.key);
    const bars = s.g.selectAll("rect.bar").data(data).join("rect").attr("class", "bar")
      .attr("x", 0).attr("y", (d) => y(d.key)).attr("height", y.bandwidth()).attr("width", (d) => Math.max(2, x(d.v)))
      .attr("fill", (d) => d.fill).attr("stroke", C.ink).attr("stroke-width", 2)
      .attr("opacity", (d) => (selected(d.key) ? 1 : 0.22)).style("cursor", "pointer");
    s.g.selectAll("text.val").data(data).join("text").attr("class", "val").attr("x", (d) => x(d.v) + 8).attr("y", (d) => y(d.key) + y.bandwidth() / 2)
      .attr("dy", "0.35em").style("font-weight", 700).style("font-size", "14px").style("opacity", (d) => (selected(d.key) ? 1 : 0.5)).text((d) => label(d.v));
    activate(bars, (d) => onPick(d.key));
    tipOn(bars, (d) => `<b>${d.key}</b><br>${fmt(d.n)} cases<br>${d3.format(".1%")(base ? d.n / base : 0)} of the cases shown`);
    bars.attr("aria-pressed", (d) => active && selected(d.key)); // pressed only while this chart is filtering
    refreshTable(fig, [name, "Cases", "Share of cases shown"], data.map((d) => [d.key, fmt(d.n), d3.format(".1%")(base ? d.n / base : 0)]));
  }

  function drawUser() {
    const items = USERS.map((k) => ({ key: k, n: total(["user"], (d) => d.user === k), fill: USER_COL[k] }));
    drawBars(figUser, items, (k) => S.users.has(k), (k) => {
      S.users = S.users.size === 1 && S.users.has(k) ? new Set(USERS) : new Set([k]);
      update(S.users.size === USERS.length ? "Road user filter cleared" : `Road user: ${k}`);
    }, "Road user", S.users.size < USERS.length);
  }
  function drawAge() {
    const items = AGES.map((k) => ({ key: k, n: total(["age"], (d) => d.age === k), fill: C.slate }));
    drawBars(figAge, items, (k) => S.age === "All" || S.age === k, (k) => {
      S.age = S.age === k ? "All" : k;
      update(S.age === "All" ? "Age filter cleared" : `Age group: ${k}`);
    }, "Age group", S.age !== "All");
  }
  function drawSex() {
    const items = SEXES.map((k) => ({ key: k, n: total(["sex"], (d) => d.sex === k), fill: SEX_COL[k] }));
    drawBars(figSex, items, (k) => S.sex === "All" || S.sex === k, (k) => {
      S.sex = S.sex === k ? "All" : k;
      update(S.sex === "All" ? "Sex filter cleared" : `Sex: ${k}`);
    }, "Sex", S.sex !== "All");
  }

  // ---------- KPI cards + status ----------
  function drawKpis() {
    const n = total(),
      n11 = total(["year"], (d) => d.year === 2011);
    const male = total(["sex"], (d) => d.sex === "Male"),
      female = total(["sex"], (d) => d.sex === "Female"),
      allSex = total(["sex"]);
    const top = USERS.map((k) => [k, total(["user"], (d) => d.user === k)]).filter(([k]) => S.users.has(k)).sort((a, b) => b[1] - a[1])[0];
    const sexName = S.sex === "Female" ? "women" : "men";
    const sexN = S.sex === "Female" ? female : male;
    const cards = [
      [fmt(n), `cases in ${S.year}`],
      S.year === 2011 ? ["2011", "is the baseline year"] : [n11 ? pct((n / n11 - 1) * 100) : "n/a", `vs 2011 (${fmt(n11)})`],
      [allSex ? Math.round((sexN / allSex) * 100) + "%" : "n/a", S.sex === "All" ? "of these cases are men" : `of cases with these filters are ${sexName}`],
      [top && n ? Math.round((top[1] / n) * 100) + "%" : "n/a", top ? `are ${top[0].toLowerCase()} (largest group)` : "no cases"],
    ];
    kpiBox.selectAll("div.dkpi").data(cards).join("div").attr("class", "dkpi")
      .html((d) => `<span class="dkpi-n">${d[0]}</span><span class="dkpi-l">${d[1]}</span>`);

    const parts = [];
    if (S.users.size < USERS.length) parts.push(`road user: ${USERS.filter((u) => S.users.has(u)).join(", ")}`);
    if (S.sex !== "All") parts.push(`sex: ${S.sex.toLowerCase()}`);
    if (S.age !== "All") parts.push(`age: ${S.age}`);
    status.text(isFiltered() ? `Filters applied (${parts.join("; ")}). Showing ${fmt(n)} cases for ${S.year}.` : `No filters applied. Showing all national cases for ${S.year}.`);
  }

  // ---------- keep controls and charts in step ----------
  function syncControls() {
    yearSel.property("value", S.year);
    ageSel.property("value", S.age);
    userBoxes.select("input").property("checked", (d) => S.users.has(d));
    sexRadios.select("input").property("checked", (d) => d === S.sex);
    modeBtns.attr("aria-pressed", (d) => d[0] === S.mode);
  }
  function update(say) {
    syncControls();
    drawKpis();
    drawLine();
    drawUser();
    drawAge();
    drawSex();
    if (say) announce(say);
  }
  update();
  onResize(() => update());
}
