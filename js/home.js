/* home.js | The overview page: chapter selector grouped under the four act labels, the hook bridge, and the numbers in the government briefing (v20: the "Two quick checks" context charts moved to the chapter pages When and Where).
   Every number is computed from the CSV files (nothing typed by hand). GenAI: Claude (Anthropic) helped with this file; the team reviewed it. See js/config.js. */
import { CHAPTERS, ACTS, HOOK_ACT, actChip, NUMBER_WORD, ROADUSERS, COL, C, FINALE_HREF } from "./config.js";
import { facts, remotenessChange, stateRateRange, casesIn, deathsIn } from "./facts.js";
import { fmt, pct, fillSpans } from "./utils.js";
import { bridgeHtml } from "./arc.js";

export function initHome(D) {
  // v20: every act label and number on the overview comes from ACTS (js/config.js): hook chip, chapter-selector heading, finale chip
  const setText = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  setText("hookBadge", actChip(HOOK_ACT));
  setText("finBadge", actChip(ACTS[ACTS.length - 1]));
  setText("chH", `${NUMBER_WORD[ACTS.length]} acts: ${ACTS.map((a) => a.phrase).join(", ")}.`);
  // v20: the chapter selector is grouped under the four act labels (ACT 1 · WHEN ... ACT 4 · ACTION); the order comes from CHAPTERS (js/config.js).
  const grid = document.getElementById("chapterGrid");
  if (grid) {
    const ruOf = (c) => ROADUSERS.find((r) => r.slug === (c.members ? c.members[0] : c.slug));
    // one-line facts per card, all computed from the CSV files
    const facts1 = (c) => {
      if (c.slug === "when") { const m = (y) => D.monthly.find((d) => d.year === y && d.month_num === 4)?.hospitalisations; return [`<b>${pct((m(2020) / m(2019) - 1) * 100)}</b> April 2020 vs April 2019`, "Cases per month"]; }
      if (c.slug === "where") return [`<b>${remotenessChange(D).map((r) => pct(r.chg)).join(" / ")}</b> since 2011`, "Major Cities / Regional / Remote"];
      if (c.members) { const F = c.members.map((s) => facts(D, ROADUSERS.find((r) => r.slug === s).key)); return [`<b>${F.map((f) => pct(f.chg)).join(" / ")}</b> since 2011`, "Vans and utes / heavy transport / buses"]; }
      const F = facts(D, ruOf(c).key); return [`<b>${pct(F.chg)}</b> since 2011`, `${fmt(F.n11)} to ${fmt(F.n21)} cases`];
    };
    const card = (c, i) => {
      const k = c.members ? C.ink : (COL[ruOf(c)?.key] === C.yellow ? C.ink : COL[ruOf(c)?.key] || C.ink), [l1, l2] = facts1(c);
      return `<li><a class="lvl" href="#/c/${c.slug}" style="--c:${k}" aria-label="Chapter ${i + 1}: ${c.title}. Open the chapter.">
        <img class="px" src="assets/img/${c.icon}.png" alt=""><span class="lvl-n">${i + 1}</span>
        <b>${c.short}</b><span class="lvl-s">${l1}</span><span class="lvl-s">${l2}</span><i class="lvl-go" aria-hidden="true">Enter ▶</i></a></li>`;
    };
    const act = (a, items, intro) => `<section class="act-group" aria-labelledby="ag-${a.id}"><h3 class="act-label" id="ag-${a.id}">${actChip(a)}</h3>${intro ? `<p class="act-intro">${intro}</p>` : ""}<ul class="lvl-grid">${items.join("")}</ul></section>`;
    const idx = (c) => CHAPTERS.indexOf(c);
    grid.innerHTML = ACTS.map((a) => {
      if (a.id === "action") return act(a, [
        `<li><a class="lvl lvl-x" href="${FINALE_HREF}" style="--c:${C.ink}"><img class="px" src="assets/img/worker.png" alt=""><span class="lvl-n">+</span><b>The finale</b><span class="lvl-s">What the story found, and what to do about it</span><i class="lvl-go" aria-hidden="true">Open ▶</i></a></li>`,
        `<li><a class="lvl lvl-x" href="#/explore" style="--c:${C.ink}"><img class="px" src="assets/img/traffic_light.png" alt=""><span class="lvl-n">+</span><b>Explore</b><span class="lvl-s">Filter the national data yourself</span><i class="lvl-go" aria-hidden="true">Open ▶</i></a></li>`]);
      const cs = CHAPTERS.filter((c) => c.act === a.id);
      return act(a, cs.map((c) => card(c, idx(c))));
    }).join("");
  }
  // bridge at the end of the hook (finding, question, Next: When)
  const hb = document.getElementById("hookBridge");
  if (hb) hb.innerHTML = bridgeHtml(D, "hook");
  // government briefing and chapter-free numbers
  const R = remotenessChange(D), by = Object.fromEntries(R.map((r) => [r.cls, r])), { hi, lo, breaks } = stateRateRange(D, 2021);
  const sum = document.getElementById("brief") || document.body;
  fillSpans(document.body, {
    remote_chg: pct(by.Remote.chg), major_chg: pct(by["Major Cities"].chg), reg_chg: pct(by.Regional.chg),
    remote_a: fmt(by.Remote.a), remote_b: fmt(by.Remote.b),
    rate_hi: hi.rate_per_100k.toFixed(0), rate_hi_state: hi.state, rate_lo: lo.rate_per_100k.toFixed(0), rate_lo_state: lo.state, break_states: breaks.join(" and "),
    cases11: fmt(casesIn(D, 2011)), cases21: fmt(casesIn(D, 2021)), deaths11: deathsIn(D, 2011) ? fmt(deathsIn(D, 2011)) : "n/a", deaths21: deathsIn(D, 2021) ? fmt(deathsIn(D, 2021)) : "n/a",
    // v20 part 2A: the change figures of the hook sentence (computed from the CSVs, never typed)
    cases_chg: pct((casesIn(D, 2021) / casesIn(D, 2011) - 1) * 100), deaths_chg: deathsIn(D, 2011) && deathsIn(D, 2021) ? pct((deathsIn(D, 2021) / deathsIn(D, 2011) - 1) * 100) : "n/a",
  });
}
