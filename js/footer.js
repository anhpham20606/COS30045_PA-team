/* footer.js | The site footer (same on every page): data sources in APA 7, quick links to every chapter, and project information.
   GenAI: Claude (Anthropic) helped with this file; the team reviewed it. See js/config.js. */
import { CHAPTERS } from "./config.js";
import { REFS, refListHtml } from "./refs.js";

export function buildFooter(host) {
  const dataRefs = ["bitre2023b", "bitre2023a", "aihw", "abs2026", "roadsafetyhub2025"];
  host.innerHTML = `
  <div class="foot-road" aria-hidden="true"><img class="px" src="assets/img/traffic_cone.png" alt="" style="left:6%"><img class="px" src="assets/img/roadwork_barrier.png" alt="" style="left:46%"><img class="px" src="assets/img/traffic_cone.png" alt="" style="right:6%"></div>
  <div class="foot-grid">
    <section aria-labelledby="fSrc"><h2 id="fSrc">Data sources</h2>
      <ol class="refs">${refListHtml(dataRefs)}</ol>
      <p class="foot-note"><b>Definition.</b> “Road-crash injuries” are hospital separations whose cause is a road vehicle traffic accident (${REFS.bitre2023a.citeFirst}, ${REFS.bitre2023b.cite.replace("BITRE, ", "")}), derived from the National Hospital Morbidity Database (${REFS.aihw.citeFirst}). Road deaths come from ${REFS.roadsafetyhub2025.cite} and population from ${REFS.abs2026.citeFirst}. Data are aggregated (no individuals) and subject to revision.</p>
      <details><summary>Data summary and limits</summary>
        <div class="tbl-wrap"><table class="data-sum"><caption>Files behind the story (cleaned in KNIME; counts are hospital cases, not people)</caption>
          <thead><tr><th scope="col">File in data/</th><th scope="col">Used for</th></tr></thead><tbody>
          <tr><th scope="row">national_year_roaduser_share, national_year_roaduser_age_sex</th><td>Trend, share, age and sex in every chapter</td></tr>
          <tr><th scope="row">state_year_roaduser, state_year</th><td>State share chart; state rates in the briefing</td></tr>
          <tr><th scope="row">first_nations_roaduser</th><td>First Nations index chart (counts only)</td></tr>
          <tr><th scope="row">national_year_summary, national_monthly, national_year_remoteness</th><td>Overview, COVID months, place of residence</td></tr>
          <tr><th scope="row">road_deaths_year</th><td>Deaths versus hospital cases (never added together)</td></tr></tbody></table></div>
        <p><b>Limits.</b> Counts are not risk and are not age-standardised. Victoria (from 2012) and New South Wales (from 2017) changed emergency-department admission rules, so trends are approximate. First Nations data are counts only, shown with respect and without inferring risk; small counts are withheld by the source (open markers). The Road Safety Data Hub tables revise some hospital totals, so they are never combined with the BITRE September 2023 counts used here.</p></details>
    </section>
    <nav aria-labelledby="fNav"><h2 id="fNav">Jump to a chapter</h2>
      <ul class="foot-links"><li><a href="#/">Overview</a></li>${CHAPTERS.map((c, i) => `<li><a href="#/c/${c.slug}"><img class="px" src="assets/img/${c.icon}.png" alt=""><span>${i + 1}. ${c.short}</span></a></li>`).join("")}<li><a href="#/explore">Explore the data</a></li></ul></nav>
    <section aria-labelledby="fPro"><h2 id="fPro">Project</h2>
      <p>COS30045 Data Visualisation Project, Swinburne University of Technology.<br>Team Pa: Pham Huy Phuc (105715493), Pham Anh (105977992).</p>
      <p><a href="https://github.com/anhpham20606/COS30045_PA-team">GitHub repository</a></p>
      <p><b>GenAI declaration:</b> Claude (Anthropic) helped with the JavaScript, the D3 charts and the design. We chose the topic and data, processed it in KNIME and checked the result. Full text: GENAI_DECLARATION.md and the top of js/config.js.</p>
      <p>Built with D3 v7. Fonts: Press Start 2P, Atkinson Hyperlegible (SIL OFL).</p></section>
  </div>
  <details class="foot-all"><summary>All references used on this site (APA 7)</summary><ol class="refs">${refListHtml()}</ol></details>`;
}
