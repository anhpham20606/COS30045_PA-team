/* facts.js | Computes every number quoted in the chapter text and charts for ONE road user, straight from the loaded CSVs (nothing typed by hand).
   Used by js/roaduser.js (chapters 1-7) and js/charts/ch8_actions.js (chapter 8).
   GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { AGES, group } from "./config.js";

export const YEARS = d3.range(2011, 2022);

export function facts(D, key) {
  // Cases per year for this road user and for all road users (national file, regrouped to the 8 groups)
  const mine = d3.rollup(D.share.filter((d) => group(d.road_user) === key), (v) => d3.sum(v, (d) => d.hospitalisations), (d) => d.year);
  const all = d3.rollup(D.share, (v) => d3.sum(v, (d) => d.hospitalisations), (d) => d.year);
  const series = YEARS.map((year) => ({ year, n: mine.get(year) ?? 0, share: ((mine.get(year) ?? 0) / all.get(year)) * 100 }));
  const at = (y) => series.find((d) => d.year === y);

  // Age x sex (national file). Unknown age and unknown sex stay out of the age chart but are inside the totals.
  const ageSex = d3.rollup(
    D.agesex.filter((d) => group(d.road_user) === key),
    (v) => d3.sum(v, (d) => d.hospitalisations),
    (d) => d.year,
    (d) => d.age_group,
    (d) => d.sex,
  );
  const cell = (y, a, s) => ageSex.get(y)?.get(a)?.get(s) ?? 0;
  const age = (y, a) => cell(y, a, "Male") + cell(y, a, "Female");
  const ageRows = AGES.map((a) => ({ age: a, f21: cell(2021, a, "Female"), m21: cell(2021, a, "Male"), f11: cell(2011, a, "Female"), m11: cell(2011, a, "Male") }));
  const male = d3.sum(AGES, (a) => cell(2021, a, "Male"));
  const female = d3.sum(AGES, (a) => cell(2021, a, "Female"));

  // Linked view (js/roaduser.js): age rows for any year, and the cases of a selected age and/or sex per year (sex "All" = Male + Female)
  const ageRowsAt = (y) => AGES.map((a) => ({ age: a, fy: cell(y, a, "Female"), my: cell(y, a, "Male"), f11: cell(2011, a, "Female"), m11: cell(2011, a, "Male") }));
  const selSeries = (a, sex) => YEARS.map((year) => ({ year, n: d3.sum(a ? [a] : AGES, (ag) => d3.sum(sex === "All" ? ["Male", "Female"] : [sex], (sx) => cell(year, ag, sx))) }));

  return {
    key,
    series,
    ageRowsAt,
    selSeries,
    n11: at(2011).n,
    n21: at(2021).n,
    chg: (at(2021).n / at(2011).n - 1) * 100,
    s11: at(2011).share,
    s21: at(2021).share,
    peak: series.reduce((m, d) => (d.n > m.n ? d : m), series[0]),
    age,
    ageChg: (a) => (age(2021, a) / age(2011, a) - 1) * 100,
    ageRows,
    male21: Math.round((male / (male + female)) * 100),
    topAge: AGES.reduce((m, a) => (age(2021, a) > age(2021, m) ? a : m), AGES[0]),
  };
}

// State chart data: this road user's share of each state's road-user cases in 2021. The state road-user table is for composition only (its sums are
// a little below the state totals), so we never show counts here. status: ok | atleast (a half-year withheld, so a lower bound) | withheld (not published or no row)
export function stateShares(D, key, year = 2021) {
  const states = [...new Set(D.state.map((d) => d.state))];
  return states.map((st) => {
    const rows = D.stateRU.filter((d) => d.state === st && d.year === year);
    const den = d3.sum(rows, (d) => d.hospitalisations ?? 0);
    const r = rows.find((d) => group(d.road_user) === key);
    if (!r || r.hospitalisations == null || !den) return { state: st, share: null, status: "withheld" };
    return { state: st, share: (r.hospitalisations / den) * 100, status: r.suppressed >= 1 ? "atleast" : "ok" };
  });
}

// First Nations vs non-Indigenous index (2011 = 100) for this road user, from the road-user table only (never mixed with the year or age tables).
// ok = false when First Nations 2011 is withheld or under 50 cases: an index from a tiny base would mislead.
export function fnIndex(D, key) {
  const rows = D.fnRU.filter((d) => group(d.dim) === key);
  const by = (status) => YEARS.map((year) => {
    const r = rows.find((d) => d.status === status && d.year === year);
    return { year, n: r?.n ?? null, np: r?.np ?? 0 };
  });
  const fn = by("First Nations people"), ni = by("Non-Indigenous");
  const base = (s) => s[0].n;
  const ok = base(fn) != null && base(fn) >= 50 && base(ni) != null;
  const idx = (s) => s.map((d) => ({ ...d, v: ok && d.n != null ? (d.n / base(s)) * 100 : null }));
  return { ok, fn: idx(fn), ni: idx(ni), fn2011: base(fn), fn2021: fn[10].n, ni2021: ni[10].n };
}

// State with the highest share of this road user in the given year (used by "state: top" evidence in js/config.js) and the Australian share.
export function topState(D, key, year = 2021) {
  const rows = stateShares(D, key, year).filter((d) => d.share != null);
  const top = rows.reduce((m, d) => (d.share > m.share ? d : m), rows[0]);
  const all = d3.rollup(D.share, (v) => d3.sum(v, (d) => d.hospitalisations), (d) => d.year);
  const mine = d3.sum(D.share.filter((d) => group(d.road_user) === key && d.year === year), (d) => d.hospitalisations);
  return { top, au: (mine / all.get(year)) * 100 };
}

// National cases by remoteness class, 2011 vs 2021, from data/national_year_remoteness.csv (counts only; the source has no population by remoteness)
export function remotenessChange(D) {
  const at = (cls, y) => D.remote.find((d) => d.remoteness === cls && d.year === y)?.hospitalisations ?? null;
  return ["Major Cities", "Regional", "Remote"].map((cls) => {
    const a = at(cls, 2011), b = at(cls, 2021);
    return { cls, a, b, chg: a && b ? (b / a - 1) * 100 : null };
  });
}

// Highest and lowest state rate per 100,000 in a year, from data/state_year.csv (crude rates; Vic from 2012 and NSW from 2017 have a series break)
export function stateRateRange(D, year = 2021) {
  const rows = D.state.filter((d) => d.year === year && d.rate_per_100k != null);
  const hi = rows.reduce((m, d) => (d.rate_per_100k > m.rate_per_100k ? d : m), rows[0]);
  // v20 part 2C: "lo" is the lowest rate among states WITHOUT a series break that year (a state with a break is never called "lowest" on its own: its counting rules changed).
  // loAny = the lowest including break states (only for tests); breaks = states with a break that year (e.g. NSW, Vic in 2021).
  const ok = rows.filter((d) => d.series_break !== 1);
  const lo = ok.reduce((m, d) => (d.rate_per_100k < m.rate_per_100k ? d : m), ok[0]);
  const loAny = rows.reduce((m, d) => (d.rate_per_100k < m.rate_per_100k ? d : m), rows[0]);
  const breaks = rows.filter((d) => d.series_break === 1).map((d) => d.state).sort();
  return { hi, lo, loAny, breaks };
}

// National totals: cases (national_year_summary.csv) and road deaths (road_deaths_year.csv) for a year
export const casesIn = (D, y) => D.summary.find((d) => d.year === y)?.hospitalisations ?? null;
export const deathsIn = (D, y) => D.deaths?.find((d) => d.year === y)?.deaths ?? null;
