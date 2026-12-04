"""headings_check.py | Real-browser check (Playwright + Chromium) that no heading, badge, button or card title is clipped or pushes the page sideways,
from 320 px to 1440 px, on every route, in the public and the policy view. v20 part 2D.
Usage: python3 -m http.server 8123 (from the repo root, in another terminal), then: python3 tests/headings_check.py [base-url]
Fails when (a) the page is wider than the window, or (b) a text element's content is wider than its own box (clipped), or (c) it sticks out of the window.
GenAI: written by Claude (Anthropic) from the team's prompt P21; run and checked by the team."""
import sys
from playwright.sync_api import sync_playwright
base = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8123/index.html"
AUDS = sys.argv[2].split(",") if len(sys.argv) > 2 else ["public", "gov"]  # e.g. python3 tests/headings_check.py http://localhost:8123/index.html public
WIDTHS = [320, 340, 360, 390, 430, 480, 540, 600, 700, 768, 900, 1024, 1180, 1280, 1440]
ROUTES = ["#/", "#/c/when", "#/c/where", "#/c/cyclists", "#/c/pedestrians", "#/c/motorcyclists", "#/c/cars", "#/c/small", "#/explore"]
SEL = ".hk-legend li,.hk-title,.hk-cap,h1,h2,h3,.badge,.kicker,.btn,.bignum,.lvl b,.lvl-s,.act-label,.bridge-tag,.bridge p,.lead,.in-cap b,.end-word,.hl-tag,.lb-title,#trail a,.s-head .kpis li"
JS = """(sel) => {
  const W = document.documentElement.clientWidth, out = [];
  if (document.documentElement.scrollWidth > W + 1) out.push('PAGE wider than window: ' + document.documentElement.scrollWidth + ' > ' + W);
  document.querySelectorAll(sel).forEach((e) => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (!r.width || cs.visibility === 'hidden' || e.closest('[hidden]') || e.closest('#gate') || e.closest('#intro')) return;
    if (e.closest('.nav-links,#trail,.hidden-scroll,details:not([open])')) { if (!e.closest('#trail,.nav-links')) return; }
    const scroller = e.closest('#trail,.nav-links'); // these two scroll sideways by design
    const clipped = e.scrollWidth > e.clientWidth + 1 && cs.display !== 'inline';
    const vclip = cs.overflowY !== 'visible' && e.scrollHeight > e.clientHeight + 2 && /^H[1-4]$/.test(e.tagName);
    const out_ = !scroller && (r.right > W + 1 || r.left < -1);
    if (clipped || out_ || vclip) out.push((e.tagName + '.' + (e.className || '')).slice(0, 40) + ' "' + e.textContent.trim().slice(0, 40) + '" w=' + Math.round(r.width) + ' scrollW=' + e.scrollWidth + ' right=' + Math.round(r.right));
  });
  return out;
}"""
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for aud in AUDS:
        for w in WIDTHS:
            pg = b.new_page(viewport={"width": w, "height": 800}, reduced_motion="reduce")
            for r in ROUTES:
                pg.goto(f"{base}?view={aud}{r}")
                pg.wait_for_timeout(450)
                for m in pg.evaluate(JS, SEL):
                    bad += 1; print(f"FAIL {aud} {w}px {r}: {m}")
            pg.close()
    b.close()
print("\nOK: no clipped or overflowing headings" if not bad else f"\n{bad} problem(s)")
sys.exit(1 if bad else 0)
