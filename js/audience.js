/* audience.js | Audience chooser ("General public" or "Government / policy maker") and the animated switch between the two themes.
   - The public view is the original illustrated pixel story and is not changed.
   - The government view is a plain briefing in the same colours (see the "Government view" block at the end of css/style.css).
   - The switch plays a canvas "pixel wipe": coarse yellow/orange/ink blocks sweep in from the clicked button, the theme changes while the screen is
     covered, then finer blocks dissolve away. Idea: the pixels resolve into a plain, precise page. Honors prefers-reduced-motion (instant switch).
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */

// ---------- settings ----------
const PALETTE = { sun: "#f0e442", hot: "#d55e00", ink: "#1b1b3a", paper: "#fff8e7" }; // same colours as the site theme (css :root and config.js C)
const T_COVER = 950; // ms: blocks sweep in
const T_HOLD = 600; // ms: screen fully covered, label visible, theme changes underneath
const T_REVEAL = 1000; // ms: finer blocks dissolve away
const TEXT = {
  gov: { title: "POLICY BRIEFING", sub: "Same data. Plainer design." },
  public: { title: "STORY VIEW", sub: "Back to the illustrated story." },
};

const root = document.documentElement;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches; // A11Y
const current = () => (root.dataset.aud === "gov" ? "gov" : "public");

let busy = false; // true while the wipe is playing, so a second click cannot start another one
let hooks = { onApplied: () => {} };

// ---------- helpers ----------
// A11Y: while the chooser is open the page behind it cannot be reached by keyboard or screen reader
function setInert(on) {
  document.querySelectorAll("body > :not(#gate):not(#fx):not(script):not(#live):not(#tip)").forEach((el) => el.toggleAttribute("inert", on));
}
const announce = (text) => {
  const live = document.getElementById("live");
  if (live) live.textContent = text;
};
function centreOf(el) {
  if (!el) return { x: innerWidth / 2, y: innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

// Switch the theme itself (runs while the screen is covered). Everything visual is driven by html[data-aud] in css/style.css.
function applyAudience(aud) {
  root.dataset.aud = aud;
  root.classList.remove("gate-on");
  setInert(false);
  window.scrollTo(0, 0);
  const sw = document.getElementById("audSwitch");
  if (sw) {
    sw.textContent = aud === "gov" ? "Public view" : "Policy view";
    sw.setAttribute("aria-label", aud === "gov" ? "Switch to the general public view" : "Switch to the government and policy view");
  }
  document.title = aud === "gov" ? "Policy briefing: hospitalised road-crash injuries in Australia (2011–2021)" : document.title.replace(/^Policy briefing: .*/, TITLE_PUBLIC);
  hooks.onApplied(aud); // main.js: rebuild the pixel road when returning to the public view
  document.dispatchEvent(new CustomEvent("audiencechange", { detail: aud })); // Chapter 8 follows the audience until the reader picks a tab
  dispatchEvent(new Event("resize")); // charts redraw to the new card width; scroll-linked scenes recompute
  dispatchEvent(new Event("scroll"));
  announce(aud === "gov" ? "Government and policy view" : "General public view");
}
const TITLE_PUBLIC = document.title;

// ---------- the pixel wipe ----------
// Draws a grid of squares on a full-screen canvas. Phase 1 (cover): coarse squares grow from the click point and turn yellow -> orange -> ink.
// Phase 2 (hold): solid ink and a label; the theme changes underneath. Phase 3 (reveal): fine squares go ink -> orange -> yellow -> gone.
function playWipe(aud, origin, done) {
  const cv = document.getElementById("fx");
  const ctx = cv.getContext("2d");
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = innerWidth,
    H = innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.display = "block";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const S1 = clamp(Math.round(Math.min(W, H) / 11), 36, 76); // coarse cell
  const S2 = Math.max(12, Math.round(S1 / 3)); // fine cell
  const maxD = Math.hypot(Math.max(origin.x, W - origin.x), Math.max(origin.y, H - origin.y)) || 1;
  // one grid per phase: delay (0..1 from the origin, plus a little noise for a pixel texture) per cell
  const grid = (S) => {
    const cols = Math.ceil(W / S),
      rows = Math.ceil(H / S),
      cells = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const d = Math.hypot(c * S + S / 2 - origin.x, r * S + S / 2 - origin.y) / maxD;
        cells.push({ x: c * S, y: r * S, d: clamp(d + (Math.random() - 0.5) * 0.08, 0, 1) });
      }
    return cells;
  };
  const coarse = grid(S1),
    fine = grid(S2);

  const label = document.getElementById("fxLabel");
  label.querySelector("b").textContent = TEXT[aud].title;
  label.querySelector("span").textContent = TEXT[aud].sub;

  // draw squares grouped by colour (3 fills per frame)
  function paint(cells, S, stateOf) {
    ctx.clearRect(0, 0, W, H);
    const groups = { [PALETTE.sun]: [], [PALETTE.hot]: [], [PALETTE.ink]: [] };
    for (const cell of cells) {
      const st = stateOf(cell.d);
      if (!st) continue;
      const size = Math.round(S * st.scale);
      if (size < 1) continue;
      const off = Math.round((S - size) / 2);
      groups[st.colour].push([cell.x + off, cell.y + off, size >= S ? S + 1 : size]); // +1px overlap hides hairline seams between full squares
    }
    for (const colour in groups) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (const [x, y, s] of groups[colour]) ctx.rect(x, y, s, s);
      ctx.fill();
    }
  }
  // cover: each cell grows (0 -> 1) as the wave reaches it
  const coverState = (t) => (d) => {
    const p = clamp((t - d * 0.6) / 0.4, 0, 1);
    if (p <= 0) return null;
    return { scale: easeOutCubic(p), colour: p < 0.4 ? PALETTE.sun : p < 0.75 ? PALETTE.hot : PALETTE.ink };
  };
  // reveal: each cell stays ink, then orange, then yellow, then shrinks away
  const revealState = (t) => (d) => {
    const q = clamp((t - d * 0.55) / 0.45, 0, 1);
    if (q >= 1) return null;
    if (q < 0.2) return { scale: 1, colour: PALETTE.ink };
    if (q < 0.4) return { scale: 1, colour: PALETTE.hot };
    if (q < 0.6) return { scale: 1, colour: PALETTE.sun };
    return { scale: 1 - easeInCubic((q - 0.6) / 0.4), colour: PALETTE.sun };
  };

  let t0 = performance.now();
  function cover(now) {
    const t = clamp((now - t0) / T_COVER, 0, 1);
    paint(coarse, S1, coverState(t));
    if (t < 1) return requestAnimationFrame(cover);
    // fully covered: draw solid ink, show the label, change the theme underneath, then wait two frames so the heavy layout work is not seen
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, W, H);
    label.classList.add("on");
    applyAudience(aud);
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(startReveal, T_HOLD)));
  }
  function startReveal() {
    label.classList.remove("on");
    root.classList.add("aud-in"); // content rises while the blocks dissolve
    setTimeout(() => root.classList.remove("aud-in"), 1300);
    t0 = performance.now();
    requestAnimationFrame(reveal);
  }
  function reveal(now) {
    const t = clamp((now - t0) / T_REVEAL, 0, 1);
    paint(fine, S2, revealState(t));
    if (t < 1) return requestAnimationFrame(reveal);
    ctx.clearRect(0, 0, W, H);
    cv.style.display = "none";
    done();
  }
  requestAnimationFrame((now) => {
    t0 = now;
    cover(now);
  });
}

