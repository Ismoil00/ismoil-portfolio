// The whole system: who talks to whom. Coordinates are in a 1200 x 720 canvas.
window.ARCH = window.ARCH || {};

window.ARCH.system = {
  nodes: [
    {
      id: "visitor", x: 30, y: 110, w: 190, h: 76, kind: "client",
      title: "Visitor's browser", sub: "anyone on the internet",
      what: "Opens the public site. Gets ready-made HTML and never sees the backend's API address.",
      does: [
        "Loads pages from the public site (Next.js).",
        "Loads images, videos and the résumé from the file address the backend hands out (Vercel Blob in production).",
        "Sends the contact form through a Server Action, page views through /api/track and questions to the AI assistant through /api/chat: always the public site's own address, never the backend.",
        "Keeps the cookie choice in the consent cookie; nothing optional is stored before it. The chat conversation stays in the open tab only.",
      ],
    },
    {
      id: "adminBrowser", x: 30, y: 420, w: 190, h: 76, kind: "client",
      title: "Admin's browser", sub: "you, signed in",
      what: "Uses the admin panel. Every call goes to the panel's own address, so the session cookie stays first-party.",
      does: [
        "Holds two cookies after sign-in: session (HttpOnly) and csrf (readable, echoed in a header).",
        "Calls /api/v1/* and /media/* on the panel's address; the panel forwards them to the backend.",
        "Uploads files first, then saves forms that point at them. In production big files go straight to Vercel Blob with a short-lived token.",
      ],
    },
    {
      id: "public", x: 320, y: 90, w: 220, h: 116, kind: "next",
      title: "Public site", sub: "Next.js 16 · port 3000 · Vercel", folder: "frontends/public",
      what: "Renders every page on the server per request in English, Russian or Tajik, from data it reads from the backend. Also runs the cookie banner, the visit statistics and the \"Ask AI\" chat.",
      does: [
        "proxy.ts keeps the language in the URL (/ → /en or the browser's language); unknown addresses get the site's own 404 page.",
        "Server components call the backend through src/api/*.api.ts (API_URL is server-only).",
        "\"Show more\" and the contact form run as Server Actions on this server.",
        "/api/track and /api/chat are server routes: they add the visitor's IP (X-Visitor-IP + INTERNAL_API_TOKEN on Vercel); /api/chat also checks Vercel BotID, adds the chat cookie and the analytics consent, and streams the answer through.",
        "Hides anything optional that is missing (traffic row, testimonials section, the assistant while it's off).",
      ],
      readme: "frontends/public/README.md",
    },
    {
      id: "admin", x: 320, y: 400, w: 220, h: 116, kind: "next",
      title: "Admin panel", sub: "Next.js 16 · port 3001 · Vercel", folder: "frontends/cms-admin",
      what: "Forms for every part of the site, the site's Analytics and the panel's Settings. Stores nothing itself: every change is sent to the backend.",
      does: [
        "proxy.ts: no session cookie → /login (the backend still decides if a session is valid).",
        "next.config.ts rewrites forward /api/* and /media/* to the backend.",
        "Server components read with the visitor's cookie; forms write with axios + X-CSRF-Token.",
        "/blob/upload hands the browser short-lived Vercel Blob tokens for big uploads (the backend authorizes each one).",
        "Never indexed by search engines; can't be framed.",
      ],
      readme: "frontends/cms-admin/README.md",
    },
    {
      id: "backend", x: 640, y: 150, w: 240, h: 330, kind: "backend",
      title: "Backend API", sub: "FastAPI · port 8000 · Vercel function", folder: "backend",
      inner: ["/api/v1/public · open", "/api/v1/auth · sign in", "/api/v1/admin · signed in", "/api/v1/internal · cron", "/media · local files", "/docs · dev only"],
      what: "The only part that owns data. Checks every input, applies the business rules, and talks to the database, file storage, Claude and Groq.",
      does: [
        "Layers: routes → services (rules) → repositories (SQL, storage, Claude, Groq) → models (tables).",
        "Separate read endpoints for the public site (one language, only what is shown) and the admin (all languages).",
        "Security: Argon2id passwords, opaque sessions, CSRF + Origin checks, login, contact, statistics and assistant limits, strict headers.",
        "The AI assistant: limits per visitor, network and conversation, and a guard that keeps each Groq model below its free limits.",
      ],
      readme: "backend/README.md",
    },
    {
      id: "db", x: 975, y: 90, w: 200, h: 96, kind: "db",
      title: "PostgreSQL 18", sub: "local · Neon in production",
      what: "37 tables: 36 from the models + Alembic's version table. No functions, triggers or views: the rules live in the backend, the database guards them with keys and CHECKs.",
      does: [
        "Foreign keys: owner deleted → its links go (CASCADE); a used item can't be deleted (RESTRICT).",
        "19 CHECK rules (e.g. a private project has no links), 12 unique rules + 5 unique indexes.",
        "Texts in 3 languages are JSONB {\"en\",\"ru\",\"tg\"}.",
        "Production: Neon through the Vercel integration; the app uses the pooled address, migrations the direct one.",
      ],
      jump: "database",
    },
    {
      id: "storage", x: 975, y: 290, w: 200, h: 96, kind: "storage",
      title: "File storage", sub: "disk · Vercel Blob · or S3",
      what: "The bytes of uploaded files. The media table describes them; storage keeps them under <purpose>/<random name>.",
      does: [
        "Development: files on disk in backend/storage (git-ignored), served by the backend at /media/{key}.",
        "Production: Vercel Blob (public URLs; the résumé's download name is stored with it). Any S3-compatible server works too.",
        "Browsers load files straight from storage, never through the backend.",
      ],
    },
    {
      id: "claude", x: 975, y: 420, w: 200, h: 86, kind: "external",
      title: "Claude API", sub: "Translate button only · paid",
      what: "Used by one button: Translate fills Russian and Tajik from English for you to review. Optional and paid: it can only be chosen in Settings once ANTHROPIC_API_KEY is set. The free alternatives (Google Translate's website in a new tab, or typing by hand) never reach the backend.",
      does: [
        "Model claude-opus-5-5, low effort, JSON output.",
        "The answer is cleaned like anything typed into the panel, and nothing is saved until you press Save.",
      ],
    },
    {
      id: "groq", x: 975, y: 550, w: 200, h: 86, kind: "external",
      title: "Groq", sub: "AI assistant · free tier",
      what: "Writes the AI assistant's answers. Free tier only: at its limits Groq refuses (429), it never bills. Off until GROQ_API_KEY is set and the assistant is switched on in Settings.",
      does: [
        "Models in order: openai/gpt-oss-120b, qwen/qwen3.8-27b, openai/gpt-oss-20b; a refused one rests and the next answers.",
        "Gets the fixed rules + the site's public content (the same for everyone, so Groq caches it) + the last 3 exchanges + the question.",
        "Answers stream back piece by piece; prompts aren't kept by Groq (Zero Data Retention).",
      ],
    },
    {
      id: "cli", x: 640, y: 580, w: 240, h: 86, kind: "tool",
      title: "Command line", sub: "python -m app.cli · alembic",
      what: "Tasks run by hand from backend/ (the daily cleanup also runs as a Vercel Cron in production).",
      does: [
        "alembic upgrade head: creates or changes the tables (migrations in backend/alembic/versions; the pipeline runs it on Neon).",
        "create-admin / delete-admin --username: the one admin user.",
        "seed: loads seed/content.json into an empty database and uploads the résumé.",
        "import-selectors: adds the seed's new development fields and technologies to a filled database (by name; nothing changed or deleted).",
        "cleanup: unused uploads after 24 h, old login attempts, expired sessions, old visit statistics, the assistant's counters (2 days) and questions (90 days).",
        "copy-media: copies the local uploads to the production storage (used once when going live).",
      ],
    },
    {
      id: "e2e", x: 320, y: 600, w: 220, h: 76, kind: "tool",
      title: "E2E tests", sub: "Playwright · Edge · e2e/",
      what: "Starts its own backend (8100, fresh seeded portfolio_e2e database, a stand-in for Groq) and production builds of both apps (3100, 3101), then drives a real browser through them.",
      does: ["80 tests: sign-in, edits reaching the site, filters, languages, themes, phone width, cookie banner, 404 page, the AI assistant…"],
      readme: "e2e/README.md",
    },
    {
      id: "ci", x: 30, y: 590, w: 190, h: 86, kind: "tool",
      title: "CI/CD", sub: "GitHub Actions → Vercel",
      what: "One pipeline for the repository (.github/workflows/pipeline.yml), with a lane per changed app. Pull requests to main get the checks only; main also deploys.",
      does: [
        "Checks: backend lint + tests + alembic check, both sites lint + types + build, Docker images, the E2E tests.",
        "On main: migrations on Neon → backend → public site + admin, through deploy-vercel.yml (vercel pull → build → deploy --prebuilt).",
        "Vercel's own Git deploys are off, so only checked code reaches production; other branches deploy nothing.",
      ],
    },
  ],

  // a / b: [node id, side (l r t b), position along that side 0..1]
  edges: [
    {
      id: "visitor-public", a: ["visitor", "r", 0.5], b: ["public", "l", 0.4], label: "pages · Server Actions · /api",
      protocol: "HTTPS", carries: "HTML pages rendered on the server; Server Action calls (Show more, contact form); POST /api/track (page views) and POST /api/chat (the AI assistant, answer streamed back).",
      auth: "None. /api/chat is checked by Vercel BotID on Vercel and sets the chat cookie (a random id for the limits).",
    },
    {
      id: "public-backend", a: ["public", "r", 0.35], b: ["backend", "l", 0.12], label: "/api/v1/public/*",
      protocol: "HTTP, server to server", carries: "GET: JSON in one language (camelCase), computed values, only published data. POST /public/contact, /public/events and /public/chat (NDJSON stream), each with the visitor's IP.",
      auth: "None. The backend's address (API_URL) is known only to the Next.js server. On Vercel the visitor's IP travels in X-Visitor-IP, trusted only with the shared INTERNAL_API_TOKEN.",
    },
    {
      id: "visitor-media", a: ["visitor", "t", 0.7], b: ["backend", "t", 0.5], label: "images · videos · résumé", dashed: true,
      protocol: "HTTPS", carries: "Files at the URLs the backend puts in its JSON. Locally the backend serves /media/{key}; in production Vercel Blob serves them.",
      auth: "None (public files). Served with nosniff, a strict CSP and the right Content-Type.",
    },
    {
      id: "adminBrowser-admin", a: ["adminBrowser", "r", 0.5], b: ["admin", "l", 0.4], label: "pages · /api · /media",
      protocol: "HTTPS, one origin", carries: "Pages, plus API calls and files on the panel's own address.",
      auth: "Session cookie (HttpOnly, SameSite=Strict) + X-CSRF-Token header on every write.",
    },
    {
      id: "admin-backend", a: ["admin", "r", 0.4], b: ["backend", "l", 0.7], label: "/api/v1/admin · /auth",
      protocol: "HTTP (rewrites + server calls)", carries: "Browser calls forwarded by next.config.ts rewrites; server components call the backend directly and pass the cookies along.",
      auth: "The backend checks the session on every admin route, and Origin + CSRF token on every write.",
    },
    {
      id: "backend-db", a: ["backend", "r", 0.12], b: ["db", "l", 0.5], label: "SQL (asyncpg)",
      protocol: "PostgreSQL wire protocol (TLS to Neon)", carries: "SQLAlchemy 2.0 async queries; every connection uses schema work. One session per request; services decide when to commit.",
      auth: "DB_USER / DB_PASSWORD from backend/.env locally; DATABASE_URL (pooled) on Vercel, DATABASE_URL_UNPOOLED for migrations.",
    },
    {
      id: "backend-storage", a: ["backend", "r", 0.45], b: ["storage", "l", 0.5], label: "file bytes",
      protocol: "Local disk, Vercel Blob or the S3 API", carries: "Save, read and delete uploads under random keys (<purpose>/<hex>.<ext>); check big files the browser uploaded straight to Blob.",
      auth: "BLOB_READ_WRITE_TOKEN (Vercel Blob) or S3 keys in production.",
    },
    {
      id: "backend-claude", a: ["backend", "r", 0.82], b: ["claude", "l", 0.5], label: "Translate",
      protocol: "HTTPS (Anthropic SDK)", carries: "One English text in, Russian + Tajik out (JSON).",
      auth: "ANTHROPIC_API_KEY (optional, paid). Without it the button explains how to enable it (503).",
    },
    {
      id: "backend-groq", a: ["backend", "r", 0.97], b: ["groq", "l", 0.5], label: "AI assistant",
      protocol: "HTTPS (groq SDK), streamed", carries: "Rules + site facts + recent chat + the question in; the answer back in pieces, then the token count (prompt tokens served from Groq's cache don't count).",
      auth: "GROQ_API_KEY (free tier). Without it the assistant is off (503 chat_off).",
    },
    {
      id: "cli-backend", a: ["cli", "t", 0.5], b: ["backend", "b", 0.5], label: "same code, no HTTP", dashed: true,
      protocol: "Python imports (no HTTP, no running server needed)",
      carries: "The command line is the backend's own code run from a terminal: Alembic migrations, create-admin, delete-admin, seed (also uploads the résumé to file storage), cleanup (also deletes uploaded files nothing uses), copy-media. It reaches PostgreSQL and storage through the same services and repositories.",
      auth: "Same backend/.env as the backend: database login and storage settings.",
    },
    {
      id: "e2e-apps", a: ["e2e", "t", 0.5], b: ["admin", "b", 0.5], label: "tests both apps", dashed: true,
      protocol: "Playwright (Edge)", carries: "Drives the production builds of both apps with a real browser.",
      auth: "Signs in as its own E2E admin.",
    },
    {
      id: "ci-e2e", a: ["ci", "r", 0.5], b: ["e2e", "l", 0.5], label: "checks · deploys", dashed: true,
      protocol: "GitHub Actions", carries: "Runs every check, the E2E tests included, on pull requests and pushes to main; from main it migrates Neon and deploys the three Vercel projects.",
      auth: "VERCEL_TOKEN and DATABASE_URL_UNPOOLED as repository secrets.",
    },
  ],

  traces: [
    { id: "page", label: "Visitor opens a page", steps: ["visitor-public", "public-backend", "backend-db", "-backend-db", "-public-backend", "-visitor-public", "visitor-media"] },
    { id: "chat", label: "Visitor asks the AI assistant", steps: ["visitor-public", "public-backend", "backend-db", "backend-groq", "-backend-groq", "-public-backend", "-visitor-public"] },
    { id: "stats", label: "A page view is counted", steps: ["visitor-public", "public-backend", "backend-db"] },
    { id: "save", label: "Admin saves with a file", steps: ["adminBrowser-admin", "admin-backend", "backend-storage", "backend-db", "-admin-backend", "-adminBrowser-admin"] },
    { id: "translate", label: "Translate button", steps: ["adminBrowser-admin", "admin-backend", "backend-claude", "-backend-claude", "-admin-backend", "-adminBrowser-admin"] },
    { id: "contact", label: "Contact form", steps: ["visitor-public", "public-backend", "backend-db", "-public-backend", "-visitor-public"] },
    { id: "setup", label: "Setup: migrate + seed", steps: ["cli-backend", "backend-db", "backend-storage"] },
  ],

  kinds: {
    client: { label: "Browser", color: "--k-client" },
    next: { label: "Next.js app", color: "--k-next" },
    backend: { label: "Backend", color: "--k-backend" },
    db: { label: "Database", color: "--k-db" },
    storage: { label: "Files", color: "--k-storage" },
    external: { label: "Outside service", color: "--k-external" },
    tool: { label: "Tooling", color: "--k-tool" },
  },

  facts: [
    ["Languages", "Python 3.13 · TypeScript 5"],
    ["Backend", "FastAPI · SQLAlchemy 2.0 async · Pydantic 2 · Alembic"],
    ["Frontends", "Next.js 16 · React 19 · Tailwind 4 · axios"],
    ["Database", "PostgreSQL 18 (Neon in production), schema work"],
    ["Hosting", "Vercel (3 projects) · Neon · Vercel Blob"],
    ["CI/CD", "GitHub Actions: checks per app, migrations and deploys from main"],
    ["AI", "Groq free tier (the assistant) · Claude (optional Translate)"],
    ["Site languages", "English · Russian · Tajik"],
    ["Tests", "pytest (unit + API) · Playwright E2E · architecture checks on their own"],
  ],
};
