# Portfolio

Ismoil Sharifov's portfolio and CV site in English, Russian and Tajik, with an admin panel to edit its content and an
AI assistant that answers visitors' questions. Live at <https://ismoil-portfolio-eight.vercel.app>.

| Folder | What | Setup and commands |
| --- | --- | --- |
| `backend/` | FastAPI API, PostgreSQL, uploaded files, the AI assistant | [`backend/README.md`](backend/README.md) |
| `frontends/public/` | The public site (Next.js) | [`frontends/public/README.md`](frontends/public/README.md) |
| `frontends/cms-admin/` | The admin panel (Next.js) | [`frontends/cms-admin/README.md`](frontends/cms-admin/README.md) |
| `e2e/` | End-to-end tests (Playwright) across all three | [`e2e/README.md`](e2e/README.md) |
| `docs/` | The plan: decisions, data model, API, security, hosting | [`docs/PLAN.md`](docs/PLAN.md) |
| `architecture_visually_explained/` | Interactive map of the whole system: open `index.html` | [`README.md`](architecture_visually_explained/README.md) |
| `.github/workflows/` | CI/CD: checks on pull requests, deploys to Vercel from `main` | `pipeline.yml`, `deploy-vercel.yml` |
| `docker-compose.yml` | All three apps + PostgreSQL in containers, for local checks | root `.env.example` |

Where the work stands and what comes next: [`PROGRESS.md`](PROGRESS.md).

Local ports: public site `3000`, admin panel `3001`, backend `8000`. Start with the backend's README.

Hosting: three Vercel projects (public site, backend, admin), Neon PostgreSQL and Vercel Blob for files. Deploys run
only from `main`, after the checks pass; pushing any other branch deploys nothing.
