/* ch8_actions.js | Chapter 8 "What can we do?": a Policymakers / General public switch and cards tagged FROM OUR DATA or ESTABLISHED PRACTICE.
   Every figure on a FROM OUR DATA card is computed from the CSV files below (nothing typed by hand). ESTABLISHED PRACTICE cards state clearly that this dataset does not test them.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { group } from "../config.js";
import { fmt, pct, traumaValue, announce } from "../utils.js";

const link = (n) => `<a href="#ch${n}">Chapter ${n}</a>`;

// Figures used on the cards, all read from the loaded data
function figures(D) {
  const cases = (y) => D.summary.find((d) => d.year === y)?.hospitalisations;
  const deaths = (y) => D.deaths?.find((d) => d.year === y)?.deaths;
  const cyc = (y) => d3.sum(D.share.filter((d) => d.year === y && group(d.road_user) === "Pedal cyclist"), (d) => d.hospitalisations);
  const ped = (y) => d3.sum(D.share.filter((d) => d.year === y && group(d.road_user) === "Pedestrian"), (d) => d.hospitalisations);
  const age = (y, a) => d3.sum(D.agesex.filter((d) => d.year === y && d.age_group === a), (d) => d.hospitalisations);
  const rate = (st) => D.state.find((d) => d.state === st && d.year === 2021)?.rate_per_100k;
  const ch = (a, b) => (a != null && b ? (a / b - 1) * 100 : null);
  const r0 = (v) => (v == null ? "n/a" : Math.round(v));
  const f1 = (v) => (v == null ? "n/a" : v.toFixed(1));
  return {
    c11: cases(2011), c21: cases(2021), cPct: ch(cases(2021), cases(2011)),
    d11: deaths(2011), d21: deaths(2021), dPct: ch(deaths(2021), deaths(2011)),
    cyc11: cyc(2011), cyc21: cyc(2021), cycPct: ch(cyc(2021), cyc(2011)), pedPct: ch(ped(2021), ped(2011)),
    a11: age(2011, "65-74"), a21: age(2021, "65-74"), aPct: ch(age(2021, "65-74"), age(2011, "65-74")),
    nt: r0(rate("NT")), qld: r0(rate("Qld")),
    remote: r0(traumaValue(D, "T20", 2021, "Remote")), major: r0(traumaValue(D, "T20", 2021, "Major Cities")),
    r65_17: f1(traumaValue(D, "T9", 2017, "65-74 years")), r65_21: f1(traumaValue(D, "T9", 2021, "65-74 years")),
  };
}

// tag: "data" = FROM OUR DATA, "practice" = ESTABLISHED PRACTICE
function cardsFor(F) {
  const policy = [
    { tag: "data", title: "Count the injuries, not only the deaths",
      why: `Road deaths ${pct(F.dPct)} between 2011 and 2021, but hospital cases ${pct(F.cPct)} (${fmt(F.c11)} to ${fmt(F.c21)}). Counting rules also changed in Victoria (2012) and NSW (2017). ${link(1)}`,
      know: "Hospitalised injuries reported yearly next to deaths, with the same counting rules in every state." },
    { tag: "data", title: "Measure how much people travel before judging risk",
      why: `Cyclist cases: ${pct(F.cycPct)} since 2011 (${fmt(F.cyc11)} to ${fmt(F.cyc21)}). The data cannot say whether people cycle more or whether it became more dangerous. ${link(3)}`,
      know: "Distance-travelled or bike-count data by mode of travel." },
    { tag: "data", title: "Compare places by rate, not by count",
      why: `In 2021 the Northern Territory had ${F.nt} cases per 100,000 people and Queensland ${F.qld}. By home area it was ${F.remote} in Remote areas against ${F.major} in Major Cities, although remote counts fell. ${link(5)}`,
      know: "Rates per 100,000 by state and remoteness, with population from the same year, and Victoria and NSW read with care." },
    { tag: "data", title: "Plan for an older road-using population",
      why: `Cases for ages 65–74 rose ${pct(F.aPct)} (${fmt(F.a11)} to ${fmt(F.a21)}) while their rate fell from ${F.r65_17} to ${F.r65_21} per 100,000 between 2017 and 2021. ${link(4)}`,
      know: "Age-specific rates tracked every year, next to the number of older people on the road." },
    { tag: "practice", title: "Design roads, vehicles and speeds that forgive mistakes",
      why: "The Safe System approach behind Australia’s National Road Safety Strategy 2021–30 assumes that people make mistakes and aims to keep crash forces survivable. This dataset does not test any treatment.",
      know: "Before-and-after injury counts and rates for each treatment, using the same counting rules." },
    { tag: "practice", title: "Protect people on bikes and on foot",
      why: `Separating or slowing traffic where people walk and cycle is widely used practice. Cyclist cases rose ${pct(F.cycPct)}, but this dataset cannot show which measures would help.`,
      know: "Injury rates per distance cycled, before and after each change." },
  ];
  const general = [
    { tag: "data", title: "Injuries are far more common than deaths",
      why: `In 2021 there were ${fmt(F.c21)} hospital cases from road crashes against ${fmt(F.d21)} deaths. Cases are up ${Math.round(F.cPct)}% since 2011 while deaths fell. ${link(1)}`,
      know: "Look at hospital figures as well as death figures when you read road-safety news." },
    { tag: "data", title: "Cyclist injuries are rising",
      why: `Cyclist cases ${pct(F.cycPct)} since 2011 (${fmt(F.cyc11)} to ${fmt(F.cyc21)}); pedestrian cases ${pct(F.pedPct)}. The data cannot say whether more people cycle or whether it became riskier. ${link(3)}`,
      know: "Ask your council for local bike counts and crash maps: they show whether risk changed where you ride." },
    { tag: "data", title: "Where you live matters",
      why: `In 2021 the rate was ${F.remote} cases per 100,000 in Remote areas against ${F.major} in Major Cities; the Northern Territory had ${F.nt} and Queensland ${F.qld}. ${link(5)}`,
      know: "Check your state’s injury rate per 100,000 people, not only the number of crashes." },
    { tag: "practice", title: "Slow down, especially where people walk and ride",
      why: "Lower speeds reduce the force in a crash, which is central to the Safe System approach. This dataset has no speed data.",
      know: "Keep to the limit and leave room when passing people on bikes." },
    { tag: "practice", title: "Wear a helmet and always buckle up",
      why: "Both are required by law in Australia and are widely used safety practice. This dataset does not record helmet or seatbelt use.",
      know: "Check that helmets fit and replace one after a crash." },
    { tag: "practice", title: "Avoid driving tired, distracted or impaired",
      why: "Widely used road-safety advice. This dataset records the injury, not its cause, so it does not test this advice.",
      know: "Plan breaks on long trips and put the phone away before you drive." },
  ];
  return { policy, general };
}

export function render(el, D) {
  const F = figures(D);
  const cards = cardsFor(F);
  const startAud = document.documentElement.dataset.aud === "gov" ? "policy" : "general"; // follow the chosen theme until the reader picks a tab
  let who = startAud,
    touched = false;

  const wrap = d3.select(el).append("div").attr("class", "card act-wrap");
  wrap.append("h3").text("Choose who you are");
  wrap.append("p").attr("class", "sub").text("Same evidence, different next steps.");
  const tabs = wrap.append("div").attr("class", "seg").attr("role", "group").attr("aria-label", "Choose who you are");
  const buttons = tabs
    .selectAll("button")
    .data([["policy", "Policymakers"], ["general", "General public"]])
    .join("button")
    .attr("class", "btn")
    .attr("type", "button")
    .text((d) => d[1])
    .on("click", (e, d) => {
      touched = true;
      who = d[0];
      draw();
      announce(`Showing next steps for: ${d[1]}`);
    });
  wrap.append("p").attr("class", "act-legend").html(
    '<span class="tag data">From our data</span> what this story shows <span class="tag practice">Established practice</span> widely used road-safety advice, not tested by this dataset',
  );
  const grid = wrap.append("div").attr("class", "act-grid");

  function draw() {
    buttons.attr("aria-pressed", (d) => d[0] === who);
    const sel = grid.selectAll("article.act").data(cards[who], (d) => d.title);
    const art = sel.join("article").attr("class", "act");
    art.html(
      (d) => `<span class="tag ${d.tag}">${d.tag === "data" ? "From our data" : "Established practice"}</span>
        <h4>${d.title}</h4>
        <p><b>Why:</b> ${d.why}</p>
        <p class="act-know"><b>${who === "policy" ? "How we would know" : "What you can do"}:</b> ${d.know}</p>`,
    );
  }
  draw();
  // switching theme changes the default tab, unless the reader already chose one
  document.addEventListener("audiencechange", (e) => {
    if (touched) return;
    who = e.detail === "gov" ? "policy" : "general";
    draw();
  });
}
