/* chapter.js | Builds ONE chapter page: header, story map (4 linked charts on a pixel road), the Action Plan below it, and wires the fixed LINKED VIEW bar,
   the "show on the chart" highlight and the URL (#/c/<slug>?y=2019&a=40-64&s=Female&st=NSW, so a view can be shared and the browser Back button works).
   One shared state object S per chapter: the bar, the charts, the highlight and the URL all read and write it.
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js. */
import { ROADUSERS, CHAPTERS, SMALL, COL, C, ICON, AGES, STATES } from "./config.js";
import { facts } from "./facts.js";
import { fmt } from "./utils.js";
import { announce } from "./utils.js";
import { mountCharts } from "./roaduser.js";
import { mountStoryMap } from "./storymap.js";
import { mountBar } from "./linkedbar.js";
import { buildPlan } from "./actions.js";
import { smallChart } from "./small.js"; // v20 part 3: the indexed chart above the tabs of #/c/small
import { chapterIndex, chapterBadge, actBadge, bridgeHtml, chapNavHtml } from "./arc.js"; // v20: one chapter order (CHAPTERS in js/config.js), badges, bridge

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let refocusTab = false; // set when a tab of #/c/small was used, so the page that replaces it puts the focus back on the open tab
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export { chapterIndex };

// v20: which road user does a chapter page show? Normal chapters: the road user with that slug. The merged page "small" shows vans, heavy or buses, chosen by ?ru=
// (default vans). Returns { chapter, ru } (ru = entry of ROADUSERS, so charts, facts and Action Plan stay exactly as before).
export function resolveRu(slug, query = new URLSearchParams()) {
  const chapter = CHAPTERS[chapterIndex(slug)];
  const pick = chapter?.slug === "small" ? (SMALL.includes(query.get("ru")) ? query.get("ru") : SMALL[0]) : slug;
  return { chapter, ru: ROADUSERS.find((r) => r.slug === pick) };
}

// Read the shared state from the URL query (invalid values are ignored, never trusted)
export function stateFromQuery(q = new URLSearchParams()) {
  const y = +q.get("y"), a = q.get("a"), s = q.get("s"), st = q.get("st");
  return { year: y >= 2011 && y <= 2021 ? y : 2021, age: AGES.includes(a) ? a : null, sex: ["Female", "Male"].includes(s) ? s : "All", state: STATES.includes(st) ? st : null, hl: null };
}
export function queryFromState(S) {
  const q = new URLSearchParams();
  if (S.year !== 2021) q.set("y", S.year);
  if (S.age) q.set("a", S.age);
  if (S.sex !== "All") q.set("s", S.sex);
  if (S.state) q.set("st", S.state);
  const t = q.toString();
  return t ? "?" + t : "";
}