// ---------- choose / switch ----------
function moveFocusToTop(aud) {
  // v19: focus the first visible heading of the page that is open (overview, chapter or explore)
  const heads = [...document.querySelectorAll("#view h1, #view h2")].filter((h) => h.offsetParent !== null);
  const target = (aud === "gov" && document.getElementById("briefTitle")?.offsetParent && document.getElementById("briefTitle")) || heads[0];
  if (target) {
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }
}
function choose(aud, sourceEl) {
  if (busy) return;
  const gate = document.getElementById("gate");
  const fromGate = root.classList.contains("gate-on");
  if (!fromGate && aud === current()) return;
  busy = true;
  root.classList.add("fx-lock");
  const finish = () => {
    gate.classList.remove("leaving");
    root.classList.remove("fx-lock");
    busy = false;
    moveFocusToTop(aud);
  };
  if (reduceMotion()) {
    applyAudience(aud);
    return finish();
  }
  // first visit, public view: the page is already the original design, so the chooser just fades out
  if (fromGate && aud === "public") {
    gate.classList.add("leaving");
    setTimeout(() => {
      applyAudience("public");
      finish();
    }, 520);
    return;
  }
  playWipe(aud, centreOf(sourceEl), finish);
}

// ---------- start ----------
export function initAudience(options = {}) {
  hooks = { ...hooks, ...options };
  const gate = document.getElementById("gate");
  const nav = document.getElementById("nav");

  // brand + switch button live in the sticky nav (the brand is only visible in the government view)
  nav.insertAdjacentHTML("afterbegin", '<span class="nav-brand" aria-hidden="true">Road injury briefing</span>');
  const sw = document.createElement("button");
  sw.type = "button";
  sw.id = "audSwitch";
  sw.className = "aud-switch";
  nav.append(sw);
  sw.addEventListener("click", () => choose(current() === "gov" ? "public" : "gov", sw));

  // reflect the starting audience (set before paint by the inline script in index.html)
  const start = current();
  sw.textContent = start === "gov" ? "Public view" : "Policy view";
  sw.setAttribute("aria-label", start === "gov" ? "Switch to the general public view" : "Switch to the government and policy view");

  if (root.classList.contains("gate-on")) {
    setInert(true);
    gate.querySelectorAll(".gate-opt").forEach((b) => b.addEventListener("click", () => choose(b.dataset.aud, b)));
    gate.querySelector(".gate-opt").focus({ preventScroll: true });
    // A11Y: keep Tab inside the dialog while it is open
    gate.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const opts = [...gate.querySelectorAll(".gate-opt")];
      const i = opts.indexOf(document.activeElement);
      e.preventDefault();
      opts[(i + (e.shiftKey ? -1 : 1) + opts.length) % opts.length].focus();
    });
  }
}
