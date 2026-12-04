/* linkedbar.js | The LINKED VIEW bar, fixed to the bottom of the screen on every chapter page (position: fixed; bottom: 0, see css/chapter.css).
   Controls: year slider + Play, sex buttons, age and state selects, Reset. They read and write the chapter's shared state S through the chart
   controller (js/roaduser.js), so all four charts follow; clicking a mark in a chart also moves the controls (sync()).
   Its height is measured and published as --barh so the page keeps free space under the last section and the footer (nothing is hidden by the bar).
   On phones the bar shows the year control and a "Filters" button that opens the rest above it.
   GenAI: Claude (Anthropic) helped with the JavaScript and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. See js/config.js. */
import { AGES, STATES } from "./config.js";
import { slider } from "./utils.js";

export function mountBar(host, S, ctl) {
  host.innerHTML = "";
  const bar = d3.select(host).attr("aria-label", "Linked view controls. Changing one updates all four charts of this chapter.");
  bar.append("span").attr("class", "lb-title").text("LINKED VIEW");
  const sl = slider(bar, { min: 2011, max: 2021, value: S.year, label: "Year", cb: (v) => ctl.set({ year: v }) });
  const more = bar.append("div").attr("class", "lb-more").attr("id", "lbMore");
  const sexG = more.append("div").attr("class", "seg").attr("role", "group").attr("aria-label", "Sex filter");
  const sexBtns = sexG.selectAll("button").data([["All", "All sexes"], ["Female", "Female"], ["Male", "Male"]]).join("button").attr("class", "btn").attr("type", "button").text((d) => d[1]).on("click", (e, d) => ctl.set({ sex: d[0] }, d[0] === "All" ? "Sex selection cleared" : `Sex: ${d[0]}`));
  const mkSel = (id, label, opts, key, say) => {
    const l = more.append("label").attr("for", id).text(label + " ");
    const sel = l.append("select").attr("id", id).on("change", () => { const v = sel.property("value"); ctl.set({ [key]: v === "" ? null : v }, v === "" ? say + " cleared" : `${say}: ${v}`); });
    sel.selectAll("option").data([["", "All"], ...opts.map((o) => [o, o])]).join("option").attr("value", (d) => d[0]).text((d) => d[1]);
    return sel;
  };
  const ageSel = mkSel("lbAge", "Age", AGES, "age", "Age group");
  const stSel = mkSel("lbState", "State", STATES, "state", "State");
  more.append("button").attr("class", "btn").attr("type", "button").text("Reset").on("click", () => { sl.stop(); ctl.reset(); });
  const toggle = bar.append("button").attr("class", "btn lb-toggle").attr("type", "button").attr("aria-expanded", "false").attr("aria-controls", "lbMore").text("Filters ▴")
    .on("click", () => { const o = host.classList.toggle("open"); toggle.attr("aria-expanded", String(o)).text(o ? "Filters ▾" : "Filters ▴"); });
  bar.append("span").attr("class", "lb-hint").text("Click a year, an age row or a state bar: the other charts follow.");

  function sync() {
    sl.sync(S.year);
    sexBtns.attr("aria-pressed", (d) => d[0] === S.sex);
    ageSel.property("value", S.age ?? "");
    stSel.property("value", S.state ?? "");
  }
  sync();
  // publish the height so the page can leave room under its content
  const publish = () => document.documentElement.style.setProperty("--barh", host.offsetHeight + "px");
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(publish) : null;
  ro?.observe(host);
  publish();
  return { sync, stop: sl.stop, destroy() { sl.stop(); ro?.disconnect(); host.innerHTML = ""; host.classList.remove("open"); } };
}
