# VAPELAND — Premium Business Website & Content Platform

VAPELAND is an international specialist vapour retail brand. This repository contains the
production website: a dark, editorial information catalogue for adult customers plus a
protected content-management dashboard that drives every page from a real database.

The site is **informational only** — there is no purchasing, cart, checkout, payment or order
flow anywhere in the product, by design.

---

## Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Frontend | React 19 + TypeScript + Vite | SPA with clean URLs and per-page SEO metadata |
| Styling | Tailwind CSS v4 | Custom brand tokens (ink/coal/mint), fluid typography, reduced-motion aware animations |
| Backend | Hono | One application, two runtimes (Node and Cloudflare Workers) |
| Database | Cloudflare D1 (SQLite) | Node runtime uses a file-backed SQLite adapter implementing the same contract |
| Storage | Cloudflare R2 | Node runtime uses a filesystem adapter implementing the same contract |
| Auth | PBKDF2-SHA256 password hashes + HMAC-signed HttpOnly session cookie | Role-based access (`admin`, `editor`) |
| Hosting | Cloudflare Workers, or any Node 22+ host / Docker | |

### Portable adapters

`server/db.ts` and `server/storage.ts` define narrow contracts (`DB`, `Storage`). Two
implementations exist:

* `createSqliteDB()` / `createFsStorage()` — Node runtime (`server/index.ts`)
* `d1Adapter()` / `r2Storage()` — Cloudflare runtime (`worker.ts`)

Route code in `server/api.ts` is written against the contracts only, so the same validated
endpoints run in both environments.

---

## Project structure

```
src/                      React client
  components/             Layout, navigation, age gate, product card, rich text, SEO
  pages/                  Home, About, Products, ProductDetail, Brands, Stores,
                          Contact, FAQs, Legal (privacy + terms), NotFound
  admin/                  Protected dashboard (/admin)
    AdminApp.tsx          Auth context, login screen, shell navigation
    Dashboard.tsx         Overview metrics and recent activity
    ResourcePage.tsx      Schema-driven CRUD (list, search, create, edit, delete)
    SettingsPage.tsx      Website settings editor
    MessagesPage.tsx      Contact enquiry inbox
    MediaPage.tsx         Upload / browse / delete images
    fields.tsx            Field renderer (text, textarea, longtext, number, boolean,
                          select, image, slug, kv, lines, email, password)
  lib/                    API client, site data provider
server/
  api.ts                  All HTTP routes, validation, error handling
  auth.ts                 PBKDF2 hashing, JWT-style HMAC tokens, cookie sessions
  db.ts                   DB contract + SQLite adapter + migrations
  storage.ts              Storage contract + filesystem adapter
  schema.ts               Canonical DDL (also generates the D1 migration)
  resources.ts            Admin resource/field definitions powering the dashboard
  seed.ts                 Seed content (products, brands, stores, FAQs, pages, settings)
  index.ts                Node entry point (migrate → seed → serve client + API)
worker.ts                 Cloudflare Workers entry point (D1 + R2 + static assets)
wrangler.toml             Cloudflare bindings and deploy configuration
migrations/0001_init.sql  Generated D1 migration (npm run migrations)
shared/types.ts           Types shared by client and server
public/art/               Brand artwork and product imagery (SVG)
```

---

## Local development

```bash
npm install
cp .env.example .env          # optional; sensible defaults are built in
npm run dev:server            # API + database on :3000 (tsx watch)
npm run dev                   # Vite dev server on :5173, proxies /api to :3000
```

Build and run the production bundle exactly as it is deployed:

```bash
npm run build                 # vite build → dist/
npm start                     # tsx server/index.ts (migrates, seeds, serves dist + API)
```

Other scripts:

| Script | Purpose |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` across client, server and worker |
| `npm run seed` | Re-run the idempotent seeder (`server/seed-cli.ts`) |
| `npm run migrations` | Regenerate `migrations/0001_init.sql` from `server/schema.ts` |
| `npm run art` | Regenerate the SVG artwork set in `public/art` |
| `npm run cf:dev` / `cf:deploy` / `cf:migrate` | Wrangler workflows (see below) |

### First sign-in

The seeder creates two accounts the first time the database is empty:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@vapeland.com` | `VapelandAdmin2026!` |
| Editor | `editor@vapeland.com` | `VapelandEditor2026!` |

Override them before the first run with `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `EDITOR_EMAIL` and
`EDITOR_PASSWORD`. **Change these credentials immediately on any public deployment** —
`/admin` → *Team & roles*.

Roles: `admin` can manage everything including team members and site settings; `editor` can
manage catalogue content, pages, FAQs, stores, messages and media but not users or settings.

---

## Admin dashboard (`/admin`)

* Secure login, session cookie (`HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS), 12-hour expiry.
* Overview with catalogue/enquiry metrics and recent activity.
* Schema-driven CRUD for products, categories, brands, stores, FAQs, pages, homepage banners,
  homepage sections and team members — the form fields come from `server/resources.ts`, so
  adding a field there updates the API, the dashboard and validation together.
* Product image upload and replacement, plus a media library backed by R2 (or the filesystem
  adapter in Node).
