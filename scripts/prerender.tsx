import { mkdir, readFile, writeFile } from "node:fs/promises";
import { renderToString } from "react-dom/server";
import { loadEnv } from "vite";
import Website from "../src/components/Website";
import { initial } from "../src/data/seed";
import { paths, publicSite, seoFor, check } from "../src/lib/model";
import { meta, markup } from "../src/lib/meta";

const env = { ...loadEnv("production", process.cwd()), ...process.env };
const project = env.VITE_FIREBASE_PROJECT_ID;
const url =
  env.VITE_SITE_URL ||
  (project
    ? "https://" + project + ".web.app"
    : "https://sundar-construction.swirlingemery64.chatgpt.site");
const domain = new URL(url).origin;
let site = publicSite(initial);
if (project) {
  if (!env.VITE_FIREBASE_API_KEY || !env.VITE_FIREBASE_APP_ID)
    throw Error("Complete the Firebase web config in .env.local");
  const { initializeApp, deleteApp } = await import("firebase/app");
  const { getFirestore, doc, getDoc } = await import("firebase/firestore/lite");
  const app = initializeApp({
    projectId: project,
    apiKey: env.VITE_FIREBASE_API_KEY,
    appId: env.VITE_FIREBASE_APP_ID,
  });
  try {
    const snapshot = await getDoc(doc(getFirestore(app), "website/live"));
    if (snapshot.exists()) site = JSON.parse(snapshot.data().payload);
  } finally {
    await deleteApp(app);
  }
}
if (check(site)) throw Error(check(site));
const shell = await readFile("dist/index.html", "utf8");
if (!shell.includes("<!--SEO-->") || !shell.includes("<!--APP-->"))
  throw Error("Missing pre-render markers");
for (const path of [...paths(site), "/admin"]) {
  const admin = path === "/admin";
  const header = admin
    ? '<title>Client login | Sundar Construction</title><meta name="robots" content="noindex,nofollow">'
    : markup(meta(site, path, domain));
  const body = admin ? "" : renderToString(<Website site={site} path={path} />);
  const page = shell
    .replace("<!--SEO-->", () => header)
    .replace('id="root"', 'id="root" data-path="' + path + '"')
    .replace("<!--APP-->", () => body);
  const directory = "dist" + (path === "/" ? "" : path);
  await mkdir(directory, { recursive: true });
  await writeFile(directory + "/index.html", page);
}
const urls = paths(site).filter((path) => !seoFor(site, path).hidden);
await writeFile(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((p) => "<url><loc>" + domain + p + "</loc></url>").join("\n") +
    "\n</urlset>",
);
await writeFile(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: " +
    domain +
    "/sitemap.xml\n",
);
await writeFile("dist/_redirects", "/* /index.html 200\n");
console.log(
  "Rendered " +
    paths(site).length +
    " visitor pages and a private sign-in route.",
);
