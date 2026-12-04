/* refs.js | The single list of sources (APA 7th edition) used by the Action Plans, the chapter reference lists and the footer.
   Each entry: cite = in-text form, citeFirst = first mention (defines the abbreviation of a group author), apa = reference-list entry (HTML),
   url = link behind the "Read the source" button, why = one sentence on how the source relates to the findings (kept within what the source says),
   kind = "data" | "paper" | "policy".
   RULES: only sources the team has seen on the publisher's page are listed. DOIs and links for the six academic / WHO items were looked up
   on 2 Dec 2026 (PubMed / Cochrane / publisher pages); the government PDFs and data pages (nrss2021, bitre*, abs2026, roadsafetyhub2025, aihw) come from the
   earlier versions of this site and must be re-opened by the team before submission. Never add a link that has not been opened.
   GenAI: Claude (Anthropic) helped write this file and look up the sources; the team must verify every entry. See js/config.js. */

export const REFS = {
  teschke2012: {
    kind: "paper",
    cite: "Teschke et al., 2012",
    apa: `Teschke, K., Harris, M. A., Reynolds, C. C. O., Winters, M., Babul, S., Chipman, M., Cusimano, M. D., Brubacher, J. R., Hunte, G., Friedman, S. M., Monro, M., Shen, H., Vernich, L., &amp; Cripton, P. A. (2012). Route infrastructure and the risk of injuries to bicyclists: A case-crossover study. <i>American Journal of Public Health, 102</i>(12), 2336–2343. <a href="https://doi.org/10.2105/AJPH.2012.300762">https://doi.org/10.2105/AJPH.2012.300762</a>`,
    url: "https://doi.org/10.2105/AJPH.2012.300762",
    why: "A study of 690 injured cyclists in Toronto and Vancouver found the lowest injury risk on physically separated cycle tracks (about one ninth of the risk on major streets with parked cars and no bike infrastructure). It supports separating riders from traffic, but it is Canadian evidence and our data cannot test it.",
  },
  olivier2017: {
    kind: "paper",
    cite: "Olivier & Creighton, 2017",
    apa: `Olivier, J., &amp; Creighton, P. (2017). Bicycle injuries and helmet use: A systematic review and meta-analysis. <i>International Journal of Epidemiology, 46</i>(1), 278–292. <a href="https://doi.org/10.1093/ije/dyw153">https://doi.org/10.1093/ije/dyw153</a>`,
    url: "https://doi.org/10.1093/ije/dyw153",
    why: "A review of 40 studies (about 64,000 injured cyclists) found that helmet use was associated with lower odds of head injury (51%), serious head injury (69%) and fatal head injury (65%). It backs helmet advice for riders who crash or fall; it says nothing about how many of our cases wore helmets.",
  },
  tefft2013: {
    kind: "paper",
    cite: "Tefft, 2013",
    apa: `Tefft, B. C. (2013). Impact speed and a pedestrian’s risk of severe injury or death. <i>Accident Analysis &amp; Prevention, 50</i>, 871–878. <a href="https://doi.org/10.1016/j.aap.2012.07.022">https://doi.org/10.1016/j.aap.2012.07.022</a>`,
    url: "https://doi.org/10.1016/j.aap.2012.07.022",
    why: "In US crash data, a 70-year-old pedestrian struck at a given speed had about the same risk of death as a 30-year-old struck about 11.8 mph faster. It links older pedestrians to the case for lower speeds; the crashes studied are American and from 1994–1998.",
  },
  liu2008: {
    kind: "paper",
    cite: "Liu et al., 2008",
    apa: `Liu, B. C., Ivers, R., Norton, R., Boufous, S., Blows, S., &amp; Lo, S. K. (2008). Helmets for preventing injury in motorcycle riders. <i>Cochrane Database of Systematic Reviews</i>, (1), Article CD004333. <a href="https://doi.org/10.1002/14651858.CD004333.pub3">https://doi.org/10.1002/14651858.CD004333.pub3</a>`,
    url: "https://doi.org/10.1002/14651858.CD004333.pub3",
    why: "A Cochrane review of 61 observational studies found that motorcycle helmets reduced the risk of death by about 42% and of head injury by about 69% in riders who crash. It supports rider-gear messages; our data has no helmet field.",
  },
  russell2022: {
    kind: "paper",
    cite: "Russell et al., 2022",
    apa: `Russell, K. F., Vandermeer, B., &amp; Hartling, L. (2022). Graduated driver licensing for reducing motor vehicle crashes among young drivers. <i>Cochrane Database of Systematic Reviews</i>, (3), Article CD003300. <a href="https://doi.org/10.1002/14651858.CD003300.pub3">https://doi.org/10.1002/14651858.CD003300.pub3</a>`,
    url: "https://doi.org/10.1002/14651858.CD003300.pub3",
    why: "A Cochrane review of 34 studies of graduated driver licensing found lower crash rates among teenage drivers in every programme studied, although the size of the effect varied. It supports keeping licensing stages for ages 17–25; it does not test any Australian scheme in our data.",
  },
  who2023: {
    kind: "policy",
    cite: "WHO, 2023",
    citeFirst: "World Health Organization [WHO], 2023",
    apa: `World Health Organization. (2023). <i>Global status report on road safety 2023</i>. <a href="https://www.who.int/publications/i/item/9789240086517">https://www.who.int/publications/i/item/9789240086517</a>`,
    url: "https://www.who.int/publications/i/item/9789240086517",
    why: "WHO reports that annual road-traffic deaths fell about 5% since 2010, to 1.19 million, and tracks national road-safety legislation. We cite it for world-wide context for speed, belt and helmet measures, not for a specific effect size.",
  },
  nrss2021: {
    kind: "policy",
    cite: "Infrastructure and Transport Ministers, 2021",
    apa: `Infrastructure and Transport Ministers. (2021). <i>National Road Safety Strategy 2021–30</i>. Commonwealth of Australia. <a href="https://www.roadsafety.gov.au/sites/default/files/documents/National-Road-Safety-Strategy-2021-30.pdf">https://www.roadsafety.gov.au/sites/default/files/documents/National-Road-Safety-Strategy-2021-30.pdf</a>`,
    url: "https://www.roadsafety.gov.au/sites/default/files/documents/National-Road-Safety-Strategy-2021-30.pdf",
    why: "Australia’s national strategy is built on the Safe System approach and includes a goal to cut serious injuries by at least 30% by 2030. It is the policy frame for the measures in this chapter.",
  },
  bitre2023a: {
    kind: "data",
    cite: "BITRE, 2023a",
    citeFirst: "Bureau of Infrastructure and Transport Research Economics [BITRE], 2023a",
    apa: `Bureau of Infrastructure and Transport Research Economics. (2023a). <i>Data dictionary: Hospitalised injuries from road crashes</i> (September 2023). Department of Infrastructure, Transport, Regional Development, Communications and the Arts. <a href="https://www.bitre.gov.au/publications/ongoing/hospitalised-injury">https://www.bitre.gov.au/publications/ongoing/hospitalised-injury</a>`,
    url: "https://www.bitre.gov.au/publications/ongoing/hospitalised-injury",
    why: "The data dictionary defines the road-user, counterparty, age and remoteness categories and the counting rules. It shows which fields exist (for example a counterparty) and which do not (distance, trips, helmet use), which is why counts here cannot be read as risk.",
  },
  bitre2023b: {
    kind: "data",
    cite: "BITRE, 2023b",
    citeFirst: "Bureau of Infrastructure and Transport Research Economics [BITRE], 2023b",
    apa: `Bureau of Infrastructure and Transport Research Economics. (2023b). <i>Hospitalised injuries from road crashes, Australia 2011–2021</i> [Data set]. Department of Infrastructure, Transport, Regional Development, Communications and the Arts. <a href="https://www.bitre.gov.au/publications/ongoing/hospitalised-injury">https://www.bitre.gov.au/publications/ongoing/hospitalised-injury</a>`,
    url: "https://www.bitre.gov.au/publications/ongoing/hospitalised-injury",
    why: "The data set behind every chart on this site: hospital cases by road user, age, sex, state and remoteness, 2011–2021, counts not rates.",
  },
  aihw: {
    kind: "data",
    cite: "AIHW, n.d.",
    citeFirst: "Australian Institute of Health and Welfare [AIHW], n.d.",
    apa: `Australian Institute of Health and Welfare. (n.d.). <i>National Hospitals Data Collection</i> (includes the National Hospital Morbidity Database) [Data collection]. <a href="https://www.aihw.gov.au/about-our-data/our-data-collections/national-hospitals-data-collection">https://www.aihw.gov.au/about-our-data/our-data-collections/national-hospitals-data-collection</a>`,
    url: "https://www.aihw.gov.au/about-our-data/our-data-collections/national-hospitals-data-collection",
    why: "The hospital records from which BITRE builds the injury counts.",
  },
  abs2026: {
    kind: "data",
    cite: "ABS, 2026",
    citeFirst: "Australian Bureau of Statistics [ABS], 2026",
    apa: `Australian Bureau of Statistics. (2026). <i>National, state and territory population</i> (Catalogue No. 3101.0), Table 4: Estimated resident population, states and territories [Data set]. <a href="https://www.abs.gov.au/statistics/people/population/national-state-and-territory-population/latest-release">https://www.abs.gov.au/statistics/people/population/national-state-and-territory-population/latest-release</a>`,
    url: "https://www.abs.gov.au/statistics/people/population/national-state-and-territory-population/latest-release",
    why: "Population at 30 June, used in KNIME to turn state counts into rates per 100,000.",
  },
  roadsafetyhub2025: {
    kind: "data",
    cite: "Road Safety Data Hub, 2025",
    apa: `Road Safety Data Hub. (2025). <i>Road Trauma Australia 2024: Statistical report on fatalities and hospitalised injuries from road crashes in Australia</i> [Data set]. <a href="https://datahub.roadsafety.gov.au/reporting/annual-trauma">https://datahub.roadsafety.gov.au/reporting/annual-trauma</a>`,
    url: "https://datahub.roadsafety.gov.au/reporting/annual-trauma",
    why: "Road deaths per calendar year (Table 4), compared with hospital cases but never added to them.",
  },
};

// APA 7 sorts the reference list alphabetically by the first author. Plain-text key for sorting: strip tags and entities.
const sortKey = (id) => REFS[id].apa.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").toLowerCase();

// In-text citer: the first mention of a group author on a page carries its abbreviation, later mentions use the short form.
export function makeCiter() {
  const seen = new Set();
  return (ids) =>
    "(" +
    ids
      .map((id) => {
        const r = REFS[id];
        const first = !seen.has(id) && r.citeFirst;
        seen.add(id);
        return first ? r.citeFirst : r.cite;
      })
      .join("; ") +
    ")";
}

// Full reference list (HTML <li> items, hanging indent by CSS) for the given ids, alphabetical, no duplicates
export function refListHtml(ids = Object.keys(REFS)) {
  return [...new Set(ids)].sort((a, b) => sortKey(a).localeCompare(sortKey(b))).map((id) => `<li id="ref-${id}">${REFS[id].apa}</li>`).join("");
}
