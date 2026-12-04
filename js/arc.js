/* arc.js | The story arc (v20): Hook -> When -> Where -> Who -> Action. Builds the slim PROGRESS TRAIL under the top nav, the BRIDGE (what we found + the question it raises +
   Next button) that closes every step, the CHAPTER n / N and ACT badges, and the previous link of the chapter pages. The order itself lives in ONE place: CHAPTERS in js/config.js.
   Every number in a bridge is computed from the CSV files (facts.js), never typed here.
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js (prompt P20). */
import { CHAPTERS, ACTS, ARC, HOOK_ACT, actChip, HOOK_BRIDGE, FINALE_HREF } from "./config.js";
import { facts, remotenessChange, casesIn, deathsIn } from "./facts.js";
import { fmt, pct } from "./utils.js";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const chapterIndex = (slug) => CHAPTERS.findIndex((c) => c.slug === slug);
export const actOf = (ch) => ACTS.find((a) => a.id === ch.act);

// Helpers handed to the bridgeText() functions of CHAPTERS (they only read the CSV data)
const K = { fmt, pct, facts, remotenessChange, casesIn, deathsIn, monthVal: (D, y, m) => D.monthly.find((d) => d.year === y && d.month_num === m)?.hospitalisations };

// ---------- badges: "CHAPTER 3 / 7" and "ACT 3 · WHO · Cyclists" (context chapters: "ACT 1 · WHEN") ----------
export const chapterBadge = (i) => `CHAPTER ${i + 1} / ${CHAPTERS.length}`;
export function actBadge(ch, groupShort) {
  const a = actOf(ch);
  return `${actChip(a)}${ch.type === "roaduser" ? " · " + (groupShort || ch.short) : ""}`; // ACT numbering comes from ACTS (js/config.js)
}

// ---------- bridge: finding + question + Next button, at the END of a step ----------
// from = "hook" (end of the opening) or a chapter slug. The Next button goes to the next chapter, and from the last chapter to the finale.
export function bridgeHtml(D, from) {
  const i = from === "hook" ? -1 : chapterIndex(from), src = from === "hook" ? HOOK_BRIDGE : CHAPTERS[i], next = CHAPTERS[i + 1];
  let b;
  try { b = src.bridgeText(D, K); } catch (e) { console.error(e); b = { finding: "", question: "" }; } // a missing file must not break the page
  const href = next ? `#/c/${next.slug}` : FINALE_HREF, label = next ? `Next: ${next.short}` : "Next: the finale";
  const tag = from === "hook" ? `BRIDGE · ${HOOK_ACT.label} TO ${actChip(ACTS[0])}` : `BRIDGE · ${actChip(actOf(src))}`;
  return `<aside class="bridge" aria-labelledby="bridgeT-${from}">
    <span class="bridge-tag" id="bridgeT-${from}">${tag}</span>
    ${b.finding ? `<p class="bridge-find"><b>What we found.</b> ${b.finding}</p>` : ""}
    <p class="bridge-q"><b>The question it raises.</b> ${b.question}</p>
    <a class="btn big bridge-next" href="${href}" rel="next">${esc(label)} ▶</a></aside>`;
}

// ---------- previous / all chapters buttons (Next lives in the bridge) ----------
export function chapNavHtml(i) {
  const prev = CHAPTERS[i - 1];
  return `<nav class="chap-nav" aria-label="Chapter navigation">
    ${prev ? `<a class="btn" href="#/c/${prev.slug}" rel="prev">◀ ${i}. ${esc(prev.short)}</a>` : `<a class="btn" href="#/" rel="prev">◀ The hook</a>`}
    <a class="btn" href="#/">All chapters</a>
    <a class="btn" href="#/explore">Explore the data</a></nav>`;
}

// ---------- progress trail: hook - when - where - who - action ----------
// Each step is a normal link (one Tab stop each) and the current one carries aria-current="step". Present on every page (index.html: <nav id="trail">).
// The step numbers are the ACT numbers from ACTS (When = 1 ... Action = 4), the same as the "ACT n" chip; the Hook (prologue) shows a dot instead of a number.
const STEPS = ARC.map((a) => ({ id: a.id, n: a.n, label: a.label[0] + a.label.slice(1).toLowerCase(), href: a.id === "hook" ? "#/" : a.id === "action" ? FINALE_HREF : `#/c/${CHAPTERS.find((c) => c.act === a.id).slug}` }));
let trailEl = null;
export function initTrail(host) {
  trailEl = host;
  if (!host) return;
  host.innerHTML = `<ol class="trail-list">${STEPS.map((s, k) => `<li><a href="${s.href}" data-step="${s.id}" aria-label="${s.n ? `Act ${s.n}: ${s.label}` : "The hook, before act 1"}"><span class="tr-n" aria-hidden="true">${s.n || "•"}</span><span class="tr-l">${s.label}</span></a></li>`).join("")}</ol>`;
  // publish the trail height so sticky offsets and the one-screen chapter stage stay exact (css/chapter.css --trailh)
  const pub = () => document.documentElement.style.setProperty("--trailh", host.offsetHeight + "px");
  if (typeof ResizeObserver === "function") new ResizeObserver(pub).observe(host);
  pub();
}
export function setTrail(id) {
  if (!trailEl) return;
  const at = STEPS.findIndex((s) => s.id === id);
  trailEl.querySelectorAll("a[data-step]").forEach((a, k) => {
    if (k === at) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
    a.classList.toggle("done", k < at);
  });
}

// On the overview the current step follows the scroll: Hook at the top, Action once the finale (or the end scene) is on screen. Returns a stop function.
export function trackFinale() {
  const ids = ["finale", "end"].map((i) => document.getElementById(i)).filter(Boolean);
  if (typeof IntersectionObserver !== "function" || !ids.length) return () => {};
  const on = new Set();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? on.add(e.target.id) : on.delete(e.target.id)));
    setTrail(on.size ? "action" : "hook");
  }, { rootMargin: "-45% 0px -45% 0px" });
  ids.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
