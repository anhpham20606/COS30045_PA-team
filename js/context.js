/* context.js | A CONTEXT chapter page (When, Where): the same page shell as a road-user chapter (header with badges, bridge, previous / all chapters) but WITHOUT the
   fixed LINKED VIEW bar, the story map and the Action Plan. It shows the charts of js/when.js or js/where.js.
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js (prompt P20). */
import { CHAPTERS } from "./config.js";
import { whenCharts } from "./when.js"; // v20 part 2B: the three linked views of #/c/when
import { whereCharts } from "./where.js"; // v20 part 2C: state rate lollipop + remoteness index lines of #/c/where
import { chapterIndex, chapterBadge, actBadge, bridgeHtml, chapNavHtml, esc } from "./arc.js";

export function mountContext(host, D, slug) {
  const i = chapterIndex(slug), ch = CHAPTERS[i];
  host.innerHTML = `<article class="chapter-page context-page" data-slug="${slug}">
    <section class="stage" aria-labelledby="hch">
      <header class="s-head">
        <a class="btn back" href="#/">◀ All chapters</a>
        <span class="badge">${chapterBadge(i)}</span><span class="badge badge-act">${esc(actBadge(ch))}</span>
        <img class="px s-ico" src="assets/img/${ch.icon}.png" alt=""><h2 id="hch" tabindex="-1">${esc(ch.title)}</h2>
      </header>
      <p class="lead ctx-lead">${esc(ch.lead)}</p>
      <div class="ctx-grid" id="ctxCharts"></div>
    </section>
    ${bridgeHtml(D, slug)}
    ${chapNavHtml(i)}</article>`;
  // "when" = heatmap + % change line + diverging bars (js/when.js); "where" = state rate lollipop + remoteness index lines (js/where.js)
  const handle = (slug === "when" ? whenCharts : whereCharts)(D, host.querySelector("#ctxCharts"));
  return {
    focus() { host.querySelector("#hch").focus({ preventScroll: true }); },
    destroy() { handle?.destroy(); host.innerHTML = ""; },
  };
}
