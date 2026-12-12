# SkillConnect — AI-Assisted Peer-to-Peer Skill Exchange Platform

SkillConnect helps students find classmates who can teach what they want to learn, and teach what they already know. Students list skills, discover and connect with peers, chat in real time, book learning sessions, share resources, review completed sessions and get AI-assisted learning help. Admins moderate the community from a separate console.

**Stack:** React 19 + Vite · Node.js + Express 5 · MongoDB (Mongoose 9) · Socket.IO · JWT in HttpOnly cookies · Cloudinary · Gemini API · Nodemailer · Jest + Supertest · Vitest + React Testing Library · Swagger/OpenAPI · Winston

---

## Contents
1. [Features](#features)
2. [Project structure](#project-structure)
3. [Quick start (local)](#quick-start-local)
4. [Demo accounts](#demo-accounts)
5. [Environment variables](#environment-variables)
6. [Testing](#testing)
7. [API documentation](#api-documentation)
8. [Deployment](#deployment)
9. [Known limitations](#known-limitations)

More detail: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) · [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/TESTING.md`](docs/TESTING.md)

---

## Features

| Area | What's implemented |
|---|---|
| **Auth** | Register, login, logout, session restore on refresh, HttpOnly JWT cookie, bcrypt (12 rounds), email verification, forgot/reset password with hashed single-use expiring tokens, change password (signs out other devices), rate-limited auth endpoints, CSRF protection |
| **Roles** | Student, Admin, Super Admin — enforced on the server; super admin manages admin accounts |
| **Profile** | Name, photo (Cloudinary), college, department, year, registration number (private by default), bio, experience level, learning preferences, achievements, certificates (upload), GitHub/LinkedIn/portfolio, availability, completion %, public/connections-only/private visibility |
| **Skills** | Shared skill catalogue + per-student "teach" and "want to learn" lists; category, proficiency, years of experience, description; case-insensitive duplicate prevention; autocomplete |
| **Discovery** | Search by name/skill/college; filter by category, department, college, minimum proficiency; sort by rating, experience, newest, name; pagination; live online status |
| **Matching** | Database scoring engine (complementary skills, mutual swaps, proficiency, experience, rating, same college/department) with reasons. If `GEMINI_API_KEY` is set, Gemini re-ranks **only those real candidates** and explains each match; falls back automatically on any AI failure |
| **Connections** | Send, accept, reject, cancel, remove; incoming/sent/accepted tabs; no self or duplicate (either direction) requests |
| **Chat** | Socket.IO one-to-one chat between connections, history in MongoDB, pagination, typing indicator, read receipts, unread counts, online/offline presence, image/document attachments (Cloudinary), message reporting |
| **Sessions** | Request with skill/date/time/duration/notes, accept (with meeting link)/reject, reschedule (re-confirmation by mentor), cancel with reason, mark complete; overlap detection for both people, 30-minute lead time, UTC storage with the requester's time zone; reminders one hour before |
| **Reviews** | 1–5 stars + feedback, only by participants of a completed session, once per session; cached average rating; report a review |
| **Notifications** | Real-time bell + toast, unread count, mark one/all read, delete, history, per-type preferences, optional email for important events |
| **Resources** | Share links or upload files (PDF/Office/text/images), category, visibility (everyone/connections/only me), search, owner delete, report |
| **AI assistant** | Roadmaps, concept explanations, practice questions, project ideas, resource suggestions, learning-plan review; per-user daily quota + rate limit; clear message when AI isn't configured |
| **Dashboard** | All numbers come from the database: skills, connections, pending requests, upcoming/completed sessions, average rating, 6-month progress chart, recommendations, recent activity |
| **Admin console** | Platform stats and charts, user search/filter, suspend/reactivate (instant sign-out), delete accounts (deletion requests flagged), role management (super admin), category CRUD, sessions overview, report moderation with history and content actions, audit log, CSV export |
| **Settings** | Privacy, in-app and email notification preferences (stored in MongoDB), change password, logout, account deletion request |
| **UI** | Landing page, responsive sidebar layout (desktop/tablet/mobile), loading skeletons, empty and error states, toasts, accessible labels, keyboard-navigable modals, help/FAQ page, custom 404 |

## Project structure

```
SkillConnect/
├── client/                  React + Vite frontend
│   ├── src/
│   │   ├── api.js           Axios instance (cookies, CSRF header, error helper)
│   │   ├── services/        One module per API area
│   │   ├── context/         Auth, Socket (realtime + unread counts), Toast
│   │   ├── hooks/           useAsync, useDebounce, useCategories
│   │   ├── layouts/         AppLayout (sidebar/topbar), PublicLayout
│   │   ├── components/      Avatar, StudentCard, ConnectButton, Modal, BookSessionModal, ReportModal…
│   │   ├── pages/           Home, Login, Register, Dashboard, Discover, Messages, Sessions, … admin/Admin
│   │   ├── styles/          global.css (design tokens + components)
│   │   └── tests/           Vitest + React Testing Library
│   ├── vercel.json          SPA routing (+ optional /api proxy)
│   └── .env.example
├── server/                  Express API + Socket.IO
│   ├── app.js / server.js   App setup / HTTP + sockets + reminder job
│   ├── config/              env, db, cloudinary
│   ├── controllers/         auth, user, skill, connection, chat, session, review, notification, resource, report, ai, admin, health
│   ├── middleware/          auth (protect/authorize), csrf, validate (Zod), sanitize, upload (Multer), rateLimiters, errorHandler
│   ├── models/              User, Token, SkillCategory, Skill, UserSkill, Connection, Conversation, Message, Notification, LearningSession, Review, Resource, Report, AuditLog
│   ├── routes/              /api/v1/* routers
│   ├── services/            matching, AI (Gemini REST), email, upload, notifications
│   ├── sockets/             Socket.IO auth, presence, typing
│   ├── validators/          Zod schemas
│   ├── docs/openapi.js      OpenAPI spec served at /api/docs
│   ├── scripts/seed.js      Demo data
│   ├── tests/               Jest + Supertest (+ socket.io-client)
│   └── .env.example
├── postman/                 SkillConnect.postman_collection.json
├── docs/                    Deployment, architecture, testing guides
├── render.yaml              Render blueprint for the API
└── package.json             Root scripts (install:all, dev, test, lint, build)
```

## Quick start (local)

**Prerequisites:** Node.js 20+ (22 LTS recommended), npm, and either a free MongoDB Atlas cluster or a local MongoDB.

```bash
# 1. Install everything
npm run install:all

# 2. Configure the backend
cp server/.env.example server/.env
#    Edit server/.env: set MONGO_URI and JWT_SECRET (see below). Everything else is optional.
#    Generate a secret:  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. Configure the frontend
cp client/.env.example client/.env      # default VITE_API_URL=http://localhost:5000 is fine locally

# 4. (Optional) load demo students, skills, connections and a reviewed session
npm run seed            # add -- --reset to wipe the database first: npm --prefix server run seed -- --reset

# 5. Run API (port 5000) and web app (port 5173) together
npm run dev
```

Open http://localhost:5173. API health: http://localhost:5000/api/v1/health · API docs: http://localhost:5000/api/docs

> Without SMTP settings, verification and password-reset links are printed in the **server terminal** so you can still use them during development.

## Demo accounts

After `npm run seed`:

| Account | Email | Password |
|---|---|---|
| Student | `aarav@demo.skillconnect.dev` (also `diya`, `karthik`, `meera`, `rahul`, `sneha`) | `Demo@1234` |
| Super admin | whatever you set in `SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD` | — |

The super admin is created automatically on server start if those two variables are set and the email doesn't exist yet. A super admin can promote students to admin from **Admin console → Users**.

## Environment variables

### `server/.env`

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** | Random string, 32+ characters (enforced in production) |
| `CLIENT_URL` | Yes in prod | Frontend origin(s) allowed by CORS/Socket.IO, comma-separated, no trailing slash |
| `NODE_ENV` | — | `development` / `production` |
| `PORT` | — | Default 5000 (Render sets it automatically) |
| `JWT_EXPIRES_IN` | — | Default `7d` |
| `COOKIE_SAMESITE` | — | Leave empty: `lax` in dev, `none` (+ `Secure`) in production |
| `TRUST_PROXY` | — | `1` on Render; `2` when proxied through Vercel rewrites |
| `REQUIRE_EMAIL_VERIFICATION` | — | `true` blocks login until verified (needs SMTP) |
| `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` | — | Creates the first super admin |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | — | Email delivery |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | — | Uploads (photos, certificates, resources, chat files). Without them upload endpoints return a clear 503 |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `AI_DAILY_LIMIT` | — | AI matching and assistant. Without a key the app uses database matching and the assistant shows a "not configured" notice |

### `client/.env`

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend origin, e.g. `http://localhost:5000` or `https://skillconnect-api.onrender.com`. Empty = same-origin `/api` (Vercel proxy mode) |
| `VITE_SOCKET_URL` | Only for proxy mode: the Render URL for Socket.IO |

Never commit `.env` files. Only `.env.example` files are included.

## Testing

```bash
npm test                    # server (Jest) then client (Vitest)
npm --prefix server test    # API tests — needs a MongoDB (see below)
npm --prefix client test    # UI tests — no database needed
npm run lint
npm run build               # production build of the frontend
```

Server tests use a **separate database** — by default `mongodb://127.0.0.1:27017/skillconnect_test` (each test file gets its own temporary database that is dropped afterwards). To use Atlas instead, create a separate cluster/database and run:

```bash
TEST_MONGO_URI="mongodb+srv://<user>:<pass>@<cluster>/skillconnect_test" npm --prefix server test
```

Never point `TEST_MONGO_URI` at your real data — tests drop their databases. See [`docs/TESTING.md`](docs/TESTING.md) for what's covered.

## API documentation

- **Swagger UI:** `GET /api/docs` on the running server (OpenAPI 3 spec in `server/docs/openapi.js`)
- **Postman:** import `postman/SkillConnect.postman_collection.json`, run **Auth → GET /auth/csrf** first (stores the CSRF token), then **POST /auth/login** (Postman keeps the cookie).
- All endpoints are under `/api/v1`. Every non-GET request needs the `X-CSRF-Token` header from `GET /auth/csrf`.

## Deployment

Short version (full guide in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)):

1. **MongoDB Atlas** — create a free cluster, a database user and allow network access; copy the connection string into `MONGO_URI`.
2. **Render (API)** — New → Blueprint → select the repo (uses `render.yaml`), or a Web Service with root `server`, build `npm ci --omit=dev`, start `npm start`, health check `/api/v1/health`. Add the environment variables.
3. **Vercel (frontend)** — import the repo with root directory `client`, framework Vite, set `VITE_API_URL` to the Render URL. Then set `CLIENT_URL` on Render to the Vercel URL and redeploy.
4. Optional: Cloudinary, Gemini and SMTP keys on Render.

## Known limitations

- **Cross-site cookies:** with the frontend on `vercel.app` and the API on `onrender.com`, the auth cookie is a third-party cookie. Chrome and Firefox accept it by default; **Safari blocks it**. For Safari support use the included proxy mode (`docs/DEPLOYMENT.md → Proxy mode`) or a custom domain for both apps.
- **Render free tier** sleeps after inactivity: the first request can take ~1 minute, Socket.IO reconnects automatically, and session reminders only run while the instance is awake.
- Cloudinary, Gemini and SMTP integrations are complete but were **not tested against the live services** (no credentials were available). Without credentials they degrade gracefully, and that behaviour is covered by automated tests.
- Online presence is tracked in server memory, so it's per instance; running several API instances would need the Socket.IO Redis adapter.
- Account deletion is processed by an admin (request → admin deletes); it is not instant self-service.
