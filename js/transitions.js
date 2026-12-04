/* transitions.js | The chapter intro: when a chapter page opens, the pixel vehicle of that chapter drives across the screen (same stepped movement and
   "bob" as the strips of earlier versions), the chapter title fades in, then the story map is revealed. Click, Esc or "Skip intro" ends it at once.
   Not played in the government view, and not played at all with prefers-reduced-motion (A11Y). Waits for the audience chooser to close.
   (v19: the scroll-linked strips of v18 became this one overlay, so the same animation introduces every chapter wherever you arrive from.)
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js. */
import { TRANS, FACING, UI } from "./config.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches; // A11Y
let el, veh, cap, skipBtn, token = 0, running = null;

export function initTransitions() {
  el = document.getElementById("intro");
  if (!el) return;
  veh = el.querySelector(".in-veh");
  cap = el.querySelector(".in-cap");
  skipBtn = el.querySelector(".in-skip");
  el.addEventListener("click", () => running?.skip());
  skipBtn.addEventListener("click", (e) => { e.stopPropagation(); running?.skip(); });
  addEventListener("keydown", (e) => { if (running && (e.key === "Escape" || e.key === " " )) { e.preventDefault(); running.skip(); } });
  // A11Y: keep Tab on the skip button while the overlay is open (the page behind is not reachable)
  el.addEventListener("keydown", (e) => { if (e.key === "Tab") { e.preventDefault(); skipBtn.focus(); } });
}

// Resolves when the intro has finished or was skipped. `slug` selects the sprite (config.js TRANS); title/sub fill the caption.
export function playIntro({ slug, title, sub = "" }) {
  const my = ++token;
  running?.skip(true);
  const t = TRANS[slug];
  const root = document.documentElement;
  if (!el || !t || root.dataset.aud === "gov" || reduced()) return Promise.resolve("skipped");
  return new Promise((resolve) => {
    const start = () => {
      if (my !== token) return resolve("cancelled"); // another route was opened meanwhile
      veh.src = `assets/img/${t.v}.png`;
      veh.style.height = Math.min(t.h, innerHeight * 0.34) + "px";
      cap.querySelector("b").textContent = title;
      cap.querySelector("span").textContent = sub;
      el.hidden = false;
      el.classList.remove("out");
      document.body.classList.add("intro-on");
      skipBtn.focus({ preventScroll: true });
      const dir = t.d === "l" ? -1 : 1, flip = FACING[t.v] !== t.d ? -1 : 1;
      const t0 = performance.now();
      let raf = 0, done = false;
      const finish = (why) => {
        if (done) return;
        done = true;
        cancelAnimationFrame(raf);
        running = null;
        document.body.classList.remove("intro-on");
        el.classList.add("out"); // short fade, then hidden
        setTimeout(() => { if (my === token || !running) el.hidden = true; }, 220);
        resolve(why);
      };
      const step = (now) => {
        const p = clamp((now - t0) / UI.introMs, 0, 1); // 0 = entering, 1 = gone
        const W = el.clientWidth, vw = veh.offsetWidth || 300;
        const a = dir > 0 ? -vw : W, b = dir > 0 ? W : -vw;
        const x = Math.round((a + (b - a) * p) / 12) * 12; // stepped = pixel feel
        const bob = (Math.floor(p * 60) % 2) * 3;
        veh.style.transform = `translate3d(${x}px,${-bob}px,0) scaleX(${flip})`;
        cap.style.opacity = clamp((1 - Math.abs(p - 0.5) / 0.32) * 2, 0, 1);
        if (p >= 1) return finish("done");
        raf = requestAnimationFrame(step);
      };
      running = { skip: (silent) => finish(silent ? "cancelled" : "skipped") };
      raf = requestAnimationFrame(step);
    };
    // the audience chooser covers the page on first arrival: wait until it closes
    if (root.classList.contains("gate-on")) {
      const mo = new MutationObserver(() => { if (!root.classList.contains("gate-on")) { mo.disconnect(); start(); } });
      mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    } else start();
  });
}

export const cancelIntro = () => { token++; running?.skip(true); };
