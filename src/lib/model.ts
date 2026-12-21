export type Row = { id: string; text: string; heading: boolean; key?: string };
export type Section = { id: string; name: string; rows: Row[] };
export type Plan = {
  id: string;
  name: string;
  slug: string;
  rate: number;
  live: boolean;
  picks: string[];
  sections: Section[];
};
export type Asset = {
  id: string;
  url: string;
  alt: string;
  title: string;
  category: string;
  owner: string;
  gallery: boolean;
  approved: boolean;
  concept: boolean;
};
export type Work = {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: string;
  town: string;
  area: string;
  date: string;
  desc: string;
  featured: boolean;
  live: boolean;
  photos: string[];
  service: string;
  plan: string;
};
export type Album = {
  id: string;
  name: string;
  slug: string;
  live: boolean;
  desc: string;
  photos: string[];
};
export type Service = {
  id: string;
  name: string;
  slug: string;
  intro: string;
  body: string;
  img: string;
  live: boolean;
};
export type Meta = { title: string; desc: string; hidden?: boolean };
export type Site = {
  profile: {
    brand: string;
    logo: string;
    phone: string;
    wa: string;
    address: string;
    towns: string;
    email: string;
    hours: string;
    intro: string;
    headline: string;
    about: string;
    note: string;
    greeting: string;
  };
  plans: Plan[];
  services: Service[];
  projects: Work[];
  photos: Asset[];
  albums: Album[];
  seo: Record<string, Meta>;
  redirects: Record<string, string>;
};
export type Revision = {
  id: number;
  kind: string;
  created: number;
  summary: string;
  author: string;
};
export const blank = () => crypto.randomUUID();
export const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const rupees = (a: number) => "₹" + Number(a).toLocaleString("en-IN");
export const rows = (p: Plan) => p.sections.flatMap((s) => s.rows);
export const split = (r: Row) => {
  const i = r.text.indexOf(":");
  return i < 0
    ? ["", r.text]
    : [r.text.slice(0, i).trim(), r.text.slice(i + 1).trim()];
};
export const clean = (s: string) =>
  s
    .replace(/₹\s+/g, "₹")
    .replace("Partiotion", "Partition")
    .replace("Maalaysian", "Malaysian")
    .replace("Bedreooms", "Bedrooms")
    .replace("Bowel Sink", "Bowl Sink")
    .replace("Celling", "Ceiling")
    .replace("Sptic Tank", "Septic Tank")
    .replace("Spectic Tank", "Septic Tank")
    .replace("Up to ,3,000", "Up to 3,000")
    .replace(/Box- cut/g, "Box-cut");
export const basePages = [
  "/",
  "/services",
  "/projects",
  "/packages",
  "/compare",
  "/gallery",
  "/about",
  "/contact",
  "/privacy",
];
export const lists = ["services", "projects", "plans", "albums"] as const;
export type List = (typeof lists)[number];
export const base = (t: List) =>
  t === "plans" ? "packages" : t === "albums" ? "gallery" : t;
export function paths(s: Site) {
  return [
    ...basePages,
    ...lists.flatMap((t) => s[t].map((v) => "/" + base(t) + "/" + v.slug)),
  ];
}
export function publicSite(input: Site): Site {
  const s = structuredClone(input);
  s.services = s.services.filter((a) => a.live);
  s.plans = s.plans.filter((a) => a.live);
  s.projects = s.projects.filter((p) => p.live);
  s.photos = s.photos.filter(
    (i) => i.approved && (!i.owner || s.projects.some((p) => p.id === i.owner)),
  );
  const good = new Set(s.photos.map((i) => i.id));
  s.projects.forEach((p) => (p.photos = p.photos.filter((id) => good.has(id))));
  s.albums = s.albums
    .filter((a) => a.live)
    .map((a) => ({ ...a, photos: a.photos.filter((id) => good.has(id)) }))
    .filter((a) => a.photos.length);
  const used = new Set([...s.projects, ...s.albums].flatMap((v) => v.photos));
  s.photos = s.photos.filter((p) => used.has(p.id) || p.gallery);
  s.seo = Object.fromEntries(
    Object.entries(s.seo).filter(([path]) => paths(s).includes(path)),
  );
  return s;
}
export function gallery(s: Site) {
  return s.photos.filter(
    (i) => i.gallery || s.albums.some((a) => a.photos.includes(i.id)),
  );
}
export const getPhotos = (s: Site, ids: string[]) =>
  ids
    .map((id) => s.photos.find((i) => i.id === id))
    .filter((a): a is Asset => !!a);
