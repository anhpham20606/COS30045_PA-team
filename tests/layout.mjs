// layout.mjs | Story-map layout test (pure function computeLayout in js/storymap.js): for many window sizes, the 4 chart cards must never overlap, never leave the map,
// keep the gutters the road needs, keep a readable minimum size, and the fit-to-window layouts must cover the sizes of common laptops and iPads (no "flow" there).
// Usage: node tests/layout.mjs   GenAI: written by Claude (Anthropic) from the team's prompts P19 and P26; run and checked by the team.
import path from "path"; import { pathToFileURL } from "url";
const root = path.resolve(import.meta.dirname, "..");
const { computeLayout, roadPoints, GAP, PAD } = await import(pathToFileURL(path.join(root, "js/storymap.js")).href);
// v20: measured in Chromium at 1366x768 (nav 59, progress trail 47, linked-view bar 48; stage = window - nav - trail - bar = 614; map = 520, so the header row, headline and gaps take 94).
// Before v20 the trail did not exist and nav / bar were 56 / 56 (stage = window - 112, header 48); the old constants overstated the map height by about 40 px.
const NAV = 59, TRAIL = 47, BAR = 48, HEAD = 94; // stage = window - nav - trail - bar; the map = stage - header row, headline and gaps
let bad = 0;
const fail = (m) => { bad++; console.log("FAIL " + m); };
const sizes = [[1920, 1080], [1680, 1050], [1536, 864], [1440, 900], [1366, 768], [1366, 650], [1280, 720], [1280, 600], [1180, 820], [1024, 768], [1024, 700], [820, 1180], [810, 1080], [768, 1024], [760, 900], [744, 1133], [600, 900], [390, 844]];
const expectFit = new Set(["1920x1080", "1680x1050", "1536x864", "1440x900", "1366x768", "1366x650", "1280x720", "1180x820", "1024x768", "820x1180", "810x1080", "768x1024"]);
// v20 CHANGE (verified in Chromium: at 1024x700 .stage loses its "fit" class and the map is 1752 px high): the 47 px progress trail takes the room the old 1024x700 fit needed
// (computeLayout needs a map of at least 495 px at width 1024; 700 - 59 - 47 - 48 - 94 = 452). 1024x700 is therefore expected to use the stacked "flow" layout, which is a designed fallback.
const expectFlow = new Set(["1024x700"]);
for (const [w, h] of sizes) {
  const W = w, H = h - NAV - TRAIL - BAR - HEAD;
  const L = computeLayout(W, H);
  const tag = `${w}x${h} (${L.mode})`;
  if (expectFit.has(`${w}x${h}`) && L.mode === "flow") fail(`${tag}: should fit one window, got the stacked layout`);
  if (expectFlow.has(`${w}x${h}`) && L.mode !== "flow") fail(`${tag}: expected the stacked layout (the trail takes the room), got ${L.mode}`);
  if (L.mode === "flow") { if (L.rects.length) fail(`${tag}: flow has no rects`); continue; }
  const r = L.rects;
  if (r.length !== 4) { fail(`${tag}: need 4 rects`); continue; }
  r.forEach((a, i) => {
    if (a.x < 0 || a.y < PAD.t - 0.5 || a.x + a.w > W + 0.5 || a.y + a.h > H - PAD.b + 0.5) fail(`${tag}: card ${i + 1} leaves the map`);
    if (a.w < 250 || a.h < 180) fail(`${tag}: card ${i + 1} too small (${Math.round(a.w)}x${Math.round(a.h)})`);
    r.slice(i + 1).forEach((b, k) => {
      const gx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w)), gy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
      if (gx < 0 && gy < 0) fail(`${tag}: cards ${i + 1} and ${i + k + 2} overlap`);
      if (k === 0 && Math.max(gx, gy) < Math.min(GAP.h, GAP.v) - 0.5) fail(`${tag}: gutter between ${i + 1} and ${i + 2} too narrow for the road (${Math.round(Math.max(gx, gy))}px)`);
    });
  });
  const pts = roadPoints(L.mode, r, W, H);
  if (pts.length < 8 || pts.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) fail(`${tag}: road points invalid`);
  // every road leg must be horizontal or vertical (pixel look)
  pts.slice(1).forEach((p, i) => { if (p[0] !== pts[i][0] && p[1] !== pts[i][1]) fail(`${tag}: diagonal road leg ${i}`); });
  // the part of the road that is not under a card must stay inside the map
  if (pts.some((p) => p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H)) fail(`${tag}: road leaves the map`);
  console.log(`ok   ${tag}: cards ${r.map((a) => `${Math.round(a.w)}x${Math.round(a.h)}`).join(" ")}`);
}
// the layout never changes the reading order: card i+1 is to the right of, or below, card i
for (const [W, H] of [[1440, 700], [1000, 520], [800, 780]]) { const L = computeLayout(W, H); if (L.mode !== "flow") L.rects.slice(1).forEach((b, i) => { const a = L.rects[i]; if (!(b.x > a.x + a.w - 1 || b.y > a.y + a.h - 1)) fail(`${W}x${H}: reading order broken at card ${i + 2}`); }); }
console.log(bad ? `${bad} layout problem(s)` : "OK: no overlaps, cards inside the map, gutters wide enough, fit-to-window layouts for common laptops and iPads");
process.exit(bad ? 1 : 0);
