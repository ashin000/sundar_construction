# Sundar Construction

A responsive construction website and client editor. Visitors can browse packages, search individual specifications, compare two plans, view projects and prepare an enquiry from a specific plan or photograph.

![Courtyard House design concept](public/photos/hero-sm.webp)

The design uses DM Sans and Bai Jamjuree, Rust `#A0543D`, Earth Brown `#886945`, Soft Grey `#FFFCF3`, Charcoal `#111111` and Warm Beige `#F5E9C6`. The business name appears as text until the owner uploads a logo. The supplied visuals are generated architectural concepts. Replace them with approved project photographs when available.

## Quick start

Use Node.js 24 and npm. From the repository root, run the following commands on a fresh checkout.

```sh
npm ci
npm run build
npm run db:init
npm run dev
```

Open [the local website](http://127.0.0.1:5173/) or use the address printed by Vinext. The build generates the local Worker configuration. Run `db:init` only once on an empty local database. Subsequent development sessions need only `npm run dev`.

For the local admin UI, create a private `.dev.vars` file in the repository root containing the following development-only setting. Restart the development server, open [/admin](http://127.0.0.1:5173/admin) on the same loopback host and use the sign-in button.

```dotenv
SITE_OWNER_EMAIL=seedy@sites.test
```

The local Vite plug-in simulates sign-in on loopback. It provides a single test identity. Keep this setting off production. The actual owner's email and user identities are excluded from this repository.

## Catalogue

The seed in [db/catalogue.json](db/catalogue.json) was extracted from Sheet1 of the owner's Sqft RATE SPECIFICATION workbook. It includes 85 sections and 635 rows, including subheadings. Each original item ID is the source row number. The raw spreadsheet stays outside this repository.

| Package | ₹ per sq ft | Source rows |
| --- | ---: | ---: |
| Value | 1,899 | 101 |
| Essential | 2,099 | 103 |
| Premium | 2,199 | 106 |
| Gold | 2,299 | 52 |
| Elite | 2,499 | 102 |
| Diamond | 2,499 | 56 |
| Royal | 3,049 | 115 |

Elite and Diamond have distinct specifications at the same rate. No allowances have been inferred for missing comparison entries. A small display formatter normalises spacing and a few obvious spelling errors. The editor retains source wording.

Before opening the site to customers, confirm the Gold bathroom allowance, Diamond granite unit and repeated tile rows, Royal kitchen and stair finishes, measurements, taxes and separate charges. Review the pricing note with the business.

## Client workflow

1. Open **Site settings**. Enter WhatsApp and call numbers with country codes, service areas and contact details. Leave unavailable values blank. Without a WhatsApp number the message can be copied. The site never auto-sends an enquiry.
2. Use **Packages** to edit rates, headings, rows and the three card highlights. A shared comparison label pairs corresponding fields across plans.
3. Use **Projects** to add a completed or ongoing job. Add multiple images, write descriptions and alternative text, approve the photos and move the cover first. Select the visibility and homepage controls.
4. **Gallery** supports albums, standalone uploads and reuse of project photos. Hide a project to withdraw its own images from public views. Manage shared images carefully.
5. Set **SEO** titles, descriptions and indexing choices. Check the desktop and phone layouts in **Preview**. **Save draft** keeps changes private. **Publish** applies the full visible draft within the current site audience. Use **History** to reload an earlier revision.
6. **Client access** allows the owner to authorise one more editor by their ChatGPT email. Private site viewing access is separate. Adding an editor sends no email.

## Architecture and hosting

- React, TypeScript and Vinext serve server-rendered pages, metadata, schema markup, sitemap and robots rules. App routes live under [app](app/).
- [Website.tsx](components/Website.tsx) and [Admin.tsx](components/Admin.tsx) implement the visitor experience and content manager. [lib/model.ts](lib/model.ts) defines shared validation and visibility rules.
- [db/site.ts](db/site.ts) uses the Cloudflare D1 binding `DB` to store versioned drafts, publications and authorised accounts. A stale editor cannot silently overwrite a later save. Images are resized and stored through the R2 binding `BUCKET`.
- The first read uses [db/seed.ts](db/seed.ts). Once content is published, edits live in D1. GitHub pushes do not overwrite those revisions or automatically redeploy the separately hosted site.
- Production targets the authenticated Sites gateway. Register the target site, supply its project ID in the hosting manifest in the deployment environment, set `SITE_OWNER_EMAIL` as a server secret and provision the bindings and migration in [drizzle](drizzle/). The public checkout excludes hosted project credentials and local state.
- The gateway must strip incoming identity headers and supply its own verified account identity. Do not expose this Worker directly on another host without replacing that integration. A static GitHub Pages upload cannot serve the editor, uploads or database.
- When changing domains, update [lib/address.ts](lib/address.ts) for canonical URLs and the sitemap. Publishing content in the editor does not change visitor sharing permissions.

## Verification

```sh
npm run check
npm test
npm run build
```

The tests exercise catalogue totals, access checks, revision conflicts, publication, price updates, redirects, rollback, image uploads and gallery visibility using a temporary SQLite database and in-memory test storage. They do not modify a hosted database. Font licences are bundled in [public/fonts](public/fonts/).