* Website settings editor: brand copy, contact details, announcement bar, social links,
  SEO defaults and footer text.
* Contact enquiry inbox with read/archive states and mailto reply.
* Every write is validated server-side and persisted to the database; nothing is client-only.

---

## API

Public:

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Liveness probe |
| GET | `/api/bootstrap` | Homepage payload (banners, sections, featured products, settings) |
| GET | `/api/products` | Catalogue search (`q`, `category`, `brand`, `sort`) |
| GET | `/api/products/:slug` | Product detail with brand, category and specs |
| GET | `/api/categories`, `/api/brands`, `/api/brands/:slug` | Taxonomy |
| GET | `/api/stores`, `/api/faqs`, `/api/pages/:slug` | Store, FAQ and page content |
| GET | `/api/settings` | Public website settings |
| POST | `/api/contact` | Contact form submission (validated, stored, rate-limited) |
| GET | `/media/*` | Uploaded image delivery |
| GET | `/robots.txt`, `/sitemap.xml` | SEO endpoints generated from the database |

Admin (session required):

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/admin/login`, `/api/admin/logout` | Session lifecycle |
| GET | `/api/admin/session` | Current user |
| GET | `/api/admin/schema` | Resource definitions, option sets, settings groups |
| GET | `/api/admin/stats` | Dashboard metrics |
| GET/PUT | `/api/admin/settings` | Read/update website settings |
| GET/POST/DELETE | `/api/admin/media`, `/api/admin/upload`, `/api/admin/media/:id` | Media library |
| GET/PATCH/DELETE | `/api/admin/messages`, `/api/admin/messages/:id` | Enquiry inbox |
| GET/POST | `/api/admin/:resource` | List (with `q`) and create |
| GET/PUT/DELETE | `/api/admin/:resource/:id` | Read, update, delete |

---

## Security

* Passwords hashed with PBKDF2-SHA256 (210,000 iterations, per-user salt); compared in constant time.
* Session tokens signed with HMAC-SHA256 and verified before any admin route runs.
* Session secret comes from `SESSION_SECRET`; when unset, the server generates a strong random
  value and persists it in the database. Set `SESSION_SECRET` explicitly in production.
* Role checks on every admin route (`admin` / `editor`), including per-resource `role` gates.
* All input validated and normalised server-side; SQL is always parameterised.
* Uploads restricted by MIME type and size (6 MB), served with `X-Content-Type-Options: nosniff`.
* Credentials are never sent to the client; only `id`, `email`, `name`, `role` are exposed.
* Contact submissions are length-limited and rate-limited per client.

---

## SEO & performance

Per-page `<title>`/meta description, canonical URLs, Open Graph and Twitter cards, JSON-LD
(`Organization`, `Product`, `FAQPage`), `sitemap.xml` and `robots.txt` generated from the
database, semantic landmarks, skip link, keyboard-accessible navigation, focus-visible styles,
`prefers-reduced-motion` support, lazy-loaded imagery and a single ~107 kB gzipped JS bundle.

---

## Cloudflare deployment (Workers + D1 + R2)

```bash
npm i -g wrangler
wrangler login

# 1. Database and bucket
wrangler d1 create vapeland              # copy the database_id into wrangler.toml
wrangler r2 bucket create vapeland-media

# 2. Schema
npm run migrations                       # regenerate from server/schema.ts (already committed)
wrangler d1 migrations apply vapeland --remote

# 3. Secrets
wrangler secret put SESSION_SECRET
wrangler secret put ADMIN_EMAIL
wrangler secret put ADMIN_PASSWORD

# 4. Build the client and deploy the worker
npm run build
wrangler deploy
```

`wrangler.toml` declares the `DB` (D1), `BUCKET` (R2) and `ASSETS` (static client) bindings, with
`not_found_handling = "single-page-application"` so clean URLs resolve. After the first request
the worker also applies the schema idempotently, and seed data can be loaded with
`wrangler d1 execute vapeland --remote --file migrations/0001_init.sql` plus the seeder payload.

---

## Docker / Node hosting

```bash
docker build -t vapeland .
docker run -p 3000:3000 -e SESSION_SECRET=... -e ADMIN_PASSWORD=... vapeland
```

The image builds the client, keeps the runtime TypeScript entry point (`tsx`), listens on
`0.0.0.0:$PORT` and runs as an unprivileged user. SQLite data and local media live in
`DATA_DIR` (`/app/.data`); mount a volume there to persist them across restarts.

Environment variables are documented in `.env.example`.

---

## Content model

`categories`, `brands`, `products`, `stores`, `faqs`, `pages`, `banners`, `sections`,
`settings`, `media`, `contact_messages`, `users` — defined in `server/schema.ts` and exposed to
the dashboard through `server/resources.ts`.

Product entries carry specification key/value pairs, flavour notes, compatibility lines,
material declarations, warranty text and a visible `updated_at`, so the catalogue stays
auditable rather than marketing-only.

---

## Legal & compliance posture

The site shows an age-verification notice before entry, carries privacy and terms pages managed
from the database, publishes ingredient/specification information, and contains no purchase
path. Local market restrictions (advertising, display, product availability) are described in
the About and Store content and are maintained by the content team.
