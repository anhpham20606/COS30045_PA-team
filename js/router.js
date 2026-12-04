/* router.js | Tiny hash router: #/ (overview), #/?at=finale (overview, scrolled to the finale), #/c/<slug>?state (one chapter page; slugs = CHAPTERS in js/config.js, #/c/small?ru=vans|heavy|buses), #/explore (dashboard).
   Back / Forward work; unknown hashes show the overview; the old #/c/vans, #/c/heavy, #/c/buses are redirected by js/main.js.
   In-page anchors (#plan, #main) are NOT routes: they are ignored here. GenAI: Claude (Anthropic) helped with this file; the team reviewed it. See js/config.js. */
export function parseHash(hash = location.hash) {
  const m = /^#\/([^?]*)(?:\?(.*))?$/.exec(hash);
  if (!m) return hash === "" || hash === "#" ? { name: "home", query: new URLSearchParams() } : null; // null = in-page anchor
  const parts = m[1].split("/").filter(Boolean), query = new URLSearchParams(m[2] || "");
  if (parts[0] === "c" && parts[1]) return { name: "chapter", slug: parts[1], query };
  if (parts[0] === "explore") return { name: "explore", query };
  return { name: "home", query };
}
export function startRouter(onRoute) {
  let lastKey = null;
  const run = () => {
    const r = parseHash();
    if (!r) return; // an in-page anchor such as #plan
    const key = r.name + (r.slug || "");
    const sameChapterQuery = key === lastKey; // only the query changed (e.g. someone edited the URL): remount anyway but without the intro
    lastKey = key;
    onRoute(r, { sameChapterQuery });
  };
  addEventListener("hashchange", run);
  run();
}
