/* storymap.js | The "story map" of one chapter: places the four chart cards inside ONE viewport (staggered, never a rigid grid), draws a pixel road that
   links them in reading order (chart 1 -> 4) and drives a sprite of the chapter's vehicle along it.
   Three layouts, chosen from the real size of the map (computeLayout is a pure function, tested in tests/layout.mjs):
     "grid" : 2 x 2, columns of different widths, right column shifted down (laptops, iPad portrait / landscape)
     "row"  : 1 x 4, cards alternately high and low (wide, short windows such as 1366 x 650)
     "flow" : cards stacked in reading order, the road zig-zags in the gaps (phones, or windows too small for the two layouts above)
   Cards never overlap and never leave the map: sizes come from the layout, charts redraw to their card (see roaduser.js) and tooltips are clamped (utils.js).
   The vehicle lives BELOW the cards (z-index), so it can never hide data or buttons; where the road passes under a card the vehicle is hidden.
   prefers-reduced-motion: the vehicle stays parked at START. A pause button stops the animation for everyone (WCAG 2.2.2).
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js. */
import { UI, FACING } from "./config.js";

export const GAP = { h: 56, v: 36 }; // horizontal gutter between columns, vertical gutter between rows (px): the road runs in them
export const PAD = { m: 10, t: 32, b: 32 }; // margin around the cards; top / bottom bands hold the START and ACTION PLAN signs
const MIN = { gridW: 260, gridH: 180, rowW: 250, rowH: 250 }; // smallest card the charts stay readable in
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- pure layout (no DOM) ----------
export function computeLayout(W, H) {
  if (W < UI.tabletMin) return { mode: "flow", rects: [] };
  const { m, t, b } = PAD;
  const iw = W - 2 * m;
  // 1 x 4, alternately high and low
  const cw = (iw - 3 * GAP.h) / 4;
  const s4 = clamp(H * 0.1, 16, 56);
  const hb4 = H - t - b - s4;
  const rowOK = cw >= MIN.rowW && hb4 >= MIN.rowH;
  // 2 x 2, columns of different widths (46 / 54 % in the top row, 56 / 44 % in the bottom row) and a shifted right column
  const s2 = clamp(H * 0.035, 10, 28);
  const rowH = (H - t - b - GAP.v) / 2;
  const avail = iw - GAP.h;
  const wl1 = Math.round(avail * 0.46), wl2 = Math.round(avail * 0.56);
  const gridOK = rowH - s2 >= MIN.gridH && Math.min(wl1, avail - wl2) >= MIN.gridW;
  const mode = rowOK && (W / H >= 2.3 || !gridOK) ? "row" : gridOK ? "grid" : "flow";
  if (mode === "row") {
    const rects = [0, 1, 2, 3].map((i) => ({ x: m + i * (cw + GAP.h), y: i % 2 === 0 ? t : t + s4, w: cw, h: hb4 }));
    return { mode, rects };
  }
  if (mode === "grid") {
    const y2 = t + rowH + GAP.v;
    const rects = [
      { x: m, y: t, w: wl1, h: rowH },
      { x: m + wl1 + GAP.h, y: t + s2, w: avail - wl1, h: rowH - s2 },
      { x: m, y: y2, w: wl2, h: rowH },
      { x: m + wl2 + GAP.h, y: y2 + s2, w: avail - wl2, h: rowH - s2 },
    ];
    return { mode, rects };
  }
  return { mode: "flow", rects: [] };
}

