import { first, prepare, type Save } from "./revisions";
import { publicSite, type Site } from "./model";
import { initial } from "../data/seed";
import type { connect } from "./firebase";
let backend: ReturnType<typeof connect> | undefined;
let demo = first(),
  live = publicSite(initial);
const demoHistory = new Map<number, Site>();
export function active() {
  return backend;
}
export const previewAllowed = () =>
  !!(import.meta.env?.DEV || import.meta.env?.VITE_DEMO_EDITOR === "true");
export async function init() {
  const e = import.meta.env;
  let config = {
    apiKey: e.VITE_FIREBASE_API_KEY,
    projectId: e.VITE_FIREBASE_PROJECT_ID,
    appId: e.VITE_FIREBASE_APP_ID,
    authDomain: e.VITE_FIREBASE_AUTH_DOMAIN,
  };
  if (
    !config.projectId &&
    /\.(web\.app|firebaseapp\.com)$/.test(location.hostname)
  ) {
    const res = await fetch("/__/firebase/init.json");
    if (!res.ok) throw Error("Unable to load hosting configuration.");
    config = await res.json();
  }
  if (!config.projectId && !config.apiKey && !config.appId) return;
  if (!config.projectId || !config.apiKey || !config.appId)
    throw Error("Firebase setup is incomplete.");
  const { connect } = await import("./firebase");
  backend = connect(config);
}
export const published = () =>
  backend ? backend.getLive() : Promise.resolve(live);
export async function save(input: Save) {
  if (backend) return backend.save(input);
  if (!previewAllowed()) throw Error("Firebase has not been configured.");
  demo = prepare(input, demo, live, "Preview");
  demoHistory.set(demo.rev, demo.site);
  if (input.kind === "published") live = publicSite(demo.site);
  return demo;
}
export const readVersion = async (id: number) =>
  backend ? backend.readVersion(id) : { site: demoHistory.get(id) || initial };
export const uploadImage = async (blob: Blob) => {
  if (backend) return backend.upload(blob);
  if (!previewAllowed()) throw Error("Firebase has not been configured.");
  return URL.createObjectURL(blob);
};
const photos = new Map<string, Promise<string>>();
export const resolvePhoto = (url: string) => {
  if (!url.startsWith("image:")) return Promise.resolve(url);
  if (!backend) return Promise.reject(Error("No Firebase connection"));
  if (!photos.has(url))
    photos.set(
      url,
      backend.photo(url.slice(6)).catch((e) => {
        photos.delete(url);
        throw e;
      }),
    );
  return photos.get(url)!;
};
