import Image from "./Image";
import { published } from "../lib/store";
("use client");
import {
  useState,
  useEffect,
  useRef,
  createContext,
  useContext,
  ReactNode,
  TouchEvent,
} from "react";
import {
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Minus,
  Phone,
  MapPin,
  Mail,
  Clock,
  Check,
  MessageCircle,
  Copy,
  Search,
  Columns2,
  ZoomIn,
  DraftingCompass,
  HardHat,
  Sofa,
  KeyRound,
} from "lucide-react";
import {
  Site,
  Asset,
  Plan,
  Work,
  Row,
  clean,
  split,
  rupees,
  rows,
  gallery,
  getPhotos,
  Service,
} from "@/lib/model";
type Enquiry = {
  plan?: Plan;
  project?: Work;
  photo?: Asset;
  service?: Service;
};
const Context = createContext<{
  s: Site;
  path: string;
  ask: (v: Enquiry) => void;
  show: (list: Asset[], n: number) => void;
  preview: boolean;
}>(null!);
const useSite = () => useContext(Context);
const nav = [
  ["Home", "/"],
  ["Services", "/services"],
  ["Projects", "/projects"],
  ["Packages", "/packages"],
  ["Gallery", "/gallery"],
  ["About", "/about"],
];
const symbols = [DraftingCompass, HardHat, Sofa, KeyRound];
const short = (img: string) =>
  img.startsWith("/photos/") ? img.replace(".webp", "-sm.webp") : img;
