# Architecture

## Overview

```
Browser (React SPA, Vite)
   │  HTTPS  REST /api/v1  (HttpOnly JWT cookie + X-CSRF-Token)
   │  WSS    Socket.IO     (5-minute handshake token or cookie)
   ▼
Express 5 API ──► MongoDB Atlas (Mongoose)
   │  ├─ Cloudinary (uploads)
   │  ├─ Gemini generateContent (AI, optional)
   │  └─ SMTP (email, optional)
   └─ Socket.IO server (rooms per user: user:<id>)
```

Request pipeline: `helmet → cors (allowlist) → json (200 kb) → cookieParser → sanitize (strip $ / . keys) → rate limit → CSRF check → router → protect/authorize → Zod validation → controller → central error handler`.

## Data model

| Collection | Key fields | Notes |
|---|---|---|
| **User** | name, email (unique), password (bcrypt, hidden), role, status, profile fields, avatar, certificates[], links, settings{visibility, notifications, email}, ratingAverage/Count, tokenVersion, aiUsage | `tokenVersion` revokes all JWTs on password change/suspension; text + rating indexes |
| **Token** | user, type (verify_email/reset_password), tokenHash (unique), expiresAt | SHA-256 hashes only; TTL index auto-deletes |
| **SkillCategory** | name, slug (unique), isActive | Seeded with 11 categories |
| **Skill** | name, normalizedName (unique), category | Shared catalogue: "react" and "React" are one skill |
| **UserSkill** | user, skill, type (offer/want), proficiency, yearsOfExperience, description | Unique (user, skill, type) |
| **Connection** | requester, recipient, status, pairKey (unique) | `pairKey` = sorted ids → one record per pair, no reverse duplicates |
| **Conversation** | participants[2], pairKey (unique), lastMessage, lastMessageAt | Only between accepted connections |
| **Message** | conversation, sender, text, attachment, readBy[] | Index (conversation, createdAt) for cursor pagination |
| **Notification** | recipient, sender, type, message, link, isRead | Index (recipient, isRead, createdAt) |
| **LearningSession** | mentor, learner, requestedBy, skill, scheduledAt (UTC), durationMinutes, timezone, status, meetingLink, rescheduleHistory, reminderSent | Overlap checks for both people |
| **Review** | session, reviewer, reviewee, rating, comment, isHidden | Unique (session, reviewer); hidden reviews excluded from averages |
| **Resource** | owner, title, category, kind (file/link), url, visibility, isHidden | Access checked on every open |
| **Report** | reporter, targetType, targetId, reason, status, history[] | Moderation history kept on the report |
| **AuditLog** | actor, action, target, note | Admin activity feed |

```
User ─┬─< UserSkill >── Skill ── SkillCategory
      ├─< Connection >── User
      ├─< Conversation ─< Message
      ├─< LearningSession (mentor/learner) ─< Review
      ├─< Resource ── SkillCategory
      ├─< Notification
      └─< Report / AuditLog
```

## Matching algorithm (`server/services/matchingService.js`)

For each student who **offers** a skill the user **wants**: +10, + 2 × proficiency level (1–4), + years of experience (max 5). Students who **want** something the user offers: +5. Both directions: +8 ("mutual exchange"). Same college +3, same department +2, + 2 × average rating. Already-connected or pending students, private profiles, admins and suspended users are excluded. Every match carries human-readable reasons.

With Gemini configured, the top candidates (ids, skills, ratings — no names or emails) are sent to Gemini, which returns a ranking and a one-sentence reason per id. Ids not in the candidate list are discarded, so the AI can't invent people. Any error returns the database ranking.

## Real-time events

| Event | Direction | Payload |
|---|---|---|
| `notification:new` | server → user | populated Notification |
| `message:new` | server → both participants | `{ conversationId, message }` |
| `message:read` | server → other participant | `{ conversationId, readerId, at }` |
| `typing` | client → server → other participant | `{ conversationId, isTyping }` (server checks membership) |
| `presence` | server → all | `{ userId, online }` |
| `presence:query` | client → server (ack) | ids → `{ id: boolean }` |

## Security

- Passwords: bcrypt, 12 rounds; never returned by the API.
- Auth: JWT in an HttpOnly cookie (`Secure`, `SameSite=None` in production); `tokenVersion` invalidates sessions after password reset/change, suspension or role change.
- CSRF: token from `GET /auth/csrf` (JSON body + HttpOnly cookie) must be echoed in `X-CSRF-Token` on every mutating request; other origins can't read it because of CORS.
- CORS + Socket.IO: explicit origin allowlist (`CLIENT_URL`).
- Validation: Zod schemas on body/query/params (unknown profile fields rejected, so students can't set `role`); Mongo operator keys stripped from all input.
- Authorization: ownership checks in every controller (skills, sessions, resources, conversations, notifications); admin routes use `authorize()` server-side; admins can't act on admins/super admins; only a super admin changes roles.
- Rate limits: API-wide, stricter on auth, and on AI (+ per-user daily AI quota in MongoDB).
- Uploads: memory storage, MIME allowlist and size limits, then Cloudinary; secrets only on the server.
- Helmet headers, 200 kb JSON limit, generic 500 messages in production, Winston logging.
