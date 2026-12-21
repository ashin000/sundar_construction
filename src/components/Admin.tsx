import Image from "./Image";
import {
  active,
  save as saveSite,
  readVersion,
  uploadImage,
} from "../lib/store";
("use client");
import { useState, useContext, createContext, useEffect, useRef } from "react";
import {
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  Plus,
  Copy,
  Trash2,
  Eye,
  Upload,
  Settings2,
  ClipboardList,
  LayoutDashboard,
  Images,
  House,
  History,
  Search,
  Layers,
  Shield,
  LogOut,
} from "lucide-react";
import Website from "./Website";
import {
  type Site,
  type Plan,
  type Work,
  type Album,
  type Revision,
  type Asset,
  type List,
  rupees,
  paths,
  check,
  seoFor,
  publicSite,
  base,
  slug,
  blank,
  getPhotos,
} from "@/lib/model";
import "./admin.css";
const menus = [
  ["Home", LayoutDashboard],
  ["Packages", ClipboardList],
  ["Projects", House],
  ["Gallery", Images],
  ["Services", Layers],
  ["Site settings", Settings2],
  ["SEO", Search],
  ["History", History],
  ["Client access", Shield],
] as const;
type Tab = (typeof menus)[number][0];
const lists: Partial<Record<Tab, List>> = {
  Projects: "projects",
  Packages: "plans",
  Services: "services",
  Gallery: "albums",
};
const singular: Record<List, string> = {
  plans: "package",
  projects: "project",
  services: "service",
  albums: "album",
};
type Mutate = (edit: (s: Site) => void) => void;
const C = createContext<{
  s: Site;
  edit: Mutate;
  go: (t: Tab, id?: string) => void;
  alert: (v: string) => void;
  uploading: (v: boolean) => void;
}>(null!);
const useEditor = () => useContext(C);
function Field({
  label,
  v,
  set,
  rows = 0,
  type = "text",
  hint,
  placeholder,
}: {
  label: string;
  v: string | number;
  set: (v: string) => void;
  rows?: number;
  type?: string;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <label className="field">
      {label}
      {rows ? (
        <textarea
          value={v}
          rows={rows}
          placeholder={placeholder}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <input
          value={v}
          type={type}
          placeholder={placeholder}
          onChange={(e) => set(e.target.value)}
        />
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Tick({
  text,
  on,
  set,
}: {
  text: string;
  on: boolean;
  set: (b: boolean) => void;
}) {
  return (
    <label className="tick">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => set(e.target.checked)}
      />
      {text}
    </label>
  );
}
function Pick({
  label,
  v,
  options,
  set,
}: {
  label: string;
  v: string;
  options: (string | { id: string; name: string })[];
  set: (v: string) => void;
}) {
  return (
    <label className="field">
      {label}
      <select value={v} onChange={(e) => set(e.target.value)}>
        {options.map((a) =>
          typeof a === "string" ? (
            <option key={a} value={a}>
              {a || "None"}
            </option>
          ) : (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ),
        )}
      </select>
    </label>
  );
}
function swap<T>(a: T[], i: number, d: number) {
  if (i + d >= 0 && i + d < a.length) [a[i], a[i + d]] = [a[i + d], a[i]];
}
function Sort({
  i,
  length,
  move,
  remove,
}: {
  i: number;
  length: number;
  move: (n: number) => void;
  remove?: () => void;
}) {
  return (
    <div className="sort">
      <button disabled={i === 0} onClick={() => move(-1)} title="Move up">
        <ArrowUp size={16} />
      </button>
      <button
        disabled={i === length - 1}
        onClick={() => move(1)}
        title="Move down"
      >
        <ArrowDown size={16} />
      </button>
      {remove && (
        <button
          onClick={() => {
            if (confirm("Remove this item from the draft?")) remove();
          }}
          title="Remove"
        >
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
}
function newEntry(s: Site, list: List, copy?: Plan): any {
  const name = copy ? copy.name + " copy" : "New " + singular[list];
  let n = 1;
  while (s[list].some((v) => v.slug === slug(name + " " + n))) n++;
  const common = {
    name: name + " " + n,
    id: blank(),
    live: false,
    slug: slug(name + " " + n),
  };
  if (copy) return { ...structuredClone(copy), ...common };
  if (list === "plans") return { ...common, rate: 0, picks: [], sections: [] };
  if (list === "services") return { ...common, intro: "", body: "", img: "" };
  const item = { ...common, desc: "", photos: [] };
  return list === "projects"
    ? {
        ...item,
        status: "Completed",
        featured: true,
        town: "",
        area: "",
        category: "Residential",
        date: "",
        plan: "",
        service: "",
      }
    : item;
}
function create(
  s: Site,
  list: List,
  edit: Mutate,
  go: (t: Tab, id?: string) => void,
  copy?: Plan,
) {
  const entry = newEntry(s, list, copy);
  edit((a) => a[list].push(entry));
  go((Object.keys(lists) as Tab[]).find((t) => lists[t] === list)!, entry.id);
}
function Dashboard({ history }: { history: Revision[] }) {
  const { s, edit, go } = useEditor(),
    live = publicSite(s);
  return (
    <>
      <div className="adminStats">
        {(
          [
            ["Packages", live.plans.length],
            ["Projects", live.projects.length],
            ["Gallery", live.photos.length],
            ["Services", live.services.length],
          ] as const
        ).map(([t, n]) => (
          <button key={t} onClick={() => go(t)}>
            <span>{t === "Gallery" ? "Photos" : t}</span>
            <strong>{n}</strong>
          </button>
        ))}
      </div>
      <section className="panel">
        <h3>Quick actions</h3>
        <div className="actions">
          <button
            className="btn rust"
            onClick={() => create(s, "projects", edit, go)}
          >
            <Plus size={18} />
            Add project
          </button>
          <button className="btn line" onClick={() => go("Gallery", "media")}>
            Add photos
          </button>
          <button className="btn line" onClick={() => go("Packages")}>
            Edit packages
          </button>
        </div>
      </section>
      <section className="panel">
        <h3>Before you go public</h3>
        {!s.profile.wa && (
          <p>
            WhatsApp is waiting for a business number.{" "}
            <button className="textLink" onClick={() => go("Site settings")}>
              Set contact details
            </button>
          </p>
        )}
        <p>
          {
            s.projects.filter((x) => x.live && x.status === "Design concept")
              .length
          }{" "}
          visible design concepts. Upload your own completed projects and hide
          any concepts you want to retire.
        </p>
        <p>
          {s.plans.filter((x) => !x.live).length} hidden packages ·{" "}
          {s.projects.filter((x) => !x.live).length} hidden projects ·{" "}
          {s.photos.filter((x) => !x.approved).length} unapproved photos
        </p>
        <p>
          Check the Gold bathroom allowance, Diamond tile and granite entries,
          Royal finish options and separate charges with the team. The original
          rates and wording are available under History.
        </p>
      </section>
      <section className="panel">
        <h3>Last saved change</h3>
        {history[0] ? (
          <p>
            {history[0].summary} · {history[0].kind} ·{" "}
            {new Date(history[0].created).toLocaleDateString("en-IN")}
          </p>
        ) : (
          <p>Initial catalogue from Sqft RATE SPECIFICATION.xlsx</p>
        )}
        <button className="textLink" onClick={() => go("History")}>
          Open revision history
        </button>
      </section>
    </>
  );
}
function Catalogue({ tab, id }: { tab: Tab; id: string }) {
  const { s, edit, go } = useEditor(),
    [search, query] = useState("");
  const t = lists[tab]!,
    index = s[t].findIndex((v) => v.id === id),
    item = s[t][index];
  const set = (changes: any) =>
    edit((a) => Object.assign(a[t][index], changes));
  if (t === "albums" && id === "media")
    return (
      <>
        <button className="back" onClick={() => go(tab)}>
          <ChevronLeft size={17} />
          All albums
        </button>
        <Media />
      </>
    );
  if (!item)
    return (
      <>
        <div className="listTools">
          <input
            type="search"
            placeholder={"Search " + base(t)}
            aria-label={"Search " + base(t)}
            value={search}
            onChange={(e) => query(e.target.value)}
          />
          <div className="actions">
            {t === "albums" && (
              <button className="btn line" onClick={() => go(tab, "media")}>
                All photos
              </button>
            )}
            <button className="btn rust" onClick={() => create(s, t, edit, go)}>
              <Plus size={18} />
              Add {singular[t]}
            </button>
          </div>
        </div>
        <div className="panel list">
          {s[t].map((item, i) => {
            const sub =
              "rate" in item
                ? rupees(item.rate) +
                  " / sq ft · " +
                  item.sections.length +
                  " sections"
                : "status" in item
                  ? [
                      item.status,
                      item.category,
                      item.town,
                      item.photos.length + " photos",
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : "photos" in item
                    ? item.photos.length + " photos"
                    : item.intro;
            const cover =
              "photos" in item
                ? getPhotos(s, item.photos)[0]?.url
                : "img" in item
                  ? item.img
                  : "";
            if (
              !(item.name + " " + sub)
                .toLowerCase()
                .includes(search.toLowerCase())
            )
              return null;
            return (
              <div className="listItem" key={item.id}>
                <button className="selectItem" onClick={() => go(tab, item.id)}>
                  {cover && <Image src={cover} alt="" />}
                  <span>
                    <b>{item.name || "Untitled"}</b>
                    <small>{sub}</small>
                  </span>
                </button>
                <span className={item.live ? "status" : "status off"}>
                  {item.live ? "Visible" : "Hidden"}
                </span>
                <Sort
                  i={i}
                  length={s[t].length}
                  move={(d) => edit((a) => swap<any>(a[t], i, d))}
                />
                <button className="textLink" onClick={() => go(tab, item.id)}>
                  Edit
                </button>
              </div>
            );
          })}
          {!s[t].length && <p>Add your first {singular[t]} above.</p>}
        </div>
        {t === "albums" && (
          <section className="panel">
            <h3>Photo library</h3>
            <p>
              Add individual images, edit descriptions or choose which project
              photos appear in the gallery.
            </p>
            <button className="btn line" onClick={() => go(tab, "media")}>
              Manage {s.photos.length} photos
            </button>
          </section>
        )}
      </>
    );
  return (
    <>
      <div className="listTools">
        <button className="back" onClick={() => go(tab)}>
          <ChevronLeft size={17} />
          All {base(t)}
        </button>
        <div className="actions">
          {"rate" in item && (
            <button
              className="btn line"
              onClick={() => create(s, t, edit, go, item)}
            >
              <Copy size={16} />
              Duplicate
            </button>
          )}
          <button
            className="textLink"
            onClick={() => {
              if (
                !confirm(
                  "Remove " +
                    item.name +
                    " from this draft? You can recover saved versions in History.",
                )
              )
                return;
              edit((a) => {
                a[t].splice(index, 1);
                if (t === "projects")
                  a.photos
                    .filter((v) => v.owner === id)
                    .forEach((v) => {
                      v.owner = "";
                      v.gallery = false;
                      v.approved = false;
                      a.albums.forEach(
                        (r) => (r.photos = r.photos.filter((k) => k !== v.id)),
                      );
                    });
                delete a.seo["/" + base(t) + "/" + item.slug];
              });
              go(tab);
            }}
          >
            Remove
          </button>
        </div>
      </div>
      <section className="panel">
        <div className="formrow">
          <Field
            label="Name"
            v={item.name}
            set={(name) =>
              set({
                name,
                ...(item.slug === slug(item.name) ? { slug: slug(name) } : {}),
              })
            }
          />
          <Field
            label={"Page address · /" + base(t) + "/"}
            v={item.slug}
            set={(v) =>
              set({ slug: v.toLowerCase().replace(/[^a-z0-9-]/g, "-") })
            }
          />
        </div>
        <Tick
          text="Show on website after publishing"
          on={item.live}
          set={(live) => set({ live })}
        />
      </section>
      {"rate" in item ? (
        <PlanEditor p={item} index={index} set={set} />
      ) : "photos" in item ? (
        <>
          <section className="panel">
            <Field
              label="Description"
              rows={4}
              v={item.desc}
              set={(desc) => set({ desc })}
            />
            {"status" in item && <ProjectFields p={item} set={set} />}
          </section>
          <Media owner={item} />
        </>
      ) : (
        <section className="panel">
          <Field
            label="Subtitle"
            v={item.intro}
            set={(intro) => set({ intro })}
          />
          <Field
            label="Service description"
            rows={6}
            v={item.body}
            set={(body) => set({ body })}
          />
          {item.img && (
            <Image className="adminImage" src={item.img} alt="Service" />
          )}
          <Uploader
            label="Replace image"
            done={(files) => set({ img: files[0].url })}
          />
        </section>
      )}
    </>
  );
}
function ProjectFields({
  p,
  set,
}: {
  p: Work;
  set: (v: Partial<Work>) => void;
}) {
  const { s } = useEditor();
  return (
    <>
      <div className="formrow">
        <Pick
          label="Status"
          v={p.status}
          options={["Completed", "Ongoing", "Design concept"]}
          set={(status) =>
            set({ status, ...(status === "Ongoing" ? { date: "" } : {}) })
          }
        />
        <Field
          label="Category"
          v={p.category}
          set={(category) => set({ category })}
        />
        <Field
          label="Town or district"
          v={p.town}
          set={(town) => set({ town })}
        />
        <Field
          label="Built-up area in sq ft"
          type="number"
          v={p.area}
          set={(area) => set({ area })}
        />
        {p.status === "Completed" && (
          <Field
            type="month"
            label="Completion month"
            v={p.date}
            set={(date) => set({ date })}
          />
        )}
        <Pick
          label="Related service"
          v={p.service}
          options={["", ...s.services]}
          set={(service) => set({ service })}
        />
        <Pick
          label="Related package"
          v={p.plan}
          options={["", ...s.plans]}
          set={(plan) => set({ plan })}
        />
      </div>
      <Tick
        text="Feature on the homepage"
        on={p.featured}
        set={(featured) => set({ featured })}
      />
    </>
  );
}
function PlanEditor({
  p,
  index,
  set,
}: {
  p: Plan;
  index: number;
  set: (v: Partial<Plan>) => void;
}) {
  const { edit } = useEditor(),
    modify = (fn: (p: Plan) => void) => edit((a) => fn(a.plans[index]));
  const [filter, search] = useState(""),
    q = filter.trim().toLowerCase();
  return (
    <>
      <section className="panel">
        <Field
          label="Rate in ₹ per sq ft"
          type="number"
          v={p.rate || ""}
          set={(v) => set({ rate: Number(v) })}
        />
        <h3>Card highlights</h3>
        <p>
          Pick up to three lines from this package. Clearing all picks shows the
          first three items.
        </p>
        <div className="highlights">
          {[0, 1, 2].map((i) => (
            <Pick
              key={i}
              label={"Line " + (i + 1)}
              v={p.picks[i] || ""}
              options={[
                "",
                ...p.sections.flatMap((a) =>
                  a.rows
                    .filter((r) => !r.heading)
                    .map((r) => ({
                      id: r.id,
                      name:
                        (r.key || a.name) +
                        " · " +
                        (r.key && r.text.includes(":")
                          ? r.text.slice(r.text.indexOf(":") + 1).trim()
                          : r.text),
                    })),
                ),
              ]}
              set={(v) =>
                modify((plan) => {
                  plan.picks[i] = v;
                })
              }
            />
          ))}
        </div>
      </section>
      <section className="panel">
        <h3>Specifications</h3>
        <p>
          Enter each item as a full line. Separate a label and value with a
          colon. The comparison label pairs the same item across packages.
        </p>
        <div className="listTools">
          <input
            type="search"
            aria-label="Find a row"
            placeholder="Find a row or section"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          <button
            className="btn line"
            onClick={() => {
              search("");
              modify((plan) =>
                plan.sections.push({
                  id: blank(),
                  name: "New section",
                  rows: [],
                }),
              );
            }}
          >
            <Plus size={17} />
            Add section
          </button>
        </div>
        {p.sections.map((a, i) => {
          if (
            q &&
            ![a.name, ...a.rows.map((r) => r.text + " " + (r.key || ""))]
              .join(" ")
              .toLowerCase()
              .includes(q)
          )
            return null;
          const modifySection = (fn: (v: typeof a) => void) =>
            modify((plan) => fn(plan.sections[i]));
          return (
            <details key={a.id + String(!!q)} open={!!q || !a.rows.length}>
              <summary>
                {a.name || "Untitled"} <small>{a.rows.length} rows</small>
              </summary>
              <div className="rowEdit">
                <Field
                  label="Section title"
                  v={a.name}
                  set={(n) => modifySection((v) => (v.name = n))}
                />
                <Sort
                  i={i}
                  length={p.sections.length}
                  move={(d) => modify((plan) => swap(plan.sections, i, d))}
                  remove={() =>
                    modify((plan) => {
                      plan.sections.splice(i, 1);
                      plan.picks = plan.picks.filter(
                        (id) => !a.rows.some((r) => r.id === id),
                      );
                    })
                  }
                />
              </div>
              {a.rows.map((r, j) => {
                const row = (data: Partial<typeof r>) =>
                  modifySection((v) => Object.assign(v.rows[j], data));
                return (
                  <div
                    className={"rowEdit " + (r.heading ? "subtitle" : "")}
                    key={r.id}
                  >
                    <div>
                      <Field
                        label={
                          (r.heading ? "Subheading" : "Specification") +
                          (/^\d+$/.test(r.id) ? " · row " + r.id : "")
                        }
                        rows={r.text.length > 75 ? 3 : 0}
                        v={r.text}
                        set={(text) => row({ text })}
                      />
                      <div className="rowExtra">
                        <Tick
                          text="Heading"
                          on={r.heading}
                          set={(heading) =>
                            row(
                              heading
                                ? { heading, key: undefined }
                                : { heading },
                            )
                          }
                        />
                        {!r.heading && (
                          <input
                            aria-label="Comparison label"
                            value={r.key || ""}
                            placeholder="Comparison label (optional)"
                            onChange={(e) => row({ key: e.target.value })}
                          />
                        )}
                      </div>
                    </div>
                    <Sort
                      i={j}
                      length={a.rows.length}
                      move={(d) => modifySection((v) => swap(v.rows, j, d))}
                      remove={() =>
                        modify((plan) => {
                          plan.sections[i].rows.splice(j, 1);
                          plan.picks = plan.picks.filter((v) => v !== r.id);
                        })
                      }
                    />
                  </div>
                );
              })}
              <div className="actions">
                {[false, true].map((heading) => (
                  <button
                    key={String(heading)}
                    className="btn line"
                    onClick={() =>
                      modifySection((v) =>
                        v.rows.push({ id: blank(), heading, text: "" }),
                      )
                    }
                  >
                    <Plus size={15} />
                    {heading ? "Subheading" : "Item"}
                  </button>
                ))}
              </div>
            </details>
          );
        })}
      </section>
    </>
  );
}
async function upload(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error("Use JPEG, PNG or WebP, up to 10 MB per photo.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let quality = 0.88;
  const compress = () =>
    new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b ? resolve(b) : reject(Error("Could not prepare this image.")),
        "image/webp",
        quality,
      ),
    );
  let blob = await compress();
  while (blob.size > 700000 && quality > 0.45) {
    quality -= 0.1;
    blob = await compress();
  }
  if (blob.size > 700000 || blob.type !== "image/webp")
    throw Error("Use a smaller photo or try a browser with WebP support.");
  const url = await uploadImage(blob);
  return {
    url,
    title: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
  };
}
function Uploader({
  multiple = false,
  label,
  done,
}: {
  multiple?: boolean;
  label: string;
  done: (items: { url: string; title: string }[]) => void;
}) {
  const { uploading } = useEditor();
  const file = useRef<HTMLInputElement>(null),
    [busy, progress] = useState(""),
    [err, warn] = useState("");
  async function send(items: File[]) {
    if (!items.length) return;
    uploading(true);
    warn("");
    const files = [],
      errors = [];
    try {
      for (const [i, item] of items.entries()) {
        progress("Uploading " + (i + 1) + " of " + items.length);
        try {
          files.push(await upload(item));
        } catch (e) {
          errors.push(item.name + " — " + (e as Error).message);
        }
      }
      if (files.length) done(files);
      warn(errors.join("\n"));
    } finally {
      progress("");
      uploading(false);
      if (file.current) file.current.value = "";
    }
  }
  return (
    <div className="upload">
      <button
        className="btn line"
        disabled={!!busy}
        onClick={() => file.current?.click()}
      >
        <Upload size={16} />
        {busy || label}
      </button>
      <input
        type="file"
        hidden
        multiple={multiple}
        accept="image/jpeg,image/png,image/webp"
        ref={file}
        onChange={(e) => send(Array.from(e.target.files || []))}
      />
      {err && <p role="alert">{err}</p>}
    </div>
  );
}
function Media({ owner }: { owner?: Work | Album }) {
  const { s, edit } = useEditor(),
    [search, query] = useState("");
  const ids = owner ? owner.photos : s.photos.map((p) => p.id);
  const list = getPhotos(s, ids);
  const project = owner && "status" in owner ? owner : null;
  function source(a: Site) {
    return project
      ? a.projects.find((p) => p.id === project.id)!
      : a.albums.find((p) => p.id === owner!.id)!;
  }
  const used = (id: string) =>
    [...s.projects, ...s.albums]
      .filter((v) => v.photos.includes(id))
      .map((v) => v.name)
      .join(", ");
  const choices = s.photos
    .filter((p) => !ids.includes(p.id) && (!project || !p.owner))
    .map((v) => ({ id: v.id, name: v.title || v.alt || "Untitled" }));
  return (
    <>
      <section className="panel">
        <h3>
          {project ? "Project photos" : owner ? "Album photos" : "All photos"}
        </h3>
        <p>
          {owner
            ? "The first photo is the cover. Use the arrows to reorder. "
            : ""}
          Upload JPEG, PNG or WebP files up to 10 MB each. Add alternative text
          and approve each new photo before publishing.
        </p>
        <Uploader
          multiple
          label="Add photos"
          done={(items) =>
            edit((a) => {
              const images = items.map((item) => ({
                ...item,
                id: blank(),
                alt: "",
                category: project?.category || owner?.name || "General",
                owner: project?.id || "",
                gallery: !owner || !!project,
                approved: false,
                concept: project?.status === "Design concept",
              }));
              a.photos.unshift(...images);
              if (owner) source(a).photos.push(...images.map((i) => i.id));
            })
          }
        />
        {owner && choices.length > 0 && (
          <Pick
            label="Add an existing photo"
            v=""
            options={["", ...choices]}
            set={(v) => {
              if (v)
                edit((a) => {
                  source(a).photos.push(v);
                  if (project)
                    a.photos.find((i) => i.id === v)!.owner = project.id;
                });
            }}
          />
        )}
        {!owner && (
          <Field
            label="Find photos"
            v={search}
            set={query}
            placeholder="Search titles or categories"
          />
        )}
      </section>
      {list.map((item, i) => {
        if (
          ![item.title, item.alt, item.category]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase())
        )
          return null;
        const set = (v: Partial<Asset>) =>
          edit((a) =>
            Object.assign(a.photos.find((p) => p.id === item.id)!, v),
          );
        const usage = used(item.id);
        return (
          <section key={item.id} className="panel editPhoto">
            <div>
              <Image src={item.url} alt={item.alt} loading="lazy" />
              {owner && i === 0 && <small>Cover photo</small>}
              <Sort
                i={i}
                length={list.length}
                move={(d) =>
                  edit((a) =>
                    owner ? swap(source(a).photos, i, d) : swap(a.photos, i, d),
                  )
                }
                remove={() =>
                  edit((a) => {
                    if (owner) {
                      source(a).photos.splice(i, 1);
                      if (project) {
                        const p = a.photos.find((v) => v.id === item.id)!;
                        p.owner = "";
                        p.gallery = false;
                      }
                    } else {
                      a.photos = a.photos.filter((v) => v.id !== item.id);
                      for (const p of [...a.projects, ...a.albums])
                        p.photos = p.photos.filter((v) => v !== item.id);
                    }
                  })
                }
              />
              <small>{usage ? "Used in " + usage : "Standalone image"}</small>
            </div>
            <div>
              <div className="formrow">
                <Field
                  label="Photo title"
                  v={item.title}
                  set={(title) => set({ title })}
                />
                <Field
                  label="Category"
                  v={item.category}
                  set={(category) => set({ category })}
                />
              </div>
              <Field
                label="Alternative text"
                v={item.alt}
                set={(alt) => set({ alt })}
              />
              <div className="actions">
                <Tick
                  text="Approved for use"
                  on={item.approved}
                  set={(approved) => set({ approved })}
                />
                <Tick
                  text="Show in main gallery"
                  on={item.gallery}
                  set={(gallery) => set({ gallery })}
                />
                <Tick
                  text="Design concept"
                  on={item.concept}
                  set={(concept) => set({ concept })}
                />
              </div>
              {!owner && (
                <p>
                  Removing here detaches the image from every project and album.
                </p>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
function Settings() {
  const {
    s: { profile: p },
    edit,
  } = useEditor();
  const field = (
    k: keyof Site["profile"],
    label: string,
    rows = 0,
    hint = "",
  ) => (
    <Field
      v={p[k]}
      set={(v) =>
        edit(
          (s) =>
            (s.profile[k] = ["phone", "wa"].includes(k)
              ? v.replace(/\D/g, "")
              : v),
        )
      }
      label={label}
      rows={rows}
      hint={hint}
    />
  );
  return (
    <>
      <section className="panel">
        <h3>Business and contacts</h3>
        {field("brand", "Business name")}
        <p>
          For India, enter 91 followed by the 10-digit number. Leave unused
          contacts empty.
        </p>
        <div className="formrow">
          {field("wa", "WhatsApp number")}
          {field("phone", "Call number")}
          {field("email", "Email")}
          {field("hours", "Opening hours")}
        </div>
        {field("towns", "Service areas")}
        {field("address", "Office address", 2)}
        {field("greeting", "Enquiry greeting")}
      </section>
      <section className="panel">
        <h3>Brand and content</h3>
        {p.logo ? (
          <>
            <Image src={p.logo} className="adminImage" alt={p.brand} />
            <button
              className="textLink"
              onClick={() => edit((s) => (s.profile.logo = ""))}
            >
              Use text instead
            </button>
          </>
        ) : (
          <p>The business name appears until you upload your logo.</p>
        )}
        <Uploader
          label="Upload logo"
          done={(files) => edit((s) => (s.profile.logo = files[0].url))}
        />
        {field(
          "headline",
          "Homepage headline",
          2,
          "Use a line break to control the heading.",
        )}
        {field("intro", "Introduction", 3)}
        {field("about", "About the company", 5)}
        {field("note", "Pricing note", 3)}
      </section>
    </>
  );
}
function SearchSettings() {
  const { s, edit } = useEditor(),
    [path, select] = useState("/");
  const meta = seoFor(s, path),
    custom = s.seo[path] || { title: "", desc: "" };
  const update = (v: Partial<typeof meta>) =>
    edit((a) => (a.seo[path] = { ...custom, ...v }));
  const matches = paths(s).filter(
    (k) => k !== path && seoFor(s, k).title === meta.title,
  );
  return (
    <section className="panel">
      <h3>Search and sharing</h3>
      <p>
        Leave fields empty to use the page content. Change individual URLs in
        their respective editors.
      </p>
      <Pick label="Page" v={path} set={select} options={paths(s)} />
      <Field
        label="Page title"
        v={custom.title}
        placeholder={meta.title}
        set={(title) => update({ title })}
      />
      <Field
        label="Search description"
        v={custom.desc}
        placeholder={meta.desc}
        set={(desc) => update({ desc })}
        rows={4}
      />
      {path === "/compare" ? (
        <p>Comparison is always excluded from search.</p>
      ) : (
        <Tick
          text="Hide this page from search engines"
          on={!!custom.hidden}
          set={(hidden) => update({ hidden })}
        />
      )}
      <div className="snippet">
        <small>{path}</small>
        <h3>{meta.title}</h3>
        <p>{meta.desc}</p>
      </div>
      {!!matches.length && (
        <p role="alert">This title also appears on {matches.join(", ")}.</p>
      )}
    </section>
  );
}
function Access({ manager }: { manager: string }) {
  const [email, change] = useState(manager),
    [value, set] = useState(manager),
    [busy, wait] = useState(false);
  const { alert } = useEditor();
  async function save() {
    if (
      !confirm(
        value
          ? "Allow this client to edit and publish all site content?"
          : "Remove the client’s editing access?",
      )
    )
      return;
    wait(true);
    try {
      const uid = await active()!.setClient(value.trim());
      change(uid);
      set(uid);
      alert("Client access updated.");
    } catch (e) {
      alert((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel">
      <h3>Client editor</h3>
      <p>
        Only the site owner can appoint one additional editor. This takes effect
        immediately and is separate from content publishing. Use the client’s
        UID from Firebase Authentication. Clear the field to remove them.
      </p>
      <p>
        Create the user in Firebase Authentication first. No invitation is sent
        here.
      </p>
      <Field label="Authorised Firebase UID" v={value} set={set} type="text" />
      <button
        className="btn rust"
        disabled={busy || value === email}
        onClick={save}
      >
        Update access
      </button>
    </section>
  );
}
type Props = {
  initial: Site;
  rev: number;
  history: Revision[];
  name: string;
  signout: () => void;
  owner: boolean;
  manager: string;
};
export default function Admin(props: Props) {
  const [s, set] = useState(props.initial),
    [rev, version] = useState(props.rev),
    [hist, history] = useState(props.history),
    [tab, select] = useState<Tab>("Home"),
    [id, choose] = useState(""),
    [dirty, mark] = useState(false),
    [msg, notify] = useState(""),
    [busy, wait] = useState(false),
    [preview, view] = useState(""),
    [note, annotate] = useState(""),
    [confirming, confirmSave] = useState(false);
  const edit: Mutate = (fn) => {
    set((old) => {
      const copy = structuredClone(old);
      fn(copy);
      return copy;
    });
    mark(true);
    notify("");
  };
  useEffect(() => {
    if (!dirty) return;
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  const go = (t: Tab, i = "") => {
    if (busy) return;
    select(t);
    choose(i);
    notify("");
    window.scrollTo(0, 0);
  };
  const pub = publicSite(s);
  const t = lists[tab],
    obj = t ? s[t].find((v) => v.id === id) : null;
  const route = t ? "/" + base(t) + (obj?.live ? "/" + obj.slug : "") : "/";
  function startPreview() {
    const issue = check(s);
    if (issue) {
      notify(issue);
      return;
    }
    view(paths(pub).includes(route) ? route : "/");
    window.scrollTo(0, 0);
  }
  async function save(kind: "draft" | "published") {
    confirmSave(false);
    if (kind === "published") {
      const issue = check(s);
      if (issue) {
        notify(issue);
        return;
      }
    }
    wait(true);
    notify("");
    try {
      const summary =
        note.trim() ||
        [tab, obj?.name].filter(Boolean).join(" · ") + " changes";
      const data = await saveSite({ site: s, rev, kind, summary });
      set(data.site);
      version(data.rev);
      history(data.history);
      mark(false);
      annotate("");
      notify(
        !active()
          ? "Demo only. Changes reset when you reload this tab."
          : kind === "draft"
            ? "Draft saved. Visitors still see the last published version."
            : "Changes published. Refresh the website to see them.",
      );
    } catch (e) {
      notify((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function restore(n: number) {
    if (
      !confirm(
        "Load this version into the editor? Unsaved changes will be replaced.",
      )
    )
      return;
    wait(true);
    try {
      const data = await readVersion(n);
      set(data.site);
      mark(true);
      annotate(n ? "Restored revision " + n : "Restored initial site");
      notify("Version loaded for review. Preview and publish to apply it.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      wait(false);
    }
  }
  if (preview)
    return (
      <>
        <div className="previewBar">
          <b>Draft preview</b>
          <button className="btn cream" onClick={() => view("")}>
            Back to editor
          </button>
        </div>
        <div
          onClickCapture={(e) => {
            const link = (e.target as HTMLElement).closest("a");
            if (!link) return;
            const href = link.getAttribute("href");
            if (!href || href.startsWith("#")) return;
            e.preventDefault();
            if (href.startsWith("/")) {
              const path = href.split("?")[0];
              if (paths(pub).includes(path)) {
                view(path);
                window.scrollTo(0, 0);
              }
            }
          }}
        >
          <Website key={preview} site={pub} path={preview} preview />
        </div>
      </>
    );
  return (
    <C.Provider value={{ s, edit, go, alert: notify, uploading: wait }}>
      <div className="admin">
        <aside>
          <a href="/" target="_blank" rel="noopener" className="adminLogo">
            {s.profile.brand}
          </a>
          <div className="adminLabel">
            {active() ? "Client panel" : "Preview only"}
          </div>
          <nav aria-label="Admin navigation">
            {menus.map(([title, Icon]) =>
              title === "Client access" && !props.owner ? null : (
                <button
                  key={title}
                  aria-current={tab === title ? "page" : undefined}
                  onClick={() => go(title)}
                >
                  <Icon size={18} />
                  {title}
                </button>
              ),
            )}
          </nav>
          <div className="account">
            <span>{props.name}</span>
            <button
              className="exitEditor"
              onClick={() => {
                if (!dirty || confirm("Discard unsaved edits?"))
                  props.signout();
              }}
            >
              <LogOut size={16} />
              {active() ? "Sign out" : "Exit demo"}
            </button>
          </div>
        </aside>
        <main>
          <div className="adminTop">
            <div>
              <h1>{tab === "Home" ? "Dashboard" : tab}</h1>
              <small>
                {busy
                  ? "Working…"
                  : dirty
                    ? "Unsaved changes"
                    : hist[0]?.kind === "draft"
                      ? "Saved draft"
                      : "Published content"}
              </small>
            </div>
            <div className="actions">
              <button
                disabled={busy}
                className="btn line"
                onClick={startPreview}
              >
                <Eye size={16} />
                Preview
              </button>
              <button
                disabled={busy}
                className="btn line"
                onClick={() => save("draft")}
              >
                Save draft
              </button>
              <button
                disabled={busy}
                className="btn rust"
                onClick={() => {
                  const issue = check(s);
                  if (issue) {
                    notify(issue);
                    return;
                  }
                  notify("");
                  confirmSave(true);
                }}
              >
                Publish
              </button>
            </div>
          </div>
          {msg && (
            <div className="notice" role="status">
              {msg}
              <button onClick={() => notify("")}>Dismiss</button>
            </div>
          )}
          {confirming && (
            <div className="approve">
              <div className="panel" role="dialog" aria-label="Publish changes">
                <h3>Publish all changes?</h3>
                <p>
                  {active()
                    ? "All visible items will replace the current published website content."
                    : "Demo only. This change lasts until you reload the tab."}
                </p>
                <Field
                  label="Revision note (optional)"
                  v={note}
                  set={annotate}
                />
                <div className="actions">
                  <button
                    className="btn rust"
                    onClick={() => save("published")}
                  >
                    Publish changes
                  </button>
                  <button
                    className="btn line"
                    onClick={() => confirmSave(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="adminBody" inert={busy || confirming}>
            {!active() && (
              <p className="demoNote">
                Demo editor · Changes stay in this tab until refresh. Use
                Preview to review edits.
              </p>
            )}
            {t ? (
              <Catalogue key={tab + id} tab={tab} id={id} />
            ) : tab === "Home" ? (
              <Dashboard history={hist} />
            ) : tab === "Site settings" ? (
              <Settings />
            ) : tab === "SEO" ? (
              <SearchSettings />
            ) : tab === "Client access" && props.owner ? (
              <Access manager={props.manager} />
            ) : (
              <section className="panel">
                <h3>Revision history</h3>
                <p>
                  Load a saved version as a draft to review before publishing.
                </p>
                {hist.map((h) => (
                  <div className="listItem" key={h.id}>
                    <div>
                      <b>{h.summary}</b>
                      <small>
                        #{h.id} · {h.kind} · {h.author} ·{" "}
                        {new Date(h.created).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}{" "}
                        IST
                      </small>
                    </div>
                    <button className="textLink" onClick={() => restore(h.id)}>
                      Load
                    </button>
                  </div>
                ))}
                <div className="listItem">
                  <div>
                    <b>Original website</b>
                    <small>
                      Initial Excel catalogue, design concepts and settings
                    </small>
                  </div>
                  <button className="textLink" onClick={() => restore(0)}>
                    Load
                  </button>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    </C.Provider>
  );
}
