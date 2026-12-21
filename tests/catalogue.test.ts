import test from "node:test";
import assert from "node:assert/strict";
import { first, prepare, mediaKeys, pack } from "../src/lib/revisions";
import { publicSite, rows, paths, check, gallery } from "../src/lib/model";
import { initial } from "../src/data/seed";
import { meta, markup } from "../src/lib/meta";

test("Source catalogue, rate order, all sections and 635 unique row IDs", () => {
  const site = publicSite(initial);
  assert.equal(check(site), "");
  assert.equal(site.plans.flatMap((p) => p.sections).length, 85);
  assert.deepEqual(
    site.plans.map((p) => [p.name, p.rate, rows(p).length]),
    [
      ["Value", 1899, 101],
      ["Essential", 2099, 103],
      ["Premium", 2199, 106],
      ["Gold", 2299, 52],
      ["Elite", 2499, 102],
      ["Diamond", 2499, 56],
      ["Royal", 3049, 115],
    ],
  );
  assert.equal(
    new Set(site.plans.flatMap((p) => rows(p).map((r) => r.id))).size,
    635,
  );
  for (const p of site.plans)
    for (const id of p.picks)
      assert.ok(rows(p).some((r) => !r.heading && r.id === id));
  assert.equal(paths(site).length, 25);
  assert.ok(pack(site).length < 850000);
});
test("Private drafts, stale saves, history, renaming, and restore", () => {
  const draft = first().site;
  draft.plans[0].rate = 1901;
  draft.plans[0].slug = "updated-plan";
  const a = prepare(
    { site: draft, kind: "draft", rev: 0, summary: "Edit" },
    first(),
    initial,
    "Admin",
  );
  assert.equal(initial.plans[0].rate, 1899);
  assert.equal(a.site.plans[0].rate, 1901);
  assert.throws(() =>
    prepare(
      { rev: 0, kind: "published", site: draft, summary: "" },
      a,
      initial,
      "Other",
    ),
  );
  const b = prepare(
    { rev: 1, kind: "published", site: a.site, summary: "" },
    a,
    initial,
    "Admin",
  );
  assert.equal(b.site.redirects["/packages/value"], "/packages/updated-plan");
  const c = prepare(
    { rev: 2, kind: "published", site: initial, summary: "" },
    b,
    b.site,
    "Admin",
  );
  assert.equal(c.site.plans[0].rate, 1899);
  assert.equal(c.history.length, 3);
});
test("Hidden projects, galleries, unpublished rates and photos stay outside the visitor snapshot", () => {
  const s = first().site;
  s.photos[0].url = "image:front";
  assert.ok(mediaKeys(publicSite(s)).front);
  s.projects[0].live = false;
  s.plans[0].live = false;
  s.photos[1].approved = false;
  const pub = publicSite(s);
  assert.equal(mediaKeys(pub).front, undefined);
  assert.ok(!paths(pub).includes("/packages/value"));
  assert.ok(
    !gallery(pub).some((photo) => ["hero", "terrace"].includes(photo.id)),
  );
});
test("Invalid contact, invalid price and mislabelled generated work block publication", () => {
  const s = first().site;
  s.profile.wa = "123";
  assert.ok(check(s));
  s.profile.wa = "";
  s.plans[0].rate = 0;
  assert.ok(check(s));
  s.plans[0].rate = 1899;
  s.projects[0].status = "Completed";
  assert.ok(check(s));
});
test("Metadata contains the correct plan rate and escapes custom page text", () => {
  const s = first().site;
  s.seo["/packages/diamond"] = { title: "<title> test", desc: "A & B" };
  const html = markup(meta(s, "/packages/diamond", "https://example.com"));
  assert.ok(html.includes('"price":2499'));
  assert.ok(html.includes("&lt;title&gt; test"));
  assert.ok(html.includes("A &amp; B"));
});
