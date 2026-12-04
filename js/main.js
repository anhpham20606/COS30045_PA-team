/* main.js | Boots the site: loads the CSV files, builds navigation and footer, and shows the page that the URL asks for (overview, one chapter, or Explore).
   Pages (hash routes, js/router.js): #/  ·  #/c/<slug>  ·  #/explore. Chapters: js/chapter.js (story map, linked bar, action plan). Overview: js/home.js, js/narrative.js.
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { CHAPTERS } from "./config.js";
import { loadAll } from "./data.js";
import { initTransitions, playIntro, cancelIntro } from "./transitions.js";
import { initEndScene } from "./endscene.js";
import { initAudience } from "./audience.js";
import { startRouter } from "./router.js";
import { mountChapter, resolveRu } from "./chapter.js";
import { mountContext } from "./context.js";
import { chapterIndex, initTrail, setTrail, trackFinale } from "./arc.js"; // v20: story arc (chapter order = CHAPTERS in js/config.js)
import { initHome } from "./home.js";
import { buildFooter } from "./footer.js";
import * as dash from "./dashboard.js";
import { introChart, finale } from "./narrative.js";
import { announce } from "./utils.js";

const $ = (id) => document.getElementById(id);
const views = { home: $("viewHome"), chapter: $("viewChapter"), explore: $("viewExplore") };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const TITLE = "Beyond the Fatality Numbers: Who Is Being Hurt on Australia's Roads? (2011–2021)";

// ---------- navigation: Overview, one cone per chapter (CHAPTERS), Explore ----------
const links = $("navLinks");
links.insertAdjacentHTML("beforeend", `<a href="#/" data-route="home" aria-label="Overview"><img class="px" src="assets/img/traffic_light.png" alt=""><span class="lbl">Overview</span></a>`);
CHAPTERS.forEach((c, i) => links.insertAdjacentHTML("beforeend", `<a href="#/c/${c.slug}" data-route="c/${c.slug}" aria-label="Chapter ${i + 1}: ${c.short}"><img class="px" src="assets/img/traffic_cone.png" alt=""><span>${i + 1}</span><span class="lbl">${c.short}</span></a>`));
links.insertAdjacentHTML("beforeend", `<a class="nav-explore" href="#/explore" data-route="explore" aria-label="Explore the data (dashboard)"><span class="lbl">Explore</span></a>`);
const setNav = (key) => links.querySelectorAll("a").forEach((a) => (a.dataset.route === key ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
// publish the sticky nav height so the chapter stage fits exactly one window (css/chapter.css --navh)
const navEl = $("nav"), setNavH = () => document.documentElement.style.setProperty("--navh", navEl.offsetHeight + "px");
if (typeof ResizeObserver === "function") new ResizeObserver(setNavH).observe(navEl);
setNavH();
buildFooter($("siteFooter"));
initTrail($("trail")); // progress trail: hook - when - where - who - action (aria-current="step" on the current one, every page)
initTransitions();
initEndScene();
initAudience();
// "skip to content" and "ACTION PLAN" are in-page anchors, not routes
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-skip-route]");
  if (!a) return;
  e.preventDefault();
  const t = document.querySelector(a.getAttribute("href"));
  t?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  t?.focus?.({ preventScroll: true });
});

function show(name, page = name) {
  Object.entries(views).forEach(([k, el]) => (el.hidden = k !== name));
  const v = $("view");
  v.classList.remove("route-in");
  void v.offsetWidth; // restart the short page-in animation (css/chapter.css; off with reduced motion)
  v.classList.add("route-in");
  document.body.dataset.page = page; // "context" = a chapter page without the fixed linked-view bar (no bottom padding for it, css/chapter.css)
}

loadAll()
  .then((D) => {
    try { introChart(D); finale(D); initHome(D); } catch (e) { console.error(e); }
    let current = null, exploreDone = false, stopTrack = () => {};
    startRouter((r, { sameChapterQuery }) => {
      current?.destroy();
      current = null;
      stopTrack(); stopTrack = () => {};
      cancelIntro();
      // v20: the old vans / heavy / buses chapters were merged into #/c/small; old links keep working (the linked-view query is kept)
      if (r.name === "chapter" && ["vans", "heavy", "buses"].includes(r.slug)) { const q = new URLSearchParams(r.query); q.set("ru", r.slug); location.replace(`#/c/small?${q}`); return; }
      if (r.name === "chapter" && chapterIndex(r.slug) < 0) { location.replace("#/"); return; }
      if (!(sameChapterQuery && r.slug === "small")) window.scrollTo(0, 0); // v20: switching tabs on #/c/small keeps the reading position
      if (r.name === "chapter") {
        const i = chapterIndex(r.slug), ch = CHAPTERS[i], isCtx = ch.type === "context", { ru } = resolveRu(r.slug, r.query);
        const title = ch.slug === "small" ? `${ch.title}: ${ru.short}` : ch.type === "roaduser" ? ru.q : ch.title; // v20: the open group is part of the title and the announcement
        show("chapter", isCtx ? "context" : "chapter");
        setNav("c/" + r.slug);
        setTrail(ch.act);
        document.title = `${title} | Hospitalised road-crash injuries in Australia`;
        try {
          current = isCtx ? mountContext(views.chapter, D, r.slug) : mountChapter(views.chapter, D, r.slug, r.query);
        } catch (e) {
          console.error(e);
          views.chapter.innerHTML = '<div class="card"><b>Oops, the road is closed.</b> This chapter could not load. <a href="#/">Back to the overview</a></div>';
          return;
        }
        announce(`Chapter ${i + 1} of ${CHAPTERS.length}: ${title}`);
        if (sameChapterQuery) current.focus();
        // the intro vehicle is only for road-user pages (context pages have none: TRANS has no entry); the merged page uses the sprite of the selected group
        else playIntro({ slug: ch.slug === "small" ? ru.slug : r.slug, title: `Chapter ${i + 1}: ${title}`, sub: isCtx ? "" : "Follow the road: four charts, then the action plan" }).then((why) => { if (why !== "cancelled") current?.focus(); });
      } else if (r.name === "explore") {
        show("explore");
        setNav("explore");
        setTrail("action"); // Explore is the hands-on step after the finale
        document.title = "Explore the data | Hospitalised road-crash injuries in Australia";
        if (!exploreDone) {
          exploreDone = true;
          try { dash.render(document.querySelector("#viewExplore .dash-root"), D); } catch (e) { console.error(e); document.querySelector("#viewExplore .dash-root").innerHTML = '<div class="card"><b>Oops, the dashboard could not load.</b> Please refresh the page.</div>'; }
        }
        $("hExplore").focus({ preventScroll: true });
      } else {
        show("home");
        setNav("home");
        document.title = TITLE;
        // v20: #/?at=finale (trail, last bridge) scrolls to the finale; otherwise the trail follows the scroll (Hook at the top, Action at the finale)
        const toFinale = r.query.get("at") === "finale", fin = $("finale");
        setTrail(toFinale ? "action" : "hook");
        stopTrack = trackFinale();
        if (toFinale && fin) { fin.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }); $("fh").setAttribute("tabindex", "-1"); $("fh").focus({ preventScroll: true }); }
      }
    });
  })
  .catch((e) => {
    console.error(e);
    $("view").insertAdjacentHTML("afterbegin", '<div class="card"><b>Oops, the road is closed.</b> The data could not load. Please refresh the page.</div>');
  });
