# Deployment & cloud setup

Order: **MongoDB Atlas → (Cloudinary, Gemini, SMTP) → Render (API) → Vercel (frontend) → update `CLIENT_URL` on Render.**

## 1. MongoDB Atlas

1. Sign in at https://cloud.mongodb.com → **Create** a free (M0) cluster.
2. **Database Access → Add New Database User** (username + password, role *Read and write to any database*). Avoid `@ : / ?` in the password or URL-encode them.
3. **Network Access → Add IP Address**. For Render's free tier (no fixed outbound IP) use `0.0.0.0/0`; your strong DB password is the protection.
4. **Database → Connect → Drivers** → copy the string and add the database name `skillconnect`:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/skillconnect?retryWrites=true&w=majority
   ```
5. Put it in `MONGO_URI`. On first start the API creates indexes, default skill categories and (if configured) the super admin.
6. For automated tests, use a **different** database/cluster via `TEST_MONGO_URI`.

If the server logs `MongoDB connection failed`, check: password, IP allowlist, and that the cluster isn't paused.

## 2. Cloudinary (uploads)

1. Create a free account at https://cloudinary.com.
2. Dashboard → **API Keys** → copy *Cloud name*, *API Key*, *API Secret*.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` **on the server only**.
4. Files are stored under `skillconnect/avatars|certificates|resources|chat`. Images use the image pipeline (avatars are cropped to 400×400 around faces); PDFs/Office files are stored as raw assets.
5. Server-side limits: images ≤ 5 MB (JPG/PNG/WebP/GIF); documents ≤ 10 MB (PDF, Word, PowerPoint, TXT, images).
6. PDF delivery: some new Cloudinary accounts restrict PDF/ZIP delivery. If opening an uploaded PDF returns 401, enable **Settings → Security → Allow delivery of PDF and ZIP files**.

Check: `GET /api/v1/health` shows `"uploads": true`.

## 3. Gemini API (AI)

1. Create a key at https://aistudio.google.com → **Get API key**.
2. Set `GEMINI_API_KEY` on the server. Optionally set `GEMINI_MODEL` (default `gemini-3.5-flash`; any model that supports `generateContent` works — check the current model list in Google's docs if you get a 404) and `AI_DAILY_LIMIT` (requests per student per day, default 25).
3. The key is used only by the backend (`server/services/aiService.js`). It is never sent to the browser.
4. Fallback: without a key, or if Gemini errors/times out, Smart Matches use the database ranking and the assistant shows a clear notice. The rest of the app is unaffected.

Check: `/api/v1/health` shows `"ai": true`; the AI Assistant page shows your remaining quota.

## 4. Email (SMTP)

Any SMTP provider works (Gmail, Brevo, Mailtrap, SendGrid SMTP…). Gmail example:

1. Turn on 2-Step Verification for the Google account → **App passwords** → create one.
2. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=<your gmail>`, `SMTP_PASS=<app password>`, `EMAIL_FROM="SkillConnect <your gmail>"`.
3. Optional: `REQUIRE_EMAIL_VERIFICATION=true` to block login until the email is verified.

Without SMTP the server logs every email (with its link) instead of sending it.

## 5. Render (backend)

**Blueprint (easiest):** push the repo to GitHub → Render → **New → Blueprint** → choose the repo. `render.yaml` configures the service; Render asks for the secret values.

**Manual:** **New → Web Service** → repo, then:

| Setting | Value |
|---|---|
| Root directory | `server` |
| Runtime | Node |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/api/v1/health` |

Environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` (48+ random bytes), `CLIENT_URL` (your Vercel URL, e.g. `https://skillconnect.vercel.app`, comma-separate several), plus the optional Cloudinary/Gemini/SMTP/super-admin values.

After deploy: open `https://<service>.onrender.com/api/v1/health` → `"status":"ok"`, and `/api/docs` for Swagger.

## 6. Vercel (frontend)

1. Vercel → **Add New → Project** → import the repo.
2. **Root Directory:** `client` · Framework preset: **Vite** · Build: `npm run build` · Output: `dist`.
3. Environment variable: `VITE_API_URL=https://<service>.onrender.com` (no trailing slash).
4. Deploy. `vercel.json` rewrites all routes to `index.html`, so refreshing `/dashboard` works.
5. Copy the Vercel URL into `CLIENT_URL` on Render and redeploy the API (CORS and Socket.IO only accept listed origins).

### Proxy mode (recommended for Safari)

Browsers like Safari block cookies from a different site (`onrender.com`) inside your `vercel.app` page. To make the cookie first-party:

1. In `client/vercel.json`, replace `YOUR-RENDER-SERVICE` with your Render service name.
2. On Vercel set `VITE_API_URL=` (empty) and `VITE_SOCKET_URL=https://<service>.onrender.com`.
3. On Render set `TRUST_PROXY=2`.
4. Redeploy both.

REST calls then go to `https://your-app.vercel.app/api/...` (same origin), and Socket.IO connects straight to Render using a 5-minute handshake token from `GET /api/v1/auth/socket-token`, so it doesn't depend on third-party cookies.

## 7. Production checklist

- [ ] `NODE_ENV=production`
- [ ] `MONGO_URI` points to Atlas; Atlas network access allows Render
- [ ] `JWT_SECRET` is long and random (server refuses < 32 chars in production)
- [ ] `CLIENT_URL` exactly matches the Vercel origin (https, no trailing slash)
- [ ] `VITE_API_URL` (or proxy mode) set on Vercel, then redeployed (Vite bakes env vars in at build time)
- [ ] `SUPERADMIN_EMAIL`/`SUPERADMIN_PASSWORD` set for the first admin (you can remove the password afterwards)
- [ ] Optional: Cloudinary, Gemini, SMTP variables; `/api/v1/health` shows which are active
- [ ] No `.env` files committed (`.gitignore` covers them)
- [ ] Log in, add a skill, connect two accounts, chat, book and complete a session, leave a review, open the admin console
