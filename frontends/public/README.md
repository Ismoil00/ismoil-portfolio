# Public site

The portfolio and CV site in English, Russian and Tajik (Next.js 16, next-intl). All content comes from the backend
and every page is rendered on the server per request, so admin edits show up on the next page load. It also has a
cookie banner, its own visit statistics and an AI assistant ("Ask AI") that answers questions about the portfolio.
Plan and decisions: [`docs/PLAN.md`](../../docs/PLAN.md).

Commands below run in PowerShell from the `frontends/public/` folder.

## First-time setup

1. The backend is set up, seeded and running ([`backend/README.md`](../../backend/README.md), steps 1–8).
2. Packages: `npm install`
3. Settings: `Copy-Item .env.example .env.local` (the defaults fit local development).

## Settings (`.env.local`)

| Variable | What | Default |
| --- | --- | --- |
| `API_URL` | Backend API, including `/api/v1`; used on the server only, never sent to the browser | `http://localhost:8000/api/v1` |
| `NEXT_PUBLIC_SITE_URL` | The site's public address: canonical links, sitemap, Open Graph | `http://localhost:3000` |
| `INTERNAL_API_TOKEN` | Production only: shared with the backend, so its per-visitor limits (contact form, statistics, AI assistant) see each visitor's IP on Vercel | unset |

## Run

- Development: `npm run dev` → <http://localhost:3000> (redirects to `/en`, or to the browser's language)
- Production: `npm run build`, then `npm start`. The build doesn't need the backend; serving pages does.

## Checks

- Types: `npx tsc --noEmit`
- Lint: `npx eslint src`
- End-to-end (browser): see [`e2e/README.md`](../../e2e/README.md).

## How it talks to the backend

- **Pages** read through `src/api/*.api.ts` on the server (`API_URL`).
- **"Show more"** loads the next items through Server Actions (`src/api/*.actions.ts`); filters are kept in the URL.
- **The contact form** is a Server Action that posts to `POST /public/contact` (hidden honeypot field; the backend
  limits messages per visitor). A conversation sent from the AI assistant ("Send this chat to …") fills its message and
  is marked as a chat.
- **Visit statistics:** the browser reports page views and résumé downloads to this site's `/api/track`
  (`src/app/api/track/route.ts`), which adds the country and browser name and posts to `POST /public/events`.
- **The AI assistant:** the chat panel sends each question to `/api/chat` (`src/app/api/chat/route.ts`), which checks
  Vercel BotID (on Vercel only; `src/instrumentation-client.ts` sets up the browser side), adds the visitor's IP, the
  `chat` cookie and the analytics consent, and streams the backend's answer (`POST /public/chat`) straight through.
- **Visitor IPs:** the server routes pass them to the backend (`src/api/visitor-headers.ts`): `X-Forwarded-For` locally,
  `X-Visitor-IP` with `INTERNAL_API_TOKEN` on Vercel.
- **Images, videos and the résumé** load from the backend's file address (`MEDIA_BASE_URL` in `backend/.env`).
- Anything optional that is missing is hidden: no traffic row, no testimonials section while there are none
  (`/testimonials` is then a 404 and left out of the sitemap). The AI assistant shows only while it's switched on
  (`chat` in the profile).

## Cookies and storage

Nothing optional is stored before the visitor chooses (`src/lib/consent.ts`, `src/components/consent/`):

| Item | Kept | When |
| --- | --- | --- |
| `consent` cookie | 6 months | Always: the cookie choice itself |
| `chat` cookie | 1 day | When a question is asked: a random id the assistant's limits are counted by |
| Chat conversation (sessionStorage) | Until the tab closes | While chatting, so a reload or another page keeps it |
| `vid` cookie | 1 year | Only with "analytics": an anonymous visitor id for the statistics |
| `theme` (localStorage) | — | Only with "preferences" |

The footer reopens the cookie settings and links the cookie policy page (`/cookies`).

## Pages

`/[locale]` with locale `en`, `ru` or `tg`: home, `/experience`, `/projects`, `/projects/[slug]`, `/certificates`,
`/testimonials`, `/cookies`. Any other address gets the site's own 404 page (status 404). Plus `/sitemap.xml`,
`/robots.txt`, and the server routes `/api/track` and `/api/chat`.

## Folders

| Folder | Holds |
| --- | --- |
| `src/app/[locale]/` | The pages; `(home)` is the home page and its sections |
| `src/app/api/` | Server routes: visit statistics (`track`) and the AI assistant (`chat`) |
| `src/api/` | Backend calls and Server Actions |
| `src/components/` | Sections and cards per page, layout, shared UI; `chat/` (the assistant) and `consent/` (cookie banner, statistics) |
| `src/i18n/`, `src/messages/` | Language routing; UI labels in `en.json`, `ru.json`, `tg.json` (content languages come from the backend) |
| `src/lib/` | Dates, URLs, theme, brand icons and colors, cookie consent (`consent.ts`), the chat client (`chat.ts`) |
| `src/types/` | The API's response shapes |
| `public/` | Cursors and `cv/Sharifov-Ismoil-CV-EN.pdf`, which the backend's seed uploads as the résumé |

`AGENTS.md` is written by `next dev` for AI coding tools.