export function seoFor(s: Site, path: string): Meta {
  const [root, leaf] = path.slice(1).split("/"),
    brand = s.profile.brand;
  let title =
    (
      {
        services: "Architecture, construction and interiors",
        projects: "Residential projects and design concepts",
        packages: "Construction packages and rates per sq ft",
        compare: "Compare construction packages",
        gallery: "Architectural gallery",
        about: "About us",
        contact: "Contact us",
        privacy: "Privacy",
      } as Record<string, string>
    )[root] || "Home construction and interiors";
  let desc =
    (
      {
        services:
          "Explore our approach to planning, building and finishing a home.",
        projects:
          "Explore residential design concepts and browse published projects.",
        packages:
          "Review rates, materials, room finishes and allowances for each construction package.",
        gallery:
          "Browse exterior and interior images and find the project behind each design.",
        about: s.profile.about,
        contact:
          "Discuss your site, materials and construction requirements with " +
          brand +
          ".",
      } as Record<string, string>
    )[root] || s.profile.intro;
  if (leaf) {
    const l = lists.find((t) => base(t) === root);
    const it = l && s[l].find((v) => v.slug === leaf);
    if (it) {
      title = it.name + ("rate" in it ? " construction package" : "");
      desc =
        "rate" in it
          ? "Explore the " +
            it.name +
            " construction package. Review " +
            it.sections
              .slice(0, 4)
              .map((a) => a.name.toLowerCase())
              .join(", ") +
            " and other specifications."
          : "intro" in it
            ? it.intro
            : it.desc;
    }
  }
  if (
    s.profile.towns &&
    ["", "contact", "about", "services"].includes(root) &&
    !leaf
  )
    desc += " Serving " + s.profile.towns + ".";
  const custom = s.seo[path];
  return {
    title:
      custom?.title ||
      (path === "/" ? brand + " | " + title : title + " | " + brand),
    desc: custom?.desc || desc.slice(0, 170),
    hidden: !!custom?.hidden || root === "compare",
  };
}
export function check(s: Site) {
  if (!s.profile.brand.trim() || !s.profile.headline.trim())
    return "Fill in the business name and home headline.";
  if (
    [s.profile.wa, s.profile.phone].some((n) => n && !/^[1-9]\d{7,14}$/.test(n))
  )
    return "Use 8 to 15 digits with the country code for contact numbers.";
  if (s.profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.profile.email))
    return "Enter a valid email address.";
  if (new Set(paths(s)).size !== paths(s).length)
    return "Some page addresses repeat. Give each page a unique address.";
  for (const t of lists)
    for (const v of s[t]) {
      if (!v.name.trim() || !v.slug || slug(v.slug) !== v.slug)
        return "Check the name and URL of each item in " + base(t) + ".";
    }
  for (const p of s.plans.filter((x) => x.live)) {
    if (
      !Number.isFinite(p.rate) ||
      p.rate <= 0 ||
      !p.sections.length ||
      p.sections.some(
        (a) =>
          !a.name.trim() ||
          !a.rows.some((r) => !r.heading) ||
          a.rows.some((r) => !r.text.trim()),
      )
    )
      return (
        "Review " +
        p.name +
        ". Enter a positive rate and fill each section or remove blank rows."
      );
  }
  for (const i of s.photos)
    if (i.approved && !i.alt.trim())
      return "Add alternative text to " + (i.title || "each photo") + ".";
  for (const p of s.projects)
    if (
      p.live &&
      p.status !== "Design concept" &&
      getPhotos(s, p.photos).some((a) => a.concept)
    )
      return (
        "Remove concept images from " +
        p.name +
        " or mark it as a design concept."
      );
  for (const p of [...s.projects, ...s.albums].filter((x) => x.live)) {
    if (
      !p.desc.trim() ||
      !p.photos.length ||
      getPhotos(s, p.photos).some((a) => !a.approved) ||
      p.photos.some((id) => !s.photos.find((a) => a.id === id))
    )
      return (
        "Add a description and approved images to " + p.name + " or hide it."
      );
    if ("area" in p && p.area && !(Number(p.area) > 0))
      return "Check the floor area for " + p.name;
    if ("date" in p && p.date && p.date > new Date().toISOString().slice(0, 7))
      return "Completion month must not be in the future.";
  }
  return "";
}
