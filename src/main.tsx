import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import Website from "./components/Website";
import { init, published } from "./lib/store";
import { meta, markup } from "./lib/meta";
import { paths } from "./lib/model";
import "./globals.css";
const Login = lazy(() => import("./components/Login"));
const container = document.getElementById("root")!;
const path = location.pathname.replace(/\/+$/, "") || "/";
function missing(title: string, desc: string) {
  document.head
    .querySelectorAll(
      'title,meta[name="description"],meta[name="robots"],link[rel="canonical"],meta[property^="og:"],script[type="application/ld+json"]',
    )
    .forEach((e) => e.remove());
  document.title = title + " | Sundar Construction";
  document.head.insertAdjacentHTML(
    "beforeend",
    '<meta name="robots" content="noindex">',
  );
  createRoot(container).render(
    <main className="wrap section">
      <h1>{title}</h1>
      <p className="note">{desc}</p>
      <a className="btn rust" href="/">
        Return home
      </a>
    </main>,
  );
}
async function run() {
  if (
    container.dataset.path !== path ||
    import.meta.env.VITE_FIREBASE_PROJECT_ID
  )
    container.replaceChildren();
  await init();
  if (path === "/admin") {
    document.title = "Client login | Sundar Construction";
    document.querySelector('meta[name="robots"]')?.remove();
    document.head.insertAdjacentHTML(
      "beforeend",
      '<meta name="robots" content="noindex">',
    );
    createRoot(container).render(
      <Suspense fallback={<div className="wrap section">Loading editor…</div>}>
        <Login />
      </Suspense>,
    );
    return;
  }
  const site = await published();
  if (site.redirects[path] && paths(site).includes(site.redirects[path])) {
    location.replace(site.redirects[path]);
    return;
  }
  if (!paths(site).includes(path)) {
    missing("Page unavailable", "This page may have moved or been withdrawn.");
    return;
  }
  document.head
    .querySelectorAll(
      'title,meta[name="description"],meta[name="robots"],link[rel="canonical"],meta[property^="og:"],script[type="application/ld+json"]',
    )
    .forEach((e) => e.remove());
  document.head.insertAdjacentHTML(
    "beforeend",
    markup(meta(site, path, location.origin)),
  );
  createRoot(container).render(<Website site={site} path={path} />);
}
run().catch((err) => {
  console.error("Website data unavailable", err);
  missing(
    "Unable to load the website",
    "Please check your connection and try again.",
  );
});
