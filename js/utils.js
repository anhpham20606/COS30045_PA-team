/* utils.js | Shared helpers: formatters, figure cards, tooltip, keyboard focus, controls, resize.
   Accessibility code is marked A11Y. GenAI: Claude (Anthropic) helped with the JavaScript, D3 charts and design of this file (it wrote and revised the code from the team's prompts); the team reviewed it. Declaration and prompt summary: js/config.js. */
import { SRC } from "./config.js";

export const fmt = d3.format(",");
export const pct = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v)) + "%";
export const pts = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + " pts"; // percentage-point change
export const announce = (text) => {
  document.getElementById("live").textContent = text;
}; // A11Y: screen-reader live region

// ---------- tooltip ----------
const tipEl = () => document.getElementById("tip");
export function showTip(html, x, y) {
  const t = tipEl();
  t.innerHTML = html;
  t.style.display = "block";
  const w = t.offsetWidth,
    h = t.offsetHeight;
  t.style.left = Math.max(6, Math.min(innerWidth - w - 6, x + 14)) + "px"; // keep the tip on screen
  t.style.top = Math.max(6, Math.min(innerHeight - h - 6, y - h - 10)) + "px";
}
export const hideTip = () => {
  tipEl().style.display = "none";
};
// Touch devices have no mouseleave: tapping anywhere that is not a chart mark closes the tip
document.addEventListener("click", (e) => {
  if (!e.target.closest("[tabindex]")) hideTip();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hideTip();
}); // A11Y: Esc closes the tip

// Tooltip on hover, keyboard focus and tap.
// A11Y: roving tabindex. Only ONE mark per chart is a Tab stop; arrow keys move between marks.
// (Before, every mark was a Tab stop.)
export function tipOn(selection, htmlFor) {
  const nodes = selection.nodes();
  selection
    .attr("tabindex", (d, i) => (i === 0 ? 0 : -1))
    .attr("role", function () {
      return this.getAttribute("role") || "img"; // A11Y: every mark is an image with a text label
    })
    .attr("aria-label", function (d) {
      return this.getAttribute("aria-label") || htmlFor(d).replace(/<br>/g, ", ").replace(/<[^>]+>/g, "");
    })
    .on("mousemove focus click", (event, d) => {
      const rect = event.type === "focus" ? event.target.getBoundingClientRect() : null;
      showTip(htmlFor(d), rect ? rect.left + rect.width / 2 : event.clientX, rect ? rect.top : event.clientY);
    })
    .on("mouseleave blur", hideTip)
    .on("keydown.roving", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      const next = nodes[nodes.indexOf(event.currentTarget) + step];
      if (!next) return;
      event.preventDefault();
      event.currentTarget.setAttribute("tabindex", -1);
      next.setAttribute("tabindex", 0);
      next.focus();
    });
  return selection;
}

// ---------- figure card ----------
export function makeFig(parent, { title, sub, cls = "", src = SRC }) {
  const f = d3
    .select(parent)
    .append("figure")
    .attr("class", "card " + cls);
  f.append("h3").text(title);
  f.append("p").attr("class", "sub").text(sub);
  const ctl = f.append("div").attr("class", "ctl"); // controls row (buttons, slider, select)
  const box = f.append("div").attr("class", "box"); // chart container
  f.append("figcaption").attr("class", "src").text(src);
  return { f, ctl, box: box.node() };
}

// A11Y: every chart has a text alternative (collapsible data table)
export function addTable(fig, head, rows) {
  const d = fig.f.append("details");
  d.append("summary").text("View data table");
  const table = d
    .append("div")
    .attr("class", "tbl")
    .attr("tabindex", 0)
    .attr("role", "region")
    .attr("aria-label", "Data table")
    .append("table");
  table
    .append("tr")
    .selectAll("th")
    .data(head)
    .join("th")
    .attr("scope", "col")
    .text((h) => h);
  table
    .selectAll("tr.r")
    .data(rows)
    .join("tr")
    .attr("class", "r")
    .selectAll("td")
    .data((r) => r)
    .join("td")
    .text((c) => c);
}

