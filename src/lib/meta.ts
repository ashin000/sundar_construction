import { seoFor, type Site } from "./model";
export function meta(s: Site, path: string, domain: string) {
  const b = s.profile,
    info = seoFor(s, path);
  const project = s.projects.find((w) => path === "/projects/" + w.slug),
    album = s.albums.find((a) => path === "/gallery/" + a.slug);
  const service = s.services.find((v) => path === "/services/" + v.slug);
  const chosen =
    service?.img ||
    s.photos.find((p) => p.id === (project || album)?.photos[0])?.url;
  const image = chosen?.startsWith("/photos/") ? chosen : "/photos/hero.webp";
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: b.brand,
    url: domain,
    telephone: b.phone ? "+" + b.phone : undefined,
    email: b.email || undefined,
    areaServed: b.towns || undefined,
  };
  const json: unknown[] = [org];
  const plan = s.plans.find((p) => path === "/packages/" + p.slug);
  if (plan)
    json.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: plan.name + " construction package",
      provider: org,
      url: domain + path,
      offers: {
        "@type": "Offer",
        url: domain + path,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          priceCurrency: "INR",
          price: plan.rate,
          unitText: "square foot",
          unitCode: "FTK",
        },
      },
    });
  if (path !== "/")
    json.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: ["", ...path.slice(1).split("/")].map((name, i, a) => ({
        "@type": "ListItem",
        position: i + 1,
        name: name.replace(/-/g, " ") || "Home",
        item: domain + a.slice(0, i + 1).join("/"),
      })),
    });
  return {
    title: info.title,
    description: info.desc,
    canonical: domain + path,
    robots: info.hidden ? "noindex,follow" : "index,follow",
    image: domain + image,
    json: JSON.stringify(json).replace(/</g, "\\u003c"),
  };
}
export function markup(m: ReturnType<typeof meta>) {
  const esc = (v: string) =>
    v
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  return (
    "<title>" +
    esc(m.title) +
    '</title><meta name="description" content="' +
    esc(m.description) +
    '"><meta name="robots" content="' +
    m.robots +
    '"><link rel="canonical" href="' +
    esc(m.canonical) +
    '">' +
    Object.entries({
      title: m.title,
      description: m.description,
      url: m.canonical,
      image: m.image,
      type: "website",
    })
      .map(
        ([id, v]) => '<meta property="og:' + id + '" content="' + esc(v) + '">',
      )
      .join("") +
    '<script type="application/ld+json">' +
    m.json +
    "</script>"
  );
}