// Centre line of the road as a list of [x, y] corners (right angles only = pixel look). Cards hide the parts that run under them.
export function roadPoints(mode, rects, W, H) {
  const c = (r) => ({ cx: r.x + r.w / 2, cy: r.y + r.h / 2 });
  const P = [];
  if (mode === "flow") {
    const ax = [W * 0.16, W * 0.84, W * 0.16, W * 0.84];
    P.push([ax[0], PAD.t / 2]);
    rects.forEach((r, i) => {
      P.push([ax[i], c(r).cy]);
      if (i < rects.length - 1) {
        const gm = (r.y + r.h + rects[i + 1].y) / 2;
        P.push([ax[i], gm], [ax[i + 1], gm]);
      }
    });
    P.push([ax[rects.length - 1], H - PAD.b / 2]);
  } else if (mode === "grid") {
    const [a, b, d, e] = rects.map(c);
    const gx1 = (rects[0].x + rects[0].w + rects[1].x) / 2, gx2 = (rects[2].x + rects[2].w + rects[3].x) / 2;
    const gy = (rects[1].y + rects[1].h + rects[2].y) / 2;
    P.push([a.cx, PAD.t / 2], [a.cx, a.cy], [gx1, a.cy], [gx1, b.cy], [b.cx, b.cy], [b.cx, gy], [d.cx, gy], [d.cx, d.cy], [gx2, d.cy], [gx2, e.cy], [e.cx, e.cy], [e.cx, H - PAD.b / 2]);
  } else {
    const k = rects.map(c);
    const g = [0, 1, 2].map((i) => (rects[i].x + rects[i].w + rects[i + 1].x) / 2);
    P.push([k[0].cx, PAD.t / 2], [k[0].cx, k[0].cy]);
    for (let i = 0; i < 3; i++) P.push([g[i], k[i].cy], [g[i], k[i + 1].cy], [k[i + 1].cx, k[i + 1].cy]);
    P.push([k[3].cx, H - PAD.b / 2]);
  }
  return P.filter((p, i) => !i || p[0] !== P[i - 1][0] || p[1] !== P[i - 1][1]); // drop repeated points
}
export const pathD = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${Math.round(p[0])},${Math.round(p[1])}`).join(" ");

// ---------- DOM ----------
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches; // A11Y

/* map     : .map element (position: relative) containing svg.road, .road-start, .road-end, img.road-veh, button.road-pause
   nodes   : the four chart cards (figure.card) in reading order
   opts    : { sprite: "bicycle", aspect, onLayout(mode) } */
export function mountStoryMap(map, nodes, opts = {}) {
  const stage = map.closest(".stage");
  const svg = map.querySelector("svg.road"), veh = map.querySelector(".road-veh"), startEl = map.querySelector(".road-start"), endEl = map.querySelector(".road-end");
  const pauseBtn = map.querySelector(".road-pause");
  let rects = [], mode = "flow", W = 0, H = 0, len = 0, centre = null, raf = 0, last = 0, dist = 0, paused = reduced(), faceRight = true, visible = true;

  function relayout() {
    stage?.classList.add("fit"); // first try to fit the viewport; computeLayout says if the window is too small
    if (svg) { svg.setAttribute("width", 0); svg.setAttribute("height", 0); } // the old road must not stretch the measured height
    W = map.clientWidth;
    H = map.clientHeight;
    let L = computeLayout(W, H);
    if (L.mode === "flow") stage?.classList.remove("fit");
    mode = L.mode;
    map.dataset.mode = mode;
    nodes.forEach((n, i) => {
      if (mode === "flow") {
        ["left", "top", "width", "height"].forEach((p) => n.style.removeProperty(p));
        return;
      }
      const r = L.rects[i];
      Object.assign(n.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
    });
    // flow: read the real card positions after the browser laid them out
    rects = mode === "flow" ? nodes.map((n) => ({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight })) : L.rects;
    if (mode === "flow") {
      const last = rects[rects.length - 1];
      H = last ? last.y + last.h + PAD.b : map.clientHeight; // height = bottom of the last card + the ACTION PLAN band
    }
    nodes.forEach((n, i) => n.classList.toggle("compact", mode !== "flow" && rects[i].h < 270)); // short cards: one-line subtitle
    drawRoad();
    opts.onLayout?.(mode, rects);
  }

  function drawRoad() {
    if (!svg) return;
    const pts = roadPoints(mode, rects, W, H);
    const d = pathD(pts);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    svg.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));
    centre = svg.querySelector("path.t-centre");
    try { len = centre?.getTotalLength?.() || 0; } catch { len = 0; }
    // signs: START above the first card, ACTION PLAN under the last one (links to the plan below the map)
    if (startEl) Object.assign(startEl.style, { left: Math.round(pts[0][0] + 14) + "px", top: "3px" });
    if (endEl) Object.assign(endEl.style, { left: Math.round(pts[pts.length - 1][0] - endEl.offsetWidth / 2) + "px", top: Math.round(H - PAD.b + 3) + "px" });
    // vehicle size: fits the horizontal gutter (flow mode has more room)
    if (veh) {
      const h = mode === "flow" ? 34 : GAP.v - 6;
      veh.style.height = h + "px";
    }
    place(dist);
  }

  // park or move the vehicle at distance s along the road; hidden while the road runs under a card
  function place(s) {
    if (!veh || !centre || !len) { if (veh) veh.style.visibility = "hidden"; return; }
    s = clamp(s, 0, len);
    let p, q;
    try { p = centre.getPointAtLength(s); q = centre.getPointAtLength(Math.min(len, s + 3)); } catch { return; }
    if (q.x - p.x > 0.5) faceRight = true;
    else if (q.x - p.x < -0.5) faceRight = false;
    const flip = (FACING[opts.sprite] === "r") !== faceRight;
    const w = veh.offsetWidth || (opts.aspect || 1.5) * parseFloat(veh.style.height || 30), h = parseFloat(veh.style.height || 30);
    const x = Math.round(p.x / 4) * 4, y = Math.round(p.y / 4) * 4; // stepped = pixel feel
    veh.style.transform = `translate(${x - w / 2}px,${y - h / 2}px) scaleX(${flip ? -1 : 1})`;
    const under = rects.some((r) => p.x > r.x + 2 && p.x < r.x + r.w - 2 && p.y > r.y + 2 && p.y < r.y + r.h - 2);
    veh.style.visibility = under && !(reduced() && s === 0) ? "hidden" : "visible";
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    if (paused || !visible || document.hidden || !len) return;
    dist += UI.roadSpeed * dt;
    if (dist > len + 60) dist = 0; // short pause off the end, then back to START
    place(dist);
  }
  function setPaused(p) {
    paused = p;
    if (pauseBtn) {
      pauseBtn.setAttribute("aria-pressed", String(p));
      pauseBtn.textContent = p ? "▶ Drive" : "❚❚ Pause";
      pauseBtn.setAttribute("aria-label", p ? "Start the guide vehicle" : "Pause the guide vehicle");
    }
    if (p && reduced()) { dist = 0; place(0); }
  }
  pauseBtn?.addEventListener("click", () => setPaused(!paused));

  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (map.clientWidth !== W || (mode !== "flow" && map.clientHeight !== H)) relayout(); }) : null;
  ro?.observe(map);
  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => { visible = es[0]?.isIntersecting !== false; }) : null;
  try { io?.observe(map); } catch { /* jsdom stub */ }
  veh?.addEventListener("load", () => { relayout(); });

  relayout();
  setPaused(reduced());
  if (typeof requestAnimationFrame === "function") raf = requestAnimationFrame(frame);

  return {
    relayout,
    get mode() { return mode; },
    destroy() { cancelAnimationFrame?.(raf); ro?.disconnect(); io?.disconnect(); },
  };
}