export function mountChapter(host, D, slug, query) {
  const i = chapterIndex(slug), { chapter, ru } = resolveRu(slug, query), isSmall = chapter.slug === "small";
  const S = stateFromQuery(query);
  // ?ru= is kept in the URL on the merged page so a shared link opens the same group (the linked-view state follows it)
  const urlQuery = () => { const q = queryFromState(S); return isSmall ? `?ru=${ru.slug}${q ? "&" + q.slice(1) : ""}` : q; };
  // v20 part 3: tabs of the merged page = role="tablist" (roving tabindex, Left/Right/Home/End move focus, Enter/Space/click open the group). Each tab is a normal link to
  // #/c/small?ru=<group>&y=<current year>, so Back works, a shared link opens the same group and the selected YEAR travels with the tab (syncTabs() keeps the hrefs current).
  const tabHref = (slug) => `#/c/small?ru=${slug}${S.year !== 2021 ? "&y=" + S.year : ""}`;
  const tabs = isSmall ? `<div class="small-tabs" role="tablist" aria-label="Smaller groups: choose vans and utes, heavy transport or buses">${SMALL.map((s) => { const r = ROADUSERS.find((x) => x.slug === s), on = s === ru.slug; return `<a class="btn" role="tab" id="tab-${s}" href="${tabHref(s)}" aria-selected="${on}" tabindex="${on ? 0 : -1}" aria-controls="storymap plan">${esc(r.short)}</a>`; }).join("")}</div>` : "";
  const swatch = COL[ru.key] === C.yellow ? C.ink : COL[ru.key];
  const icon = ICON[ru.key] ? `<img class="px s-ico" src="assets/img/${ICON[ru.key]}.png" alt="">` : `<i class="s-sw" style="background:${swatch}" aria-hidden="true"></i>`;
  const F = facts(D, ru.key);
  const headline = ru.finding(F, { fmt, pct: (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v)) + "%" })[0];

  host.innerHTML = `<article class="chapter-page" data-slug="${slug}">
    ${isSmall ? `<section class="small-intro" aria-labelledby="hch">
      <header class="s-head">
        <a class="btn back" href="#/">◀ All chapters</a>
        <span class="badge">${chapterBadge(i)}</span><span class="badge badge-act">${esc(actBadge(chapter))}</span><h2 id="hch" tabindex="-1">${esc(chapter.title)}</h2>
      </header>
      <div id="smallChart"></div>
      <p class="small-note">These three groups are small, so read exact counts, not percentages.</p>
      ${tabs}
    </section>` : ""}
    <section class="stage fit" aria-labelledby="${isSmall ? "grpH" : "hch"}">
      <header class="s-head">
        ${isSmall ? `${icon}<h3 id="grpH" class="grp-h">${esc(ru.q)}</h3>` : `<a class="btn back" href="#/">◀ All chapters</a>
        <span class="badge">${chapterBadge(i)}</span><span class="badge badge-act">${esc(actBadge(chapter))}</span>${icon}<h2 id="hch" tabindex="-1">${esc(ru.q)}</h2>`}<ul class="kpis" aria-label="Key figures"></ul>
      </header>
      <p class="headline">${headline}</p>
      <div class="hl-banner" id="hlBanner" hidden tabindex="-1" role="region" aria-label="Highlight: why this data leads to the recommendation"></div>
      <div class="map" id="storymap">
        <svg class="road" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path class="t-outline"/><path class="t-kerb"/><path class="t-asphalt"/><path class="t-lit t-centre"/></svg>
        <span class="road-start" aria-hidden="true">START</span>
        <a class="road-end" href="#plan" data-skip-route="1">ACTION PLAN ▼</a>
        <img class="road-veh px" src="assets/img/${({ "Pedal cyclist": "bicycle", Pedestrian: "pedestrian", Motorcyclist: "scooter", "Car occupant": "car", "Pick-up / van": "suv", "Heavy transport": "truck", "Bus occupant": "bus" })[ru.key]}.png" alt="">
        <button type="button" class="btn road-pause" aria-pressed="false">❚❚ Pause</button>
      </div>
    </section>
    <section class="plan" id="plan" aria-labelledby="planH" tabindex="-1"></section>
    ${bridgeHtml(D, slug)}
    ${chapNavHtml(i)}</article>`;

  const stage = host.querySelector(".stage"), map = host.querySelector("#storymap"), banner = host.querySelector("#hlBanner");
  let smallApi = null, syncTabs = () => {};
  if (isSmall) {
    // the story map (and the Action Plan below it) is the tab panel of the open tab
    map.setAttribute("role", "tabpanel"); map.setAttribute("aria-labelledby", `tab-${ru.slug}`);
    smallApi = smallChart(host.querySelector("#smallChart"), D, ru.slug);
    const list = host.querySelector('[role="tablist"]'), tabEls = [...list.querySelectorAll('[role="tab"]')];
    syncTabs = () => tabEls.forEach((t) => t.setAttribute("href", tabHref(t.id.replace("tab-", "")))); // keep ?y= in every tab link
    list.addEventListener("click", () => { refocusTab = true; });
    list.addEventListener("keydown", (e) => {
      const at = tabEls.indexOf(document.activeElement), go = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabEls.length - 1 }[e.key];
      if (e.key === " " && at >= 0) { e.preventDefault(); refocusTab = true; tabEls[at].click(); return; } // Space opens the tab like Enter (the tab is a link)
      if (go === undefined || at < 0) return;
      e.preventDefault();
      const nx = tabEls[(go + tabEls.length) % tabEls.length];
      tabEls.forEach((t) => t.setAttribute("tabindex", t === nx ? 0 : -1)); nx.focus(); // arrows move focus (manual activation: Enter / Space / click opens, so Back is not flooded)
    });
    list.addEventListener("keydown", (e) => { if (e.key === "Enter") refocusTab = true; });
  }
  const barHost = document.getElementById("bar");
  let bar = null, urlTimer = 0, sm = null, planApi = null, redrawTimer = 0;

  // ----- charts + state -----
  const ctl = mountCharts(map, D, ru, S, {
    kpis: host.querySelector(".kpis"),
    onState: () => {
      bar?.sync();
      syncTabs(); // v20: the selected year travels with the tabs
      applyHlUi();
      clearTimeout(urlTimer);
      urlTimer = setTimeout(() => history.replaceState(null, "", `#/c/${slug}${urlQuery()}`), 150); // shareable URL, no new history entry per click
    },
  });
  ctl.cards.forEach((c, k) => c.insertAdjacentHTML("afterbegin", `<span class="gate" aria-hidden="true">${k + 1}</span>`));
  sm = mountStoryMap(map, ctl.cards, { sprite: ({ "Pedal cyclist": "bicycle", Pedestrian: "pedestrian", Motorcyclist: "scooter", "Car occupant": "car", "Pick-up / van": "suv", "Heavy transport": "truck", "Bus occupant": "bus" })[ru.key], aspect: 1.5, onLayout: () => { clearTimeout(redrawTimer); redrawTimer = setTimeout(() => ctl.redraw(), 60); } });

  // ----- fixed LINKED VIEW bar -----
  barHost.hidden = false;
  bar = mountBar(barHost, S, ctl);

  // ----- highlight -----
  function applyHlUi() {
    const hl = S.hl;
    map.classList.toggle("hl-on", !!hl);
    ctl.cards.forEach((c) => c.classList.toggle("is-hl", !!hl && c.dataset.chart === hl.chart));
    if (!hl) { banner.hidden = true; planApi?.mark(null); }
  }
  function highlight(h) {
    S.hl = { chart: h.chart, id: h.id };
    banner.innerHTML = `<div><b class="hl-tag">${esc(h.label)}</b> <span class="hl-what">${h.title}</span></div>
      <p><b>Why this spot:</b> ${h.why} <span class="cite">${h.cite}</span></p>
      <button type="button" class="btn hl-clear">✕ Remove highlight</button>`;
    banner.hidden = false;
    banner.querySelector(".hl-clear").addEventListener("click", clearHl);
    ctl.set({ ...h.patch }, `Highlighted: ${h.label}. ${h.why}`); // state change redraws the charts with the ring / band
    planApi.mark(h.id);
    stage.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
    setTimeout(() => banner.focus({ preventScroll: true }), reduced() ? 0 : 450);
  }
  function clearHl() {
    S.hl = null;
    ctl.set({}, "Highlight removed");
    document.getElementById("plan")?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  }
  const onKey = (e) => { if (e.key === "Escape" && S.hl) clearHl(); };
  addEventListener("keydown", onKey);

  planApi = buildPlan(host.querySelector("#plan"), D, ru, { highlight });

  return {
    sm,
    ru, chapter, // v20: js/main.js reads these for the title, the announcement and the intro sprite
    focus() {
      if (isSmall && refocusTab) { refocusTab = false; host.querySelector('[role="tab"][aria-selected="true"]').focus({ preventScroll: true }); return; } // after a tab was used
      host.querySelector("#hch").focus({ preventScroll: true });
    },
    destroy() {
      smallApi?.destroy();
      clearTimeout(urlTimer); clearTimeout(redrawTimer);
      removeEventListener("keydown", onKey);
      sm?.destroy(); bar?.destroy();
      barHost.hidden = true;
      host.innerHTML = "";
    },
  };
}