// SVG scaffold sized to its container (charts are redrawn on resize)
export function svgIn(box, height, margin, label) {
  const W = Math.max(200, box.clientWidth || 300); // never wider than the card (a wider svg would be cut off)
  d3.select(box).selectAll("*").remove();
  const svg = d3
    .select(box)
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${height}`)
    .attr("width", W)
    .attr("height", height)
    .attr("role", "group") // A11Y: group (not img) so focusable marks inside stay reachable by screen readers
    .attr("aria-label", label);
  const g = svg.append("g").attr("transform", `translate(${margin.l},${margin.t})`);
  return { svg, g, w: W - margin.l - margin.r, h: height - margin.t - margin.b, W };
}
export function onResize(redraw) {
  let timer;
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(redraw, 200);
  }); // debounced
}

// ---------- controls ----------
export function segmented(ctl, options, current, onChange, label = "Display") {
  const group = ctl.append("div").attr("class", "seg").attr("role", "group").attr("aria-label", label);
  const buttons = group
    .selectAll("button")
    .data(options)
    .join("button")
    .attr("class", "btn")
    .attr("type", "button")
    .text((d) => d[1])
    .attr("aria-pressed", (d) => d[0] === current)
    .on("click", (e, d) => {
      buttons.attr("aria-pressed", (x) => x[0] === d[0]);
      onChange(d[0]);
      announce(`${label}: ${d[1]}`);
    });
}

// Year slider with Play/Pause (used by every road-user chapter)
export function slider(ctl, { min, max, value, label, cb }) {
  const wrap = ctl.append("label").text(label + " ");
  const out = wrap.append("output").text(value);
  const input = wrap
    .append("input")
    .attr("type", "range")
    .attr("min", min)
    .attr("max", max)
    .attr("value", value)
    .on("input", () => set(+input.node().value));
  const button = ctl.append("button").attr("class", "btn").attr("type", "button").text("Play");
  let timer = null;
  const stop = () => {
    clearInterval(timer);
    timer = null;
    button.text("Play");
  };
  button.on("click", () => {
    if (timer) return stop();
    if (+input.node().value >= max) set(min);
    button.text("Pause");
    timer = setInterval(() => {
      const v = +input.node().value;
      v >= max ? stop() : set(v + 1);
    }, 900);
  });
  function set(v) {
    input.node().value = v;
    out.text(v);
    input.attr("aria-valuetext", "Year " + v);
    cb(v);
    announce("Year " + v);
  }
  return {
    set,
    stop,
    // move the slider without calling cb (used when another control changed the year)
    sync(v) {
      input.node().value = v;
      out.text(v);
      input.attr("aria-valuetext", "Year " + v);
    },
  };
}
// A11Y: pick white or ink text, whichever has the higher WCAG contrast against the fill (replaces a fixed lightness threshold)
const luminance = (css) => {
  const { r, g, b } = d3.rgb(css);
  const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
export const contrastRatio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
export const contrastText = (fill) => (contrastRatio(fill, "#ffffff") >= contrastRatio(fill, "#1B1B3A") ? "#ffffff" : "#1B1B3A");
// A11Y: label text on a data colour: best of white / ink plus a thin halo in the opposite colour, so mid-tone fills (grey, orange-red) still read clearly
export function halo(selection, fillOf) {
  const text = (d) => contrastText(fillOf(d));
  return selection
    .style("fill", text)
    .style("stroke", (d) => (text(d) === "#ffffff" ? "#1B1B3A" : "#ffffff"))
    .style("stroke-width", 3)
    .style("paint-order", "stroke")
    .style("stroke-linejoin", "round");
}
export const axisStyle = (g) => g.attr("class", "ax");

// Linked highlighting: dim every element in the chapter whose data-g differs from the chosen group
export function highlight(root, key) {
  root.querySelectorAll("[data-g]").forEach((n) => n.classList.toggle("dim", key != null && n.dataset.g !== key));
}

// Fill <span data-fill="key"> placeholders with values computed from the CSV files (nothing is typed by hand).
// values = { key: "text" }. A missing key leaves "n/a" (never a made-up number).
export function fillSpans(root, values) {
  root.querySelectorAll("[data-fill]").forEach((el) => {
    el.textContent = values[el.dataset.fill] ?? "n/a";
  });
}