export function Picture({
  img,
  alt = "",
  hero = false,
}: {
  img: string;
  alt?: string;
  hero?: boolean;
}) {
  return (
    <Image
      className="photo"
      alt={alt}
      src={hero ? img : short(img)}
      srcSet={
        img?.startsWith("/photos/")
          ? short(img) + " 760w, " + img + " 1672w"
          : undefined
      }
      sizes={hero ? "100vw" : "(max-width: 700px) 92vw, 44vw"}
      loading={hero ? "eager" : "lazy"}
      fetchPriority={hero ? "high" : "auto"}
    />
  );
}
function Brand() {
  const {
    s: { profile: p },
  } = useSite();
  return (
    <a className="brand" href="/" aria-label={p.brand + " home"}>
      {p.logo ? (
        <Image src={p.logo} alt={p.brand} />
      ) : p.brand === "Sundar Construction" ? (
        <>
          <strong>Sundar</strong>
          <span>Construction</span>
        </>
      ) : (
        <b>{p.brand}</b>
      )}
    </a>
  );
}
function Header() {
  const { path } = useSite(),
    [open, toggle] = useState(false);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") toggle(false);
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  return (
    <header className="mainbar">
      <div className="wrap bar">
        <Brand />
        <nav aria-label="Primary" className={open ? "open" : ""}>
          {nav.map(([name, to]) => (
            <a
              key={name}
              href={to}
              aria-current={
                path === to || path.startsWith(to + "/") ? "page" : undefined
              }
              onClick={() => toggle(false)}
            >
              {name}
            </a>
          ))}
        </nav>
        <div className="hdr-actions">
          <a className="btn rust contactbtn" href="/contact">
            <Phone size={17} />
            Get in touch
          </a>
          <button
            className="mobileMenu"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Footer() {
  const { s, preview } = useSite();
  return (
    <footer>
      <div className="wrap">
        <div className="footgrid">
          <div>
            <Brand />
            <p>{s.profile.intro}</p>
          </div>
          <div>
            <h3>Explore</h3>
            {nav.slice(1, 4).map(([n, to]) => (
              <a href={to} key={n}>
                {n}
              </a>
            ))}
          </div>
          <div>
            <h3>Company</h3>
            <a href="/gallery">Gallery</a>
            <a href="/about">About us</a>
            <a href="/contact">Contact</a>
          </div>
          <div>
            <h3>Start a conversation</h3>
            <a href="/contact">Discuss your project</a>
            {s.profile.phone && (
              <a href={"tel:+" + s.profile.phone}>+{s.profile.phone}</a>
            )}
            {s.profile.email && (
              <a href={"mailto:" + s.profile.email}>{s.profile.email}</a>
            )}
            <a href="/privacy">Privacy</a>
          </div>
        </div>
        <div className="footnote">
          <span>
            © {new Date().getFullYear()} {s.profile.brand}
          </span>
          {!preview && <a href="/admin">Client login</a>}
        </div>
      </div>
    </footer>
  );
}
function Kicker({ children }: { children: ReactNode }) {
  return <div className="kicker">{children}</div>;
}
function Intro({
  label,
  title,
  body,
  action,
}: {
  label: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="pagehead">
      <div className="wrap headrow">
        <div>
          <Kicker>{label}</Kicker>
          <h1>{title}</h1>
          {body && <p>{body}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
function AskButton({
  q = {},
  text,
  style = "rust",
}: {
  q?: Enquiry;
  text?: string;
  style?: string;
}) {
  const { s, ask } = useSite();
  return (
    <button className={"btn " + style} onClick={() => ask(q)}>
      <MessageCircle size={19} />
      {text || (s.profile.wa ? "Enquire on WhatsApp" : "Enquire now")}
    </button>
  );
}
function Callout() {
  const { s } = useSite();
  return (
    <section className="callout">
      <div className="wrap headrow">
        <div>
          <Kicker>{s.profile.brand}</Kicker>
          <h2>Tell us about your site.</h2>
        </div>
        <AskButton style="cream" text="Start an enquiry" />
      </div>
    </section>
  );
}
function useSwipe(change: (a: number) => void) {
  const x = useRef([0, 0]);
  return {
    onTouchStart: (e: TouchEvent) => {
      const t = e.touches[0];
      x.current = [t.clientX, t.clientY];
    },
    onTouchEnd: (e: TouchEvent) => {
      const t = e.changedTouches[0];
      const d = x.current[0] - t.clientX;
      if (Math.abs(d) > Math.max(55, Math.abs(x.current[1] - t.clientY)))
        change(d > 0 ? 1 : -1);
    },
  };
}
function Arrows({ move }: { move: (a: number) => void }) {
  return (
    <div className="arrows">
      <button aria-label="Previous image" onClick={() => move(-1)}>
        <ChevronLeft size={22} />
      </button>
      <button aria-label="Next image" onClick={() => move(1)}>
        <ChevronRight size={22} />
      </button>
    </div>
  );
}
function Hero() {
  const { s } = useSite(),
    [n, set] = useState(0);
  const picks = s.projects
    .filter((x) => x.featured && getPhotos(s, x.photos).length > 0)
    .sort(
      (a, b) =>
        Number(a.status === "Design concept") -
        Number(b.status === "Design concept"),
    )
    .slice(0, 6);
  const cur = picks[n % picks.length],
    asset = cur && getPhotos(s, cur.photos)[0];
  const move = (d: number) =>
    set((x) => (x + d + picks.length) % Math.max(1, picks.length));
  const swipe = useSwipe(move);
  return (
    <section
      className={"hero" + (!asset ? " plain" : "")}
      aria-label="Featured designs"
      {...swipe}
    >
      <div key={asset?.id || "studio"} className="cover">
        <Picture
          img={asset?.url || "/photos/studio.webp"}
          alt={asset?.alt || "An architectural model and floor plans"}
          hero
        />
      </div>
      <div className="wrap heroInner">
        <div className="heroText">
          <Kicker>Design &amp; construction</Kicker>
          <h1>{s.profile.headline}</h1>
          <p>{s.profile.intro}</p>
          <div className="actions">
            <a className="btn rust" href="/packages">
              Explore packages
            </a>
            <a
              className="btn glass"
              href={picks.length ? "/projects" : "/contact"}
            >
              {picks.length ? "View projects" : "Get in touch"}
            </a>
          </div>
        </div>
        {cur && (
          <div className="heroFoot">
            <div className="slideCount">
              {picks.length > 1 && (
                <>
                  <b>0{(n % picks.length) + 1}</b>
                  <div className="slides">
                    {picks.map((v, i) => (
                      <button
                        className={n % picks.length === i ? "on" : ""}
                        key={v.id}
                        onClick={() => set(i)}
                        aria-label={"Show " + v.name}
                      />
                    ))}
                  </div>
                  <span>0{picks.length}</span>
                </>
              )}
            </div>
            <div className="heroControls">
              <a href={"/projects/" + cur.slug} aria-live="polite">
                <strong>{cur.name}</strong>
                <small>{cur.status}</small>
              </a>
              {picks.length > 1 && <Arrows move={move} />}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
function ServiceStrip() {
  const { s } = useSite();
  return s.services.length ? (
    <section className="strip">
      <div className="wrap striprow">
        {s.services.map((v, i) => {
          const Icon = symbols[i % 4];
          return (
            <a key={v.id} href={"/services/" + v.slug}>
              <Icon size={42} strokeWidth={1.35} />
              <div>
                <h3>{v.name}</h3>
                <span>{v.intro}</span>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  ) : null;
}
function Heading({
  tag,
  title,
  link,
  to,
}: {
  tag: string;
  title: string;
  link?: string;
  to?: string;
}) {
  return (
    <div className="headrow heading">
      <div>
        <Kicker>{tag}</Kicker>
        <h2>{title}</h2>
      </div>
      {link && (
        <a href={to} className="textLink">
          {link}
        </a>
      )}
    </div>
  );
}
function ProjectCard({ v }: { v: Work }) {
  const { s } = useSite(),
    photo = getPhotos(s, v.photos)[0];
  return (
    <a href={"/projects/" + v.slug} className="project-card">
      <div className="frame">
        {photo && <Picture img={photo.url} alt={photo.alt} />}
        <span className="flag">{v.status}</span>
      </div>
      <div className="project-caption">
        <h3>{v.name}</h3>
        <p>
          {[v.category, v.town, v.area ? v.area + " sq ft" : ""]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </a>
  );
}
function Home() {
  const { s } = useSite(),
    works = s.projects
      .filter((w) => w.featured)
      .sort(
        (a, b) =>
          Number(a.status === "Design concept") -
          Number(b.status === "Design concept"),
      )
      .slice(0, 3);
  const shots = gallery(s).slice(0, 4);
  return (
    <>
      <Hero />
      <ServiceStrip />
      {!!works.length && (
        <section className="wrap section">
          <Heading
            tag="Portfolio"
            title="Selected projects"
            link="All projects"
            to="/projects"
          />
          <div className="three">
            {works.map((v) => (
              <ProjectCard key={v.id} v={v} />
            ))}
          </div>
        </section>
      )}
      {!!s.plans.length && (
        <section className="wash">
          <div className="wrap section">
            <Heading
              tag="Pricing"
              title="Construction packages"
              to="/packages"
              link={"View all " + s.plans.length + " packages"}
            />
            <div className="three">
              {s.plans.slice(0, 3).map((p) => (
                <PlanCard key={p.id} p={p} />
              ))}
            </div>
          </div>
        </section>
      )}
      {!!shots.length && (
        <section className="wrap section">
          <Heading
            tag="Gallery"
            title="Spaces and details"
            to="/gallery"
            link="Browse gallery"
          />
          <Photos pics={shots} cols="four" />
        </section>
      )}
      <Callout />
    </>
  );
}
function Projects({ id }: { id?: string }) {
  const { s } = useSite(),
    [f, set] = useState("All"),
    [cat, choose] = useState("All categories");
  const p = s.projects.find((x) => x.slug === id);
  if (p) {
    const photos = getPhotos(s, p.photos),
      plan = s.plans.find((x) => x.id === p.plan),
      service = s.services.find((a) => a.id === p.service);
    return (
      <div className="wrap section">
        <a className="textLink" href="/projects">
          All projects
        </a>
        <div className="headrow detailTitle">
          <div>
            <Kicker>{p.status}</Kicker>
            <h1>{p.name}</h1>
            <p>
              {[p.category, p.town, p.area && p.area + " sq ft", p.date]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <AskButton q={{ project: p }} text="Discuss a similar project" />
        </div>
        <Photos pics={photos} cols="featurePhotos" />
        <div className="copy">
          <h2>
            About the {p.status === "Design concept" ? "concept" : "project"}
          </h2>
          <p>{p.desc}</p>
          {p.status === "Design concept" && (
            <p className="note">
              These images are architectural visualisations.
            </p>
          )}
          <div className="actions">
            {service && (
              <a href={"/services/" + service.slug} className="textLink">
                {service.name}
              </a>
            )}
            <a
              className="textLink"
              href={plan ? "/packages/" + plan.slug : "/packages"}
            >
              {plan ? "Current " + plan.name + " package" : "Explore packages"}
            </a>
          </div>
        </div>
      </div>
    );
  }
  const list = s.projects.filter(
    (p) =>
      (f === "All" || p.status === f) &&
      (cat === "All categories" || p.category === cat),
  );
  return (
    <>
      <Intro
        label="Portfolio"
        title="Our projects"
        body="Explore homes, interiors and architectural ideas by project."
      />
      <div className="wrap section compact">
        <div className="filters">
          <Tabs
            values={["All", ...new Set(s.projects.map((p) => p.status))]}
            val={f}
            on={set}
          />
          <Select
            label="Project category"
            options={[
              "All categories",
              ...new Set(s.projects.map((p) => p.category)),
            ]}
            value={cat}
            change={choose}
          />
        </div>
        {list.length ? (
          <div className="three">
            {list.map((p) => (
              <ProjectCard v={p} key={p.id} />
            ))}
          </div>
        ) : (
          <Empty msg="No matching projects yet." />
        )}
      </div>
      <Callout />
    </>
  );
}
function Empty({ msg }: { msg: string }) {
  return (
    <div className="empty">
      <p>{msg}</p>
      <a className="textLink" href="/contact">
        Talk to our team
      </a>
    </div>
  );
}
function Tabs({
  values,
  val,
  on,
}: {
  values: string[];
  val: string;
  on: (n: string) => void;
}) {
  return (
    <div className="tabs">
      {values.map((a) => (
        <button key={a} aria-pressed={a === val} onClick={() => on(a)}>
          {a}
        </button>
      ))}
    </div>
  );
}
function Select({
  options,
  value,
  change,
  label,
}: {
  options: (string | { key: string; label: string })[];
  value: string;
  change: (a: string) => void;
  label: string;
}) {
  return (
    <div className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((o) =>
          typeof o === "string" ? (
            <option key={o}>{o}</option>
          ) : (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ),
        )}
      </select>
      <ChevronDown size={17} />
    </div>
  );
}
function Photos({ pics, cols = "three" }: { pics: Asset[]; cols?: string }) {
  const { show } = useSite();
  return (
    <div className={"photos " + cols}>
      {pics.map((a, i) => (
        <button
          className="frame"
          key={a.id}
          aria-label={"Open " + a.title}
          onClick={() => show(pics, i)}
        >
          <Picture img={a.url} alt={a.alt} />
          <div className="cap">
            <span>
              {a.title}
              {a.concept && <small>Design concept</small>}
            </span>
            <ZoomIn size={21} />
          </div>
        </button>
      ))}
    </div>
  );
}
function Gallery({ id }: { id?: string }) {
  const { s } = useSite(),
    [cat, set] = useState("All photos"),
    [project, choose] = useState(""),
    album = s.albums.find((x) => x.slug === id);
  const all = album ? getPhotos(s, album.photos) : gallery(s);
  const list = all.filter(
    (p) =>
      (cat === "All photos" || cat === p.category) &&
      (!project || p.owner === project),
  );
  return (
    <>
      <Intro
        label="Photo gallery"
        title={album?.name || "Explore the gallery"}
        body={album?.desc}
        action={
          album ? (
            <a className="textLink" href="/gallery">
              All albums
            </a>
          ) : undefined
        }
      />
      <div className="wrap section compact">
        {!album && s.albums.length > 0 && (
          <div className="albums">
            {s.albums.map((a) => (
              <a key={a.id} href={"/gallery/" + a.slug}>
                <Image
                  alt=""
                  src={short(getPhotos(s, a.photos)[0]?.url || "")}
                />
                <span>
                  {a.name}
                  <small>{a.photos.length} photos</small>
                </span>
              </a>
            ))}
          </div>
        )}
        <div className="filters">
          <Tabs
            values={["All photos", ...new Set(all.map((p) => p.category))]}
            val={cat}
            on={set}
          />
          <Select
            label="Select project"
            options={[
              { key: "", label: "All projects" },
              ...s.projects
                .filter((w) => all.some((i) => i.owner === w.id))
                .map((w) => ({ key: w.id, label: w.name })),
            ]}
            value={project}
            change={choose}
          />
        </div>
        {list.length ? (
          <Photos pics={list} />
        ) : (
          <Empty msg="No photos match this selection." />
        )}
      </div>
      <Callout />
    </>
  );
}
function Price({ p }: { p: Plan }) {
  return (
    <span className="price">
      {rupees(p.rate)} <small>/ sq ft</small>
    </span>
  );
}
function SpecText({ r, highlight = false }: { r: Row; highlight?: boolean }) {
  const [k, v] = split(r);
  return k && v ? (
    <>
      <strong>{clean(highlight && r.key ? r.key : k)}</strong>
      {highlight ? " · " : null}
      <span>{clean(v)}</span>
    </>
  ) : (
    <span className="full">{clean(r.text)}</span>
  );
}
function PlanCard({ p }: { p: Plan }) {
  const { ask } = useSite(),
    details = rows(p).filter((r) => !r.heading);
  const chosen = p.picks
    .map((id) => details.find((r) => r.id === id))
    .filter((r): r is Row => !!r);
  return (
    <article className="plan">
      <h3>
        <a href={"/packages/" + p.slug}>{p.name}</a>
      </h3>
      <Price p={p} />
      <ul>
        {(chosen.length ? chosen : details.slice(0, 3)).map((r) => (
          <li key={r.id}>
            <Check size={18} />
            <div>
              <SpecText r={r} highlight />
            </div>
          </li>
        ))}
      </ul>
      <div className="actions">
        <a className="btn rust" href={"/packages/" + p.slug}>
          View specifications
        </a>
        <button
          className="btn line"
          aria-label={"Enquire about " + p.name}
          onClick={() => ask({ plan: p })}
          title="Enquire now"
        >
          <MessageCircle size={21} />
        </button>
      </div>
    </article>
  );
}
function Packages({ id }: { id?: string }) {
  const { s } = useSite(),
    [sort, order] = useState("Price low to high");
  const p = s.plans.find((x) => x.slug === id);
  if (p) return <PlanDetails p={p} />;
  const list = [...s.plans].sort((a, b) =>
    sort === "Price low to high" ? a.rate - b.rate : b.rate - a.rate,
  );
  return (
    <>
      <Intro
        label="Rates per square foot"
        title="Construction packages"
        body="Choose a package to see the materials, finishes and allowances for each part of your home."
        action={
          list.length > 1 ? (
            <a className="btn rust" href="/compare">
              <Columns2 size={18} />
              Compare packages
            </a>
          ) : null
        }
      />
      <div className="wrap section compact">
        {list.length ? (
          <>
            <div className="filters">
              <h3>
                {list.length} {list.length === 1 ? "package" : "packages"}
              </h3>
              <Select
                label="Sort packages"
                options={["Price low to high", "Price high to low"]}
                value={sort}
                change={order}
              />
            </div>
            <div className="three plans">
              {list.map((p) => (
                <PlanCard p={p} key={p.id} />
              ))}
            </div>
            <p className="note">{s.profile.note}</p>
          </>
        ) : (
          <Empty msg="Contact us for current availability." />
        )}
      </div>
      <Callout />
    </>
  );
}
function PlanDetails({ p }: { p: Plan }) {
  const { s } = useSite(),
    [open, set] = useState<string[]>([p.sections[0]?.id]),
    [find, search] = useState("");
  const q = find.trim().toLowerCase();
  const secs = p.sections
    .map((sec) => {
      if (!q || sec.name.toLowerCase().includes(q)) return sec;
      const result: Row[] = [];
      let heading: Row | undefined,
        match = false;
      for (const r of sec.rows) {
        const hit = clean([r.text, r.key].join(" ")).toLowerCase().includes(q);
        if (r.heading) {
          heading = r;
          match = hit;
        } else if (match || hit) {
          if (heading) {
            result.push(heading);
            heading = undefined;
          }
          result.push(r);
        }
      }
      return { ...sec, rows: result };
    })
    .filter((sec) => sec.rows.length);
  const expanded = secs.every((sec) => open.includes(sec.id));
  return (
    <>
      <div className="pagehead planhead">
        <div className="wrap">
          <a href="/packages" className="textLink">
            All packages
          </a>
          <div className="headrow detailTitle">
            <div>
              <h1>{p.name} package</h1>
              <Price p={p} />
            </div>
            <div className="actions">
              {s.plans.length > 1 && (
                <a className="btn line" href={"/compare?a=" + p.slug}>
                  <Columns2 size={18} />
                  Compare
                </a>
              )}
              <AskButton q={{ plan: p }} />
            </div>
          </div>
        </div>
      </div>
      <div className="wrap section compact specGrid">
        <aside>
          <h3>Specifications</h3>
          {p.sections.map((a, i) => (
            <a
              key={a.id}
              href={"#section-" + a.id}
              onClick={(e) => {
                e.preventDefault();
                search("");
                set((old) => [...old, a.id]);
                requestAnimationFrame(() =>
                  document
                    .getElementById("section-" + a.id)
                    ?.scrollIntoView({ block: "start" }),
                );
              }}
            >
              <small>{String(i + 1).padStart(2, "0")}</small>
              {a.name}
            </a>
          ))}
        </aside>
        <div>
          <div className="filters">
            <label className="search">
              <Search size={19} />
              <input
                type="search"
                aria-label="Search specifications"
                placeholder="Search specifications"
                value={find}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            {q ? (
              <button className="textLink" onClick={() => search("")}>
                Clear
              </button>
            ) : (
              <button
                className="textLink"
                onClick={() => set(expanded ? [] : secs.map((sec) => sec.id))}
              >
                {expanded ? "Collapse all" : "Expand all"}
              </button>
            )}
          </div>
          {secs.length ? (
            secs.map((a) => {
              const yes = !!q || open.includes(a.id);
              return (
                <section className="spec" key={a.id} id={"section-" + a.id}>
                  <h3>
                    <button
                      aria-expanded={yes}
                      disabled={!!q}
                      onClick={() =>
                        set(
                          yes
                            ? open.filter((v) => v !== a.id)
                            : open.concat(a.id),
                        )
                      }
                    >
                      {a.name}
                      {!q && (yes ? <Minus /> : <Plus />)}
                    </button>
                  </h3>
                  <div hidden={!yes}>
                    {a.rows.map((r) =>
                      r.heading ? (
                        <h4 key={r.id}>{clean(r.text)}</h4>
                      ) : (
                        <div className="specRow" key={r.id}>
                          <SpecText r={r} />
                        </div>
                      ),
                    )}
                  </div>
                </section>
              );
            })
          ) : (
            <p>No specifications match this search.</p>
          )}
          <p className="note">{s.profile.note}</p>
          <AskButton q={{ plan: p }} />
        </div>
      </div>
    </>
  );
}
function Compare() {
  const { s } = useSite(),
    [pair, choose] = useState([s.plans[0]?.slug, s.plans[1]?.slug]),
    [diff, set] = useState(false);
  useEffect(() => {
    const url = new URLSearchParams(location.search),
      a = s.plans.find((p) => p.slug === url.get("a")) || s.plans[0],
      b =
        s.plans.find((p) => p.slug === url.get("b") && a !== p) ||
        s.plans.find((p) => p !== a);
    if (a && b) choose([a.slug, b.slug]);
  }, [s]);
  if (s.plans.length < 2) return <Packages />;
  const plans = pair.map((n) => s.plans.find((v) => v.slug === n)!);
  const keys = [
    ...new Set(
      plans.flatMap((p) =>
        rows(p)
          .map((r) => r.key)
          .filter((a): a is string => !!a),
      ),
    ),
  ];
  function change(i: number, val: string) {
    const next = [...pair];
    if (next[1 - i] === val) next[1 - i] = next[i];
    next[i] = val;
    choose(next);
  }
  const values = keys
    .map((key) => ({
      key,
      cells: plans.map((p) => {
        const section = p.sections.find((v) =>
            v.rows.some((r) => r.key === key),
          ),
          r = section?.rows.find((r) => r.key === key);
        if (!r) return "Not specified";
        const text = clean(split(r)[1] || r.text);
        return section?.name === "Items not included"
          ? section.name + " · " + text
          : key === "Kitchen top" && /granit budget/i.test(r.text)
            ? clean(r.text)
            : text;
      }),
    }))
    .filter((r) => !diff || r.cells[0] !== r.cells[1]);
  return (
    <>
      <Intro
        label="Packages"
        title="Compare specifications"
        body="Select two packages to compare key items. Open the full specifications for additional details and separate charges."
        action={
          <a href="/packages" className="textLink">
            All packages
          </a>
        }
      />
      <div className="wrap section compact">
        <div className="compareLine comparison">
          <label className="tick">
            <input
              type="checkbox"
              checked={diff}
              onChange={(e) => set(e.target.checked)}
            />
            Differences only
          </label>
          {plans.map((p, i) => (
            <div key={i}>
              <Select
                label={"Package " + (i + 1)}
                value={p.slug}
                change={(v) => change(i, v)}
                options={s.plans.map((n) => ({ label: n.name, key: n.slug }))}
              />
              <Price p={p} />
            </div>
          ))}
        </div>
        {values.map((r) => (
          <div key={r.key} className="compareLine">
            <strong>{r.key}</strong>
            {r.cells.map((v, i) => (
              <span key={i}>{v}</span>
            ))}
          </div>
        ))}
        {!values.length && (
          <p className="note">
            No differences in the selected comparison fields.
          </p>
        )}
        <div className="compareLine bottomLine">
          <strong>Full details</strong>
          {plans.map((p) => (
            <div key={p.id}>
              <a className="textLink" href={"/packages/" + p.slug}>
                {p.name} specifications
              </a>
              <AskButton q={{ plan: p }} text="Enquire" />
            </div>
          ))}
        </div>
        <p className="note">
          “Not specified” means the package has no matching comparison entry.
          Check its full specification or ask us for clarification.
        </p>
      </div>
    </>
  );
}
function Services({ id }: { id?: string }) {
  const { s } = useSite(),
    service = s.services.find((x) => x.slug === id);
  return (
    <>
      {!service && (
        <Intro label="What we do" title="Our services" body={s.profile.intro} />
      )}
      <div className="wrap section splitList">
        {(service ? [service] : s.services).map((v, i) => (
          <article key={v.id} className="duo">
            <div className="frame">
              {v.img && (
                <Picture
                  img={v.img}
                  alt={v.name + " illustration"}
                  hero={i === 0}
                />
              )}
            </div>
            <div>
              <Kicker>{v.intro}</Kicker>
              {service ? <h1>{v.name}</h1> : <h2>{v.name}</h2>}
              <p>{v.body}</p>
              <div className="actions">
                {service ? (
                  <a href="/packages" className="btn line">
                    View packages
                  </a>
                ) : (
                  <a className="btn line" href={"/services/" + v.slug}>
                    Service details
                  </a>
                )}
                <AskButton q={{ service: v }} text="Enquire" />
              </div>
            </div>
          </article>
        ))}
        {!s.services.length && (
          <Empty msg="Discuss the scope of your build with our team." />
        )}
      </div>
      {service && <ServiceStrip />}
      <Callout />
    </>
  );
}
function About() {
  const { s } = useSite();
  return (
    <>
      <section className="wrap section duo">
        <div className="frame">
          <Picture
            img="/photos/studio.webp"
            alt="Architectural model and floor plans"
            hero
          />
        </div>
        <div>
          <Kicker>About us</Kicker>
          <h1>{s.profile.brand}</h1>
          <p>{s.profile.about}</p>
          {s.profile.towns && <p>Serving {s.profile.towns}</p>}
          <div className="actions">
            <a href="/services" className="btn line">
              Our services
            </a>
            <a href="/contact" className="btn rust">
              Get in touch
            </a>
          </div>
        </div>
      </section>
      <ServiceStrip />
      <Callout />
    </>
  );
}
function Contact() {
  const { s } = useSite(),
    p = s.profile;
  return (
    <section className="wrap section duo contact">
      <div>
        <Kicker>Get in touch</Kicker>
        <h1>Plan your build</h1>
        <p>
          Tell us where you want to build, the floor area you have in mind and
          which finishes you like.
        </p>
        {p.towns && <p>Service areas · {p.towns}</p>}
        {p.address && (
          <p>
            <MapPin />
            {p.address}
          </p>
        )}
        {p.hours && (
          <p>
            <Clock />
            {p.hours}
          </p>
        )}
        {p.phone && (
          <a href={"tel:+" + p.phone}>
            <Phone />+{p.phone}
          </a>
        )}
        {p.email && (
          <a href={"mailto:" + p.email}>
            <Mail />
            {p.email}
          </a>
        )}
        <div className="actions">
          <AskButton
            text={p.wa ? "Enquire on WhatsApp" : "Prepare an enquiry"}
          />
          <a className="textLink" href="/packages">
            View packages
          </a>
        </div>
        {!p.wa && (
          <p className="note">
            WhatsApp is not connected yet. You can prepare and copy a message to
            share with {p.brand}.
          </p>
        )}
      </div>
      <div className="frame">
        <Picture img="/photos/stair.webp" alt="Staircase design concept" hero />
      </div>
    </section>
  );
}
function Privacy() {
  const { s } = useSite();
  return (
    <section className="wrap section">
      <div className="copy">
        <Kicker>{s.profile.brand}</Kicker>
        <h1>Privacy</h1>
        <p>
          The enquiry tool prepares a message in your browser. This website does
          not store the text or contact details you type into that tool.
        </p>
        <p>
          Copying puts the text on your clipboard. When you open WhatsApp, the
          prepared text is shared with WhatsApp. Review it before sending.
          WhatsApp handles that information under its own privacy policy.
        </p>
        <p>
          The admin area uses Firebase Authentication to restrict edits.
          Firestore stores website content, photos, revision dates and editor
          identities.
        </p>
        <a href="/contact" className="textLink">
          Contact {s.profile.brand}
        </a>
      </div>
    </section>
  );
}
function Modal({
  close,
  children,
  large = false,
  label,
}: {
  close: () => void;
  children: ReactNode;
  large?: boolean;
  label: string;
}) {
  const dia = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dia.current!,
      prev = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      ref={dia}
      aria-label={label}
      className={large ? "viewer" : "chat"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dia.current) close();
      }}
    >
      <div>
        <button className="close" aria-label="Close" onClick={close}>
          <X size={21} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function Lightbox({
  list,
  index,
  close,
}: {
  list: Asset[];
  index: number;
  close: () => void;
}) {
  const [n, set] = useState(index),
    [zoom, toggle] = useState(false),
    { s, ask } = useSite();
  const item = list[n],
    project = s.projects.find((v) => item.owner === v.id);
  const move = (d: number) => {
      toggle(false);
      set((i) => (i + d + list.length) % list.length);
    },
    swipe = useSwipe(move);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "ArrowRight") move(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <Modal label="Photo viewer" large close={close}>
      <div
        className={"bigphoto" + (zoom ? " zoomed" : "")}
        {...(zoom ? {} : swipe)}
      >
        <button
          onClick={() => toggle(!zoom)}
          aria-label={zoom ? "Zoom out" : "Zoom in"}
        >
          <Image alt={item.alt} src={item.url} />
        </button>
      </div>
      <div className="lightFoot">
        <div>
          <h3>{item.title}</h3>
          {project && (
            <a className="textLink" href={"/projects/" + project.slug}>
              {project.name}
            </a>
          )}{" "}
          {item.concept && <small>Design concept</small>}
        </div>
        <div className="actions">
          {list.length > 1 && (
            <>
              <span>
                {n + 1} / {list.length}
              </span>
              <Arrows move={move} />
            </>
          )}
          <button
            className="btn rust"
            onClick={() => {
              close();
              ask({ photo: item, project });
            }}
          >
            Enquire
          </button>
        </div>
      </div>
    </Modal>
  );
}
function Enquire({ q, close }: { q: Enquiry; close: () => void }) {
  const { s, preview } = useSite(),
    { profile: b } = s;
  const [area, setArea] = useState(""),
    [town, setTown] = useState(""),
    [extra, setExtra] = useState(""),
    [copied, set] = useState(false),
    [busy, wait] = useState(!preview && !!(q.plan || b.wa)),
    [error, fail] = useState(""),
    [contact, setContact] = useState(b.wa);
  const [plan, update] = useState<
    Pick<Plan, "name" | "slug" | "rate" | "id"> | undefined
  >(q.plan);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (preview) return;
    let live = true;
    published()
      .then((data) => {
        if (!live) return;
        setContact(data.profile.wa);
        if (q.plan) {
          const latest = data.plans.find((p) => p.id === q.plan?.id);
          if (!latest) {
            fail(
              "This package is no longer available. Please check the current packages.",
            );
            return;
          }
          update(latest);
        }
      })
      .catch(() => {
        if (!live) return;
        setContact("");
        if (q.plan)
          fail(
            "Could not confirm the current rate. Reopen the enquiry to try again.",
          );
      })
      .finally(() => {
        if (live) wait(false);
      });
    return () => {
      live = false;
    };
  }, [q, preview]);
  const topic = plan
    ? "the " + plan.name + " package at " + rupees(plan.rate) + " per sq ft"
    : q.photo
      ? "the design in “" +
        q.photo.title +
        "”" +
        (q.project ? " from " + q.project.name : "")
      : q.project
        ? "a project similar to " + q.project.name
        : q.service
          ? q.service.name.toLowerCase()
          : "building a home";
  const path = plan
    ? "/packages/" + plan.slug
    : q.project
      ? "/projects/" + q.project.slug
      : q.service
        ? "/services/" + q.service.slug
        : q.photo
          ? "/gallery"
          : "";
  const message = [
    b.greeting,
    "I’d like to discuss " + topic + ".",
    town.trim() && "Site location · " + town.trim(),
    area && "Built-up area · " + area + " sq ft",
    extra.trim(),
    path && typeof window !== "undefined" ? location.origin + path : "",
  ]
    .filter(Boolean)
    .join("\n");
  useEffect(() => set(false), [message]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      set(true);
    } catch {
      box.current?.select();
      if (document.execCommand("copy")) set(true);
    }
  }
  return (
    <Modal label="Prepare an enquiry" close={close}>
      <Kicker>{b.brand}</Kicker>
      <h2>{plan ? plan.name + " enquiry" : "Start an enquiry"}</h2>
      {error ? (
        <p role="alert">
          {error}{" "}
          <a href="/packages" className="textLink">
            All packages
          </a>
        </p>
      ) : (
        <>
          {plan && plan.rate !== q.plan?.rate && (
            <p className="note">
              The rate has changed. Your message uses the latest published
              price.
            </p>
          )}
          <div className="formrow">
            <label>
              Site location
              <input
                placeholder="Town or city"
                maxLength={90}
                value={town}
                onChange={(e) => setTown(e.target.value)}
              />
            </label>
            <label>
              Area in sq ft
              <input
                inputMode="numeric"
                placeholder="Built-up area"
                value={area}
                onChange={(e) =>
                  setArea(e.target.value.replace(/\D/g, "").slice(0, 8))
                }
              />
            </label>
          </div>
          <label>
            Your question <small>(optional)</small>
            <input
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              maxLength={480}
              placeholder="What do you want to know?"
            />
          </label>
          <label>
            Message preview
            <textarea
              readOnly
              rows={5}
              ref={box}
              value={busy ? "Checking the current rate…" : message}
            />
          </label>
          <p className="note">
            {contact
              ? "Review the message in WhatsApp and press Send."
              : "WhatsApp is not connected yet. Copy this message to share it directly with the team."}
          </p>
          <div className="actions">
            {contact && !busy && (
              <a
                className="btn rust"
                target="_blank"
                rel="noopener noreferrer"
                href={
                  "https://wa.me/" +
                  contact +
                  "?text=" +
                  encodeURIComponent(message)
                }
              >
                <MessageCircle size={18} />
                Open WhatsApp
              </a>
            )}
            <button
              className={"btn " + (contact ? "line" : "rust")}
              disabled={busy}
              onClick={copy}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
              {copied ? "Copied" : "Copy message"}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
export default function Website({
  site: s,
  path,
  preview = false,
}: {
  site: Site;
  path: string;
  preview?: boolean;
}) {
  const [q, ask] = useState<Enquiry | null>(null),
    [viewer, view] = useState<{ list: Asset[]; index: number } | null>(null);
  const [root, id] = path.slice(1).split("/");
  const page =
    root === "projects" ? (
      <Projects id={id} />
    ) : root === "gallery" ? (
      <Gallery id={id} />
    ) : root === "services" ? (
      <Services id={id} />
    ) : root === "packages" ? (
      <Packages id={id} />
    ) : root === "compare" ? (
      <Compare />
    ) : root === "about" ? (
      <About />
    ) : root === "contact" ? (
      <Contact />
    ) : root === "privacy" ? (
      <Privacy />
    ) : (
      <Home />
    );
  return (
    <Context.Provider
      value={{
        s,
        path,
        preview,
        ask,
        show: (list, index) => view({ list, index }),
      }}
    >
      <div className="web">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main">{page}</main>
        <Footer />
        {viewer && <Lightbox {...viewer} close={() => view(null)} />}
        {q && <Enquire q={q} close={() => ask(null)} />}
      </div>
    </Context.Provider>
  );
}
