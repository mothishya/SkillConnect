# Testing

## Backend — Jest + Supertest (46 tests, 11 suites)

Run: `npm --prefix server test` (needs MongoDB; uses `TEST_MONGO_URI` or `mongodb://127.0.0.1:27017/skillconnect_test`). Each suite creates and drops its own temporary database.

| Suite | Covers |
|---|---|
| `auth.test.js` | register (cookie is HttpOnly, no password in response), duplicate email, weak password, CSRF required, login success/failure, session restore, logout, protected routes, forgot/reset password (single-use token, old sessions revoked), change password, email verification |
| `profile.test.js` | profile update + completion %, invalid URL, unknown fields (`role`) rejected, settings persisted, privacy (connections-only, hidden email/reg. no.), upload type validation and 503 without Cloudinary, dashboard counts |
| `skills.test.js` | CRUD, case-insensitive duplicates, offer + want of same skill, ownership, category validation, categories list |
| `discovery.test.js` | skill search, private profiles hidden, department/proficiency filters, pagination, free-text search, recommendations with reasons, AI fallback (status, matches, assistant 503) |
| `connections.test.js` | full lifecycle with notifications, only recipient accepts, self/duplicate/reverse duplicates, cancel vs reject rules, retry after rejection, notifications read/read-all/ownership |
| `chat.test.js` | only connections can chat, same conversation reused, unread counts, read receipts, outsiders blocked, messaging stops after disconnecting |
| `sessions.test.js` | past/invalid time, self-booking, skill must be offered, overlap detection, mentor-only accept, outsider can't cancel, complete only after start, review eligibility, rating range, duplicate review, average rating, reschedule → pending, cancel, reminders sent once |
| `admin.test.js` | students blocked, stats, suspend → instant logout + login blocked, reactivate, super-admin-only roles, admins can't suspend admins, category CRUD, report → resolve → user suspended with history |
| `resources.test.js` | visibility (public/connections), access control on open, ownership on delete, link validation, file upload 503 without Cloudinary |
| `socket.test.js` | anonymous sockets rejected, socket tokens rejected by REST, live notification, typing, message delivery, read receipt |
| `health.test.js` | health endpoint, JSON 404, NoSQL-injection payload rejected |

## Frontend — Vitest + React Testing Library (12 tests)

Run: `npm --prefix client test` (no backend needed; services are mocked).

- Protected routes redirect anonymous users; session restore shows protected content; students can't open admin routes.
- Login form: client validation, server error display, successful login navigation.
- StudentCard, Pagination, StarInput behaviour; date/format utilities.

> The client uses Vitest (Jest-compatible API, native to Vite) instead of Jest to avoid a separate Babel/JSX transform setup.

## Manual end-to-end checklist

1. Register two students in two browsers (or one normal + one private window).
2. Add skills (A teaches React, wants Figma; B the opposite) → Discover → Smart matches.
3. A sends a connection request → B sees a live notification → accepts.
4. Chat: typing indicator, message delivery, read receipt (double tick), unread badge.
5. A books a session with B → B accepts with a meeting link → reschedule/cancel paths.
6. Mark complete (after the start time) → both leave reviews → rating appears on profiles.
7. Share a link resource with "connections" visibility → check from a third account.
8. Report a review → log in as admin → resolve with "hide" → rating recalculates.
9. Admin: suspend a student → they're logged out immediately.

## Postman

Import `postman/SkillConnect.postman_collection.json`. Set `baseUrl` (default `http://localhost:5000/api/v1`), run **GET /auth/csrf** (saves `csrfToken`), then **POST /auth/login**.
