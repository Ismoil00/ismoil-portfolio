# Progress — admin panel + backend

Plan and decisions: [`docs/PLAN.md`](docs/PLAN.md). Resume from the first unchecked item.

_Last updated: 2026-11-22 (AI assistant on Groq's free tier with Top questions, quota card and chat hand-off; cookie consent and visit statistics; 404 page; live on Vercel since 2026-11-19) — backend: 556 tests passing + ruff clean; admin and public: tsc + eslint clean; E2E: 80 passing; architecture-site tests run on their own (`tests_architecture`)_

## Phases

- [x] **0. Plan** — decisions, data model, API, security (docs/PLAN.md)
- [x] **1. Backend foundation** — venv, dependencies, settings, async DB, Alembic, test setup, middleware, error format, 33 tables.
  - DB: the user's own PostgreSQL login is in `backend/.env` (DB_USER/DB_PASSWORD — never print it). Databases `portfolio` + `portfolio_test` created; every table lives in schema `DB_SCHEMA=work` (connection search_path); `DB_ECHO` logs SQL (values hidden in production). Migration `alembic/versions/*_initial_schema.py` applied.
  - Test DB guard: the suite refuses to wipe a database whose name doesn't end in `_test`.
- [x] **2. Auth** — sessions, CSRF, origin check, per-IP + site-wide login throttling (forwarded IPs can be faked when Next.js is reached directly), CLI `create-admin` / `delete-admin` / `cleanup`.
  - Temporary dev admin for browser testing: `.dev-credentials` at the repo root (git-ignored). Delete before launch: `python -m app.cli delete-admin --email dev-admin@example.com`.
- [x] **3. Media** — uploads (content-sniffed, EXIF stripped, SVG sanitized), local + S3 storage, serving with safe headers.
- [x] **5a. Selectors backend** — all 8 kinds, tested.
- [x] **4. Admin app shell** — `frontends/cms-admin`, port 3001: design tokens, fonts, themes, login page (redirect without cookie), sidebar + mobile drawer, axios client with CSRF + 401 → login, server-side fetch with cookie forwarding, toasts, dialogs. Used against the running backend from phase 5 on and covered by the E2E tests.
  - Form kit done: Field/TextInput/TextArea, I18nField (EN/RU/TG tabs + Translate), RichTextEditor (TipTap), Picker (single/multi + search), MonthField, Checkbox, RadioCards, ColorField, IconPicker (Simple Icons + Lucide library, .svg upload), LogoField, SortableList (dnd-kit)
- [x] **5. Selectors** — backend + admin page, tried in the browser (login, add development field, add technology with library icon + color + category). Fixed: Esc in nested windows/dropdowns closed the outer dialog; dialogs now focus their first field.
- [x] **6. Hero · About · Contacts · Tech stack** — backend tested; admin pages done and tried in the browser (About, Contacts incl. "at least two" rule, Tech stack saved through the UI; Hero renders — its PDF upload is covered by API tests, the browser pane can't pick files). Contacts page also has Other links (sortable) and the Messages table.
  - Fixed: Tailwind scanned from the repo root (dev server cwd) and missed classes in new files → `@import "tailwindcss" source("..")` in admin globals.css (do the same in the public app).
- [x] **7. Experience · Projects · Testimonials · Certificates** — backend done and tested (CRUD, one "present" job, private ⇔ no links/media, gallery limits + cover, slugs, removed files deleted, in-use guards). Admin list + editor pages for all four (`/experience`, `/projects`, `/testimonials`, `/certificates`, each with `/new` and `/[id]`).
  - Tried in the browser: full experience entry (3-language title, rich text with bold + list, company, months, "I work here now", technology) saved and listed. Project/testimonial/certificate editors render; file uploads can't be driven from the browser pane — covered by the API tests.
  - Fixed: Card backdrop-blur trapped dropdowns under the next card (removed).
- [x] **8. Translate button** — `POST /admin/translate` (Claude Opus 5.5, low effort, JSON output, server-side refusal fallback), results sanitized; 503 with a clear message while `ANTHROPIC_API_KEY` is empty. Tested with a fake translator; no real call made yet (no key).
- [x] **9. Seed** — done: `backend/seed/content.json` (exported once, script in the session scratchpad), `python -m app.cli seed` (tests in `test_seed.py`); the dev DB was reset and seeded on 2026-11-14. Design:
  - One-off export (Node, type-stripping) of frontends/public/src/data/content (en/ru/tg/shared, NOT fake/) + messages labels + icon SVGs (react-icons rendered to markup) → `backend/seed/content.json` (committed). `python -m app.cli seed` loads it into an EMPTY database (refuses otherwise) + uploads the résumé PDF.
  - Real data lacks some now-required fields: project traffic (×3), diploma image + verify link. Never invent them: DB columns `projects.traffic` and `certificates.verify_url` become nullable (API/forms still require them on save), public hides them when empty, admin lists flag "Missing …".
  - Selectors seeded: dev fields = experience fields ∪ study fields (+ tech categories Databases/Frontend/AI & LLM), instruments = Languages & frameworks / APIs & protocols / Tools, 43 techs (+ "Micro-frontends", "OpenAPI" used by experience/projects, not shown), 8 product types, positions from real roles, companies Smartpay + Vatan ICT, institute TTU, 16 link platforms (LinkIcon list).
- [x] **10. Public site** — public endpoints (`/public/profile|skills|experience[/filters]|projects[/filters|/slugs|/{slug}]|certificates[/filters]|testimonials[/filters]`, schemas in `app/schemas/public.py`) and the site switched to them:
  - `src/types/content.ts` = the API shapes; `src/api/*.api.ts` call the backend (server-only `API_URL` in `frontends/public/.env.local`); list pages load more through Server Actions; the contact form is a Server Action (honeypot, rate-limit message).
  - Deleted: `src/data` (static + fake data), `api/static`, `LinkIcon`, `product-types`, `tech-icons`, unused messages (`productTypes`, `experience.workMode`).
  - Icons from the DB → `components/ui/SvgIcon.tsx`; experience description = sanitized HTML in `.rich-text`; certificates show all images in the lightbox; testimonials list several projects ("Project"/"Projects" in 3 languages).
  - Every page renders per request (`force-dynamic` in the [locale] layout; the old `revalidate = 3600` lines removed; sitemap built on request too, no backend needed at build time).
  - Nothing optional is shown when missing: traffic row hidden; no testimonials → home section + menu link hidden, `/testimonials` is a 404 and left out of the sitemap.
- [x] **11. Final check** — 299 backend tests + ruff; admin + public tsc/eslint; public production build. In the browser: every public page in EN/RU/TG, dark + light, phone width (no sideways scroll), project filter, Other links layer, contact form (empty → error, real send → saved; the test message was deleted), résumé served as PDF download. A temporary test testimonial was added through the admin API to check the card and section, then deleted.

- [x] **12. End-to-end tests** (2026-11-15) — `backend/tests/e2e` renamed to `backend/tests/integration_api` (API integration tests, no browser; underscore because Python can't import a folder with a hyphen). Root `e2e/` added: Playwright 1.64.1 driving the installed Microsoft Edge (no browser download; temp files and profiles stay in `e2e/.tmp`), its own backend on 8100 with a fresh seeded `portfolio_e2e` database per run, production builds of the site (3100) and admin (3101). See `e2e/README.md`.
  - 37 tests pass (~1 min after the builds): admin sign-in/out + redirects, About + Hero edits shown on the site in the right language, Translate without a key, "Missing …" badges, contact form → admin messages → delete, filters + URL state, Show more (11 temporary projects), every page × EN/RU/TG without console errors, language switcher, light/dark on both apps, testimonials hidden while none (section, menu, 404, sitemap), no traffic row, NDA note, phone width.
  - First run: 2 failures, both test mistakes (label lookup; Translate's confirm dialog), no app bugs. Mutation check: removing the testimonials 404 rule made the suite fail, restoring it made it pass.

- [x] **13. Docs and housekeeping** (2026-11-15)
  - `docs/PLAN.md` checked against the code and updated: table and column names (`admin_sessions`, `media.purpose`, `logo_id`, `resume_id`, `cover_id`), optional `traffic` / `verify_url` for seeded rows, login and contact limits (per IP + site-wide), hero stats (5 counts from the server), cleanup is a command, full admin API (reorder, media delete, health), security headers, layout + E2E ports.
  - READMEs: `backend/README.md` (setup, settings, run, command-line tools, migrations, packages, checks), `frontends/cms-admin/README.md` (new), `frontends/public/README.md` (replaced the create-next-app template).
  - Backend packages: install with `-c requirements.lock` (a server install gets no test tools; checked with pip dry runs), guarded by `tests/unit/test_requirements.py`. pytest temp files pinned to `backend/.tmp` (`tests/unit/test_temp_location.py`).
  - Pre-commit audit: the 355 files to commit hold no secrets (real `.env` / `.dev-credentials` values and key patterns checked); every `.env`, credentials, cache, build, report and upload folder is ignored. Removed: pip and npm install logs, 5 create-next-app SVGs, unused `Tag.tsx` and `lib/urls.ts` in the public site. Added: root `README.md`, `.gitattributes`. All npm and Python dependencies are in use. Checks after: 303 backend tests + ruff, tsc + eslint on both apps, E2E 37/37.

- [x] **14. Architecture site** (2026-11-16) — `architecture_visually_explained/`: plain HTML/CSS/JS, opens from disk (or `architecture` in launch.json, port 3005). Views: system map (clickable boxes/arrows, animated journeys), backend layers + feature matrix + error codes, both frontends (request path, every page → backend calls), database (entity / all-tables map, focus view per table, delete behaviour, CHECK rules, other objects, conventions), step-by-step sequence diagrams, search.
  - Database facts are generated from the models: `backend/scripts/export_architecture_db.py` → `data/db-schema.generated.js`; `test_architecture_db.py` fails when the models change and the file isn't regenerated (since 2026-11-17 it lives in `backend/tests_architecture/` and runs on its own, apart from the app's tests). Meaning, layout and the other views are hand-written in `data/*.js`.
  - Checked in the browser: every view, clicks, journeys, focus view, search, light/dark, phone width (no sideways scroll), no console errors.
  - Tab icon (`favicon.svg`, also the header logo) and an icon per view in the header; below 1180 px the view links get their own row, on phones only icons + the current view's name.
  - Found while mapping: `GET /public/experience/summary` and the public site's `getExperienceSummary` were unused (the hero gets the same roles and months from `/public/profile` stats). Removed from both sides (route, service method, schemas, TS type, endpoint key); `test_there_is_no_separate_experience_summary` checks it stays gone.

- [x] **15. Fix: résumé download name** (2026-11-16) — uploads used to rewrite the file name (`CV - Ru - Sharifov Ismoil.pdf` → `CV---Ru---Sharifov-Ismoil.pdf`). Now `download_name()` keeps it as uploaded (drops only a folder path and control characters; adds the real extension if missing), and `core/files.content_disposition()` sends it with an ASCII fallback + the exact UTF-8 name, both when the backend serves the file and on S3 objects. Tests: `tests/unit/test_download_names.py`, media API (exact name, Cyrillic, images stay inline), S3. Files uploaded before the fix keep their stored dashed name until uploaded again.

- [x] **16. Admin Settings page** (2026-11-16) — new menu item at the bottom of the sidebar (`/settings`).
  - **Translator** for every EN / RU / TG field, saved on click: **Google Translate** (free; RU / TG buttons open translate.google.com with the English text in a new tab, rich text as plain text; over 5,000 characters it opens empty and copies the text; the app never calls Google), **Manual** (default; no helper), **Claude** (paid; only selectable once `ANTHROPIC_API_KEY` is set). Google's official Cloud Translation API was left out on purpose: it needs a billing account with a card.
  - **Change password**: current one required (wrong guesses count towards the sign-in limits), new ≥ 12 characters and different, typed twice; every other browser is signed out, this one stays.
  - Backend: `admin_settings` table (one row, migration `ba844e7ce9b0`, applied to the dev database), `GET|PUT /admin/settings`, `PUT /admin/settings/password`, `AuthService.change_password`. Tests: `tests/integration_api/test_settings_api.py` (15). E2E: `settings.spec.ts`, `account.spec.ts` (own project, runs last because it signs out the shared session).
  - Architecture site: new table on the map, Settings row, two new flows (Google Translate, password change).

- [x] **17. Testimonial role, Positions removed, roadmap.sh import** (2026-11-16)
  - "My role" on a testimonial is one development field or one technology (DB CHECK `ck_testimonials_one_role`, migration `a5b16569363c`, applied to the dev database). The site adds "development": EN "Python development", RU "Python Разработчик", TG "Python Барномасоз" (`app/core/roles.py`); names already ending in "development" are shown as they are. Label "My role" / "Моя роль" / "Нақши ман". The Positions list, its table and API are gone. Admin form: two searchable pickers, picking one clears the other.
  - roadmap.sh roles, skills and best practices: 27 development fields and 31 technologies added to `seed/content.json` (no duplicates by name or meaning). New command `python -m app.cli import-selectors` adds the ones a filled database lacks (by name, nothing changed or deleted); run on the dev database. Tests: `test_import_selectors.py`.
  - Fixes on the Selectors page: the in-use delete tooltip opens to the left (no longer cut off), `scrollbar-gutter: stable` (no sideways jump between long and short lists), dnd-kit hydration mismatch (stable `id` on `DndContext`).
  - E2E: `testimonial-role.spec.ts`. Architecture site: data regenerated, positions removed, new CHECK rule, counts, commands.

- [x] **18. Admin polish** (2026-11-17/18)
  - Admins sign in with a **username** instead of an email (lowercase, 3–32 letters, digits, dots, hyphens, underscores; migration `cabc4de0774f`). Settings has a Username card; the CLI takes `--username`.
  - Project descriptions and testimonial quotes became **rich text** like the job descriptions (migrations `3f102cca93cc`, `99b59344f6a3`).
  - **One English name per selector item** (development fields, instruments, institutes, product types): unique, ignoring letter case, kept by the database too (migration `b3d5141bfcfd` merged the seed's duplicate "Game development").
  - Date fields: months typed in several formats, a calendar that zooms out to years, testimonial dates with days, no future dates. Selectors page: search by any name, sort by name, the delete tooltip lists what uses an item. Project cards: cover buttons open the media, the rest of the card opens the project.
  - E2E: `date-fields.spec.ts`, `selectors-page.spec.ts`, `project-media.spec.ts`.

- [x] **19. Docker, CI/CD and production** (2026-11-17 → 19; live since 2026-11-19)
  - **Docker** (local and CI checks only, Vercel doesn't run images): a Dockerfile per app and the root `docker-compose.yml` (PostgreSQL, migrations, backend, public site, admin); settings in the root `.env` (`.env.example`).
  - **GitHub Actions**: `.github/workflows/pipeline.yml` runs a lane per changed app on pull requests and pushes to `main`: backend lint + tests + `alembic check`, both sites lint + types + build, Docker images, E2E. On `main` it then migrates Neon (`DATABASE_URL_UNPOOLED` secret) and deploys backend → public site + admin through `deploy-vercel.yml` (`vercel pull` → `vercel build` → `vercel deploy --prebuilt`). Vercel's own Git deploys are off (`vercel.json`), so only checked code reaches production. "Run workflow" redeploys everything (needed after changing Vercel environment variables).
  - **Vercel**: projects `ismoil-portfolio` (public site), `ismoil-portfolio-backend-api` (FastAPI as a Python function, region iad1, installed with uv) and `ismoil-portfolio-cms` (admin). **Neon** PostgreSQL through the Vercel integration (pooled `DATABASE_URL` for the app, `DATABASE_URL_UNPOOLED` for migrations). **Vercel Blob** for uploads (`STORAGE_BACKEND=blob`); files over Vercel's 4.5 MB request limit go from the browser straight to Blob (admin `/blob/upload` + backend `/admin/media/direct/authorize` and `/admin/media/direct`). `python -m app.cli copy-media` copied the local uploads once.
  - Visitor IPs on Vercel: the public site's server passes them as `X-Visitor-IP` with the shared `INTERNAL_API_TOKEN`; the backend reads `x-real-ip` for everything else. The daily cleanup runs as a Vercel Cron (`/api/v1/internal/cleanup`, 03:00, `CRON_SECRET`).
  - `app/api/public` was renamed `public_api`: Vercel leaves folders named `public` out of Python functions (`test_no_code_folder_is_named_public` guards it).

- [x] **20. Cookie consent and visit statistics** (2026-11-20)
  - A banner on the first visit (Customize · Reject · Accept all) and a settings panel (necessary always on; analytics; preferences). The choice is the `consent` cookie (`v1:a{0|1}p{0|1}`, 6 months). The theme is remembered only with "preferences"; the anonymous visitor id (`vid`, 1 year) only with "analytics". The footer has "Cookie settings" and "Cookie policy"; the policy page `/[locale]/cookies` lists every cookie and storage item.
  - Self-hosted statistics, no outside service: the browser reports page views and résumé downloads to the site's `/api/track`, which adds the country (Vercel header) and browser name and posts to `POST /public/events`. Table `visit_events` (migration `5d2e8f1a9c3b`): no IP or name, bots skipped, at most 120 events per IP per hour, kept about a year. Admin **Analytics** page: totals, views per day, top pages, referrers, countries, languages, devices, for 7 / 30 / 90 days or a year.
  - E2E: `consent.spec.ts`; fixtures preset the consent cookie for every other test.

- [x] **21. Footer, 404 page, cookie panel** (2026-11-20/21)
  - The footer sits at the bottom of short pages too (the cookie page) and is the same height everywhere.
  - Custom 404 page in the site's style, both themes, links to the main sections; every unknown address (also without a language, and unknown project slugs) answers with status 404 (catch-all `[locale]/[...rest]`).
  - The cookie settings panel closes on a click outside it (nothing saved); the banner stays put while another panel locks the page's scrolling.
  - E2E: `not-found.spec.ts`, more in `consent.spec.ts`.

- [x] **22. AI assistant** (2026-11-20 → 22) — a chat on the public site that answers visitors' questions about the portfolio, on **Groq's free tier** (no paid services). Plan: `C:\Users\admin\.claude\plans\curried-tickling-sifakis.md`.
  - **Backend**: `POST /public/chat` streams NDJSON lines. Models: `openai/gpt-oss-120b`, then `qwen/qwen3.8-27b`, then `openai/gpt-oss-20b` (`app/repositories/chat_model.py`). The prompt is fixed rules + the site's public content in English (`app/services/chat_prompt.py`, the same for every visitor so Groq can cache it), then the last 3 exchanges and the question. Off until `GROQ_API_KEY` is set **and** it's switched on in Settings.
  - **Limits** (`app/services/chat.py`, settings `CHAT_*`): per visitor 6 questions / 10 min and 20 / day (counted per chat cookie and per IP), 40 / day per network (IPv4 /24, IPv6 /64), 12 questions per conversation, 500 characters per question. A free-quota guard keeps each model below Groq's limits (day, hour slice, minute, counted like Groq does) and hands over to the next model; a model Groq refuses rests, a failed connection only moves on. Refusals: `503 chat_off`, `429 chat_limit` / `chat_busy`, `400 chat_turns`.
  - **Storage**: table `chat_usage` (keyed hashes of the chat cookie, IP and network, model, tokens; no text; 2 days) and `chat_questions` (only with analytics consent; emails, phones and links masked; 90 days) — migration `7c41b9e2d6a8`, which also added `admin_settings.assistant_enabled` and `contact_messages.source`.
  - **Public site**: the "✦ Ask AI" button is there from the start (above the cookie banner where they'd meet; the banner steps aside while the chat is open), a panel on larger screens and full screen on phones, suggested questions, answers written as they come with links to the site's pages, Stop / New chat / Try again, the conversation kept in the tab (sessionStorage). `/api/chat` adds Vercel BotID (free, on Vercel only), the visitor's IP, the `chat` cookie and the analytics consent. "Send this chat to Ismoil" fills the contact form (questions in full, answers shortened, within 2,000 characters).
  - **Admin**: Settings → AI assistant (on/off, ready once the key is set); Analytics → **Top questions** and **Groq free quota** (per model: requests and tokens in the last 24 h, hour and minute, used and left); Messages show **From chat**.
  - Tests: `tests/unit/test_chat_service.py`, `test_chat_model.py`, `tests/integration_api/test_chat_api.py`; E2E `chat.spec.ts` with a stand-in model (`e2e/scripts/fake_chat_model.py`, Groq is never called).

- [x] **23. Docs refresh** (2026-11-22) — PROGRESS, the READMEs, `docs/PLAN.md` and the architecture site brought up to date with everything above; the architecture-site tests run on their own.

## Next steps

1. Production: after the next deploy, switch the assistant on in the admin's **Settings → AI assistant** (it starts off). Keep `INTERNAL_API_TOKEN` set on both the backend and public projects (the per-visitor limits need it). Optional, free: a Vercel Firewall rate-limit rule for `/api/chat` on the public project.
2. Fill any gaps still flagged "Missing …" in the admin lists (project traffic, diploma image + verify link).
3. Review the Russian and Tajik wording of the assistant; Tajik answers from the free models are weaker than English and Russian.
4. Watch Vercel Blob's free limits (1 GB stored, 10 GB downloads a month); move to Cloudflare R2 when they get close.
5. The Translate button stays on Google Translate or Manual: Claude needs a paid `ANTHROPIC_API_KEY`.

## Notes for resuming

- Setup and commands per project: [`backend/README.md`](backend/README.md), [`frontends/public/README.md`](frontends/public/README.md), [`frontends/cms-admin/README.md`](frontends/cms-admin/README.md), [`e2e/README.md`](e2e/README.md). The developer docs (this file, the READMEs, `docs/PLAN.md`) and the architecture site (`architecture_visually_explained/`) are refreshed at the end of a piece of work, on request — not with every change.
- Backend packages: Always install with `-c requirements.lock` (exact versions; a server install from `requirements.txt` gets no test tools). `tests/unit/test_requirements.py` guards the lock.
- Run things: `.claude/launch.json` has `public` (3000), `admin` (3001), `backend` (8000), `public-prod` (3002) and `architecture` (3005).
  Backend tests: `cd backend && .venv/Scripts/python -m pytest` (unit + integration_api; the latter needs the databases).
  Architecture-site tests, on their own: `cd backend && .venv/Scripts/python -m pytest tests_architecture`.
  End-to-end: `cd e2e && npm test` (starts its own backend + production builds on 8100/3100/3101).
  Admin checks: `cd frontends/cms-admin && npx tsc --noEmit && npx eslint src`.
- Deploys happen only from `main` (push or "Run workflow"); pushing another branch runs nothing. Merging changes under an app's folder (READMEs included) redeploys that app.
- Public checks: `cd frontends/public && npx tsc --noEmit && npx eslint src` (needs the backend running to render).
- Line endings: `.gitattributes` (`* text=auto eol=lf`) stores every text file with LF; the working copy may still hold CRLF files from earlier Windows edits, which git converts on commit.

- Never touch files outside `C:\Users\admin\Desktop\portfoliio`. pip runs with `--no-cache-dir`, npm with a cache inside the repo.
- Temp files: the app points Python's temp folder at `backend/.tmp` when it starts; `tests/conftest.py` (`pytest_configure`) does the same before any test, so pytest's `tmp_path` sandboxes stay in `backend/.tmp/pytest-of-<user>` (last 3 runs kept) even when only unit tests run. Guarded by `tests/unit/test_temp_location.py`. `backend/.tmp` holds no test results (pytest prints them; E2E reports live in `e2e/`).
- The user usually runs the public site on port 3000 themselves.
