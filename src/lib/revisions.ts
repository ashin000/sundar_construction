import {
  check,
  paths,
  publicSite,
  base,
  lists,
  type Site,
  type Revision,
} from "./model";
import { initial } from "../data/seed";
export type State = { site: Site; rev: number; history: Revision[] };
export type Save = {
  site: Site;
  rev: number;
  kind: "draft" | "published";
  summary: string;
};
export const first = (): State => ({
  site: structuredClone(initial),
  rev: 0,
  history: [],
});
export function pack(s: Site) {
  const data = JSON.stringify(s);
  if (new TextEncoder().encode(data).length > 850000)
    throw Error(
      "The content limit has been reached. Remove unused image records or shorten long descriptions.",
    );
  return data;
}
export function prepare(
  input: Save,
  prior: State,
  live: Site,
  author: string,
): State {
  if (input.rev !== prior.rev)
    throw Error(
      "Another editor has saved changes. Reload before saving again.",
    );
  const site = structuredClone(input.site),
    kind = input.kind,
    rev = prior.rev + 1;
  site.redirects = { ...live.redirects };
  if (kind === "published") {
    const problem = check(site);
    if (problem) throw Error(problem);
    for (const t of lists)
      for (const item of live[t]) {
        const next = site[t].find((a) => a.id === item.id);
        if (next?.live && item.live && next.slug !== item.slug) {
          const from = "/" + base(t) + "/" + item.slug,
            to = "/" + base(t) + "/" + next.slug;
          for (const key in site.redirects)
            if (site.redirects[key] === from) site.redirects[key] = to;
          site.redirects[from] = to;
          if (site.seo[from] && !site.seo[to]) {
            site.seo[to] = site.seo[from];
            delete site.seo[from];
          }
        }
      }
    const all = paths(publicSite(site));
    site.redirects = Object.fromEntries(
      Object.entries(site.redirects).filter(
        ([a, b]) => !all.includes(a) && all.includes(b),
      ),
    );
  }
  pack(site);
  const meta = {
    id: rev,
    kind,
    summary: input.summary.slice(0, 160),
    created: Date.now(),
    author,
  };
  return { site, rev, history: [meta, ...prior.history].slice(0, 40) };
}
export function mediaKeys(s: Site) {
  const urls = [
    s.profile.logo,
    ...s.photos.map((p) => p.url),
    ...s.services.map((p) => p.img),
  ];
  return Object.fromEntries(
    urls.filter((u) => u.startsWith("image:")).map((u) => [u.slice(6), true]),
  );
}
