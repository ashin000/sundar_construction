# Sundar Construction

Responsive construction website and client editor built with React, Vite, TypeScript, Firebase Authentication and Cloud Firestore. Visitors can search specifications, compare packages, review projects and albums, and prepare a WhatsApp enquiry from a plan, service, project or photo.

![Courtyard House design concept](public/photos/hero-sm.webp)

## Run locally

Use Node.js 24 and npm. The app runs without a server process beyond Vite.

```sh
npm ci
npm run dev
```

Open the address Vite prints. The catalogue, projects and gallery work immediately using the supplied content. Without Firebase settings, **/admin** in development offers an isolated editor demo. Reloading clears those demo edits. A production build without a configured project disables editing by default.

## Connect Firebase

1. In [Firebase Console](https://console.firebase.google.com/), create or select a dedicated project and register a **Web app**.
2. Enable **Authentication → Sign-in method → Email/Password**. In **Users**, create the owner account and copy its Firebase UID. Add the production domain and local development hostname under **Authentication → Settings → Authorized domains** as needed.
3. Create a **Cloud Firestore** database in Native mode, using the default database. Start with production permissions. In its Data tab, create the document **settings/access** with a string field named **ownerUid** containing that exact UID. Create this document from the Firebase Console. The app cannot assign its own owner.
4. Install Firebase CLI and sign in. Review any existing rules or indexes in the target project before deploying. These files are intended for a dedicated project.

```sh
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID
```

5. Copy [.env.example](.env.example) to `.env.local`. Fill the following values from the Web app settings. Use the public HTTPS origin without a trailing slash for `VITE_SITE_URL`. Restart Vite after changing these settings.

| Variable | Value |
| --- | --- |
| VITE_FIREBASE_API_KEY | Web app apiKey |
| VITE_FIREBASE_PROJECT_ID | projectId |
| VITE_FIREBASE_APP_ID | appId |
| VITE_FIREBASE_AUTH_DOMAIN | authDomain |
| VITE_SITE_URL | Website origin used for canonical URLs and the sitemap |

All Vite variables are browser-visible. Keep passwords, server tokens, private keys and service-account credentials out of them. Access is enforced by [firestore.rules](firestore.rules). Never grant anonymous write access.

6. Go to **/admin**, sign in as the owner and inspect the catalogue. Open **Site settings** and add the WhatsApp number, telephone, service areas and official logo when supplied. Choose **Preview**, then **Publish** to initialise the live Firestore record. Before the first publication the app reads the bundled seed.
7. To delegate editing, create the client's email/password account in Firebase Authentication. Enter its UID in **Client access**. Only the owner can change or remove the client UID. The client can manage content. Never share the owner's password.

## Build and deploy

```sh
npm run check
npm test
npm run build
npm run preview
```

The build produces **dist/** with HTML for every visitor route, a separate sign-in page, metadata, canonical links, JSON-LD, robots.txt and sitemap.xml. With the Firebase configuration set, the build reads the published snapshot. Rebuild after adding, removing or renaming pages to refresh the static HTML and sitemap. Visitors load the latest published Firestore data on page load. GitHub pushes alone do not deploy Firebase Hosting.

For an approved public launch, use the Firebase Hosting configuration in [firebase.json](firebase.json).

```sh
firebase deploy --only hosting --project YOUR_PROJECT_ID
```

Firebase Hosting can also supply its own Web configuration through its reserved init endpoint on standard web.app and firebaseapp.com hosts. Use the environment file for development, build-time SEO and custom domains. Other static hosts need a fallback to index.html for new dynamic paths. A redirects file is emitted for compatible hosts.

## Verify data access locally

The integration test uses the Firebase Authentication and Firestore emulators with a dedicated demo project. It checks owner login, denied guest writes, hidden drafts, price updates, revision conflicts, approved media, client access and revocation. Expected denied operations appear in the emulator logs. No real project is needed. Tested with Java 21 and Firebase CLI 14.27.0.

```sh
npx --yes firebase-tools@14.27.0 emulators:exec --project demo-sundar --only auth,firestore "node --import tsx tests/firebase.integration.ts"
```

With a compatible Firebase CLI already on PATH, use `npm run test:firebase`.

## Client workflow

- **Packages** edits the price, individual specification rows, subheadings, section order, comparison labels and three card highlights. Duplicate or hide a plan as required. Comparison labels identify the same item across plans.
- **Projects** accepts completed or ongoing work. Enter the name, town, area and description, add multiple photos, write alternative text and approve them. Move the cover first. Enable homepage featuring and website visibility where appropriate.
- **Gallery** manages independent albums and images. Reuse project images without duplicate uploads. Hiding a project also withdraws its images. The first image in each album is the cover.
- **Site settings** controls business information, the optional logo, pricing note and enquiry greeting. Include the country code with each number. Until WhatsApp is set, visitors can copy the enquiry. They must press Send in WhatsApp themselves. The app does not store the visitor's message.
- **SEO** edits titles, descriptions and indexing settings. Change the page slug in its corresponding editor. Previous published slugs redirect to the new address.
- **Save draft** keeps changes private. **Publish** publishes the full set of visible items. The **History** view loads a saved version for review. Simultaneous stale saves are rejected.

## Package catalogue

[The catalogue](src/data/catalogue.json) was extracted from Sheet1 of the owner's Sqft RATE SPECIFICATION workbook. It retains 85 sections and 635 source rows including subheadings. Each original row ID is its Excel row number. The workbook stays outside this public repository.

| Plan | ₹ per sq ft | Rows |
| --- | ---: | ---: |
| Value | 1,899 | 101 |
| Essential | 2,099 | 103 |
| Premium | 2,199 | 106 |
| Gold | 2,299 | 52 |
| Elite | 2,499 | 102 |
| Diamond | 2,499 | 56 |
| Royal | 3,049 | 115 |

Elite and Diamond have distinct specifications at the same rate. The display formatter normalises spacing and a few obvious typos. Before public launch, verify the Gold bathroom allowance, Diamond granite unit, Royal kitchen and staircase finishes, measurement basis, taxes and extra charges with the business.

## Data and assets

| Location | Purpose |
| --- | --- |
| settings/access | Owner UID and optional client UID |
| website/live | Public content, current revision and visible photo IDs |
| editor/latest | Full private draft and recent revision summaries |
| revisions/{id} | Private immutable content snapshot |
| images/{id} | Compressed WebP photo, readable by visitors only while published |

The app resizes uploaded images to a maximum dimension of 2,000 pixels and compresses each to at most 700,000 bytes before upload. The site snapshot references image IDs and is capped at 850,000 bytes. This setup uses Firestore for both content and images. Full revision history and uploaded images consume storage. Removing an image from the website preserves the file for earlier revisions. Monitor usage and plan storage cleanup for a large archive.

The starter photos are generated design concepts. Replace them with authorised photographs before presenting them as completed work. The company name stays as text until a logo is supplied. DM Sans and Bai Jamjuree are self-hosted with licences in [public/fonts](public/fonts/). The design uses Rust `#A0543D`, Earth Brown `#886945`, Soft Grey `#FFFCF3`, Charcoal `#111111` and Warm Beige `#F5E9C6`.
