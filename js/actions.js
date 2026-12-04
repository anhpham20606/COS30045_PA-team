/* actions.js | The end of every chapter: key findings, ONE Suggested Recommendation and a 3-step Action Plan, all for this chapter's road user only.
   Each recommendation / step has a "Show on the chart" button: it scrolls to the story map, selects the data point it rests on, highlights that
   chart (others fade), and explains why the number there leads to the advice (js/chapter.js shows the banner with a Remove highlight button).
   Each also has a "Read the source" button with one sentence on how the article relates to the finding, an APA 7 in-text citation, and the
   chapter's reference list closes the section. Every figure comes from the CSV files through js/facts.js.
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js. */
import { COMMON_NOTE } from "./config.js";
import { REFS, makeCiter, refListHtml } from "./refs.js";
import { facts, topState } from "./facts.js";
import { fmt, pct } from "./utils.js";

const TAG = { data: ["DATA", "Follows from the charts"], practice: ["PRACTICE", "Established road-safety practice, not tested by this dataset"] };
const CHART = { trend: "the trend chart", age: "the age and sex chart", state: "the state chart", fn: "the First Nations chart" };
const tag = (t) => `<span class="tag ${t}" title="${TAG[t][1]}">${TAG[t][0]}</span>`;

export function buildPlan(host, D, ru, hooks) {
  const F = facts(D, ru.key), X = topState(D, ru.key, 2021), H = { fmt, pct };
  const cite = makeCiter();
  // one resolved record per item: id "rec", 0, 1, 2
  const items = [{ id: "rec", kind: "rec", ...ru.rec, tag: null }, ...ru.solution.map((s, i) => ({ id: String(i), kind: "step", n: i + 1, ...s }))].map((it) => {
    const ev = { ...it.ev, state: it.ev.state === "top" ? X.top.state : it.ev.state };
    return { ...it, ev, why: it.why(F, H, X), cite: cite(it.refs) };
  });
  const sources = (it) => it.refs.map((id) => `<li><a class="btn art" href="${REFS[id].url}" target="_blank" rel="noopener noreferrer" aria-label="Read the source: ${REFS[id].cite} (opens in a new tab)">Read the source ↗</a> <span class="why-src"><b>${REFS[id].cite}.</b> ${REFS[id].why}</span></li>`).join("");
  const btn = (it) => `<button type="button" class="btn show" data-item="${it.id}" aria-pressed="false" aria-label="Show on ${CHART[it.ev.chart]}: ${it.kind === "rec" ? "recommendation" : "step " + it.n}">Show on the chart ↑</button>`;
  const used = items.flatMap((i) => i.refs);

  host.innerHTML = `
    <div class="plan-head"><span class="badge">ACTION PLAN</span><h2 id="planH">What the ${ru.short.toLowerCase()} story means</h2></div>
    <div class="plan-grid">
      <section class="card finds" aria-labelledby="fh2"><h3 id="fh2">Key findings</h3><ul>${ru.finding(F, H).map((t) => `<li>${t}</li>`).join("")}</ul></section>
      <section class="card rec" aria-labelledby="rh2"><h3 id="rh2">Suggested recommendation</h3>
        <p class="rec-title">${items[0].title}</p><p>${items[0].text}</p>
        <p class="cite">${items[0].cite}</p>
        ${btn(items[0])}
        <ul class="srcs">${sources(items[0])}</ul></section>
    </div>
    <section class="card steps" aria-labelledby="sh2"><h3 id="sh2">Action plan, step by step</h3>
      <ol>${items.slice(1).map((it) => `<li><div class="step-main"><span class="step-n" aria-hidden="true">${it.n}</span><div>${tag(it.tag)} ${it.text} <span class="cite">${it.cite}</span></div></div>
        <div class="step-act">${btn(it)}</div><ul class="srcs">${sources(it)}</ul></li>`).join("")}</ol>
      <p class="gap"><b>Data to collect:</b> ${ru.gap}</p>
      <p class="cav">${COMMON_NOTE}</p></section>
    <section class="card refs-card" aria-labelledby="rfh"><h3 id="rfh">References</h3><ol class="refs">${refListHtml(["bitre2023b", ...used])}</ol></section>`;

  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  host.addEventListener("click", (e) => {
    const b = e.target.closest("button.show");
    if (!b) return;
    const it = byId[b.dataset.item];
    hooks.highlight({ chart: it.ev.chart, patch: { year: it.ev.year ?? 2021, age: it.ev.age ?? null, state: it.ev.state ?? null }, why: it.why, cite: it.cite, label: it.kind === "rec" ? "Recommendation" : `Step ${it.n}`, title: it.kind === "rec" ? it.title : it.text, id: it.id });
  });
  // mark the button of the active highlight (called by chapter.js)
  const mark = (id) => host.querySelectorAll("button.show").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.item === id)));
  return { mark, items };
}
