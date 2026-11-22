# Architecture, visually explained

An interactive map of the whole project: the system, the backend's layers, both frontends, the database and
step-by-step journeys. Plain HTML, CSS and JavaScript: no build step, no libraries, nothing to install.

## Open it

- Double-click `index.html` (it works straight from the disk), or
- serve the folder: `backend/.venv/Scripts/python -m http.server 3005 --directory architecture_visually_explained`
  from the repo root, then open <http://localhost:3005> (`.claude/launch.json` has this as `architecture`).

Keys: `/` jumps to search, `Esc` closes the details panel, `←` `→` step through a journey.

## The five views

| View | Shows |
| --- | --- |
| 1 · System | Browsers, the two Next.js apps, the backend, PostgreSQL (Neon), storage (Vercel Blob), Claude, Groq, CLI, E2E, CI/CD: every box and arrow is clickable; "Play a journey" animates a request (a page, a question to the AI assistant, a counted page view, an upload…) |
| 2 · Backend | The layers one request passes (middleware → routers → dependencies → handlers → schemas → services → repositories → models), every file, who handles each feature, the error codes |
| 3 · Frontends | How a request flows through each app, every page and server route and the backend routes it calls; the cookie banner, statistics and the AI assistant |
| 4 · Database | All 36 tables grouped by meaning (statistics and the AI assistant have their own zone), entity view (link tables folded into many-to-many lines) or every table, a focus view per table with its columns and neighbours, delete behaviour, CHECK rules, other objects, conventions |
| 5 · Flows | Sequence diagrams: a page visit, signing in, saving with an upload, Google Translate, Claude's Translate, the contact form, changing the password, a question to the AI assistant, a counted page view, a blocked delete |

## Keep it current

The site describes the code, so it's refreshed at the end of a piece of work, on request (not with every change), together
with PROGRESS.md, the READMEs and docs/PLAN.md:

| What changed | Update |
| --- | --- |
| A model (table, column, key, rule, index) | Run `.venv/Scripts/python scripts/export_architecture_db.py` from `backend/` (writes `data/db-schema.generated.js`). A new table also needs a position, a zone and a description in `data/database.js`, and the counts there may change. |
| A backend file or layer | `data/backend.js` |
| A page, an endpoint call, a frontend folder | `data/frontends.js` |
| How the parts connect (ports, services, storage) | `data/system.js` |
| A journey's steps | `data/flows.js` |

Then set `CHECKED_ON` at the top of `app.js` to the date you checked, and run the site's checks on their own (never with
the app's tests): `cd backend; .venv/Scripts/python -m pytest tests_architecture`.

## Files

| File | Holds |
| --- | --- |
| `index.html` | The page shell, header icons (one per view) and the script order |
| `favicon.svg` | The tab icon, also the logo in the header: two apps wired to the backend |
| `styles.css` | Colors (light and dark), layout, diagram styles |
| `app.js` | Draws every view from the data; no facts in here |
| `data/*.js` | The facts. `db-schema.generated.js` is generated; the rest are written by hand |
