// OpenAPI 3 description of the SkillConnect REST API, served at /api/docs.
// Every mutating request needs the X-CSRF-Token header from GET /auth/csrf,
// and authenticated routes use the HttpOnly `token` cookie set at login.
const R = (method, path, tag, summary, opts = {}) => ({ method, path, tag, summary, ...opts });

const routes = [
  R("get", "/health", "System", "Service health, database state and configured integrations", { public: true }),
  R("get", "/auth/csrf", "Auth", "Get a CSRF token (also sets the csrfToken cookie)", { public: true }),
  R("post", "/auth/register", "Auth", "Register a student", { public: true, body: { name: "Asha Rao", email: "asha@college.edu", password: "Passw0rd!", college: "Anna University", department: "CSE" } }),
  R("post", "/auth/login", "Auth", "Log in and receive the auth cookie", { public: true, body: { email: "asha@college.edu", password: "Passw0rd!" } }),
  R("post", "/auth/logout", "Auth", "Log out (clears cookie)", { public: true }),
  R("get", "/auth/me", "Auth", "Current user (session restore)"),
  R("get", "/auth/socket-token", "Auth", "5-minute token for the Socket.IO handshake"),
  R("post", "/auth/verify-email", "Auth", "Verify email with token", { public: true, body: { token: "<64-char token>" } }),
  R("post", "/auth/resend-verification", "Auth", "Resend verification email", { public: true, body: { email: "asha@college.edu" } }),
  R("post", "/auth/forgot-password", "Auth", "Send password reset email", { public: true, body: { email: "asha@college.edu" } }),
  R("post", "/auth/reset-password", "Auth", "Reset password with token", { public: true, body: { token: "<64-char token>", password: "NewPassw0rd" } }),
  R("patch", "/auth/change-password", "Auth", "Change password", { body: { currentPassword: "Passw0rd!", newPassword: "NewPassw0rd" } }),
  R("get", "/users/me", "Profile", "My profile and skills"),
  R("patch", "/users/me", "Profile", "Update profile fields", { body: { bio: "Final-year CSE student", yearOfStudy: 4, links: { github: "https://github.com/asha" } } }),
  R("patch", "/users/me/settings", "Settings", "Update privacy and notification settings", { body: { profileVisibility: "connections", notifications: { messages: false } } }),
  R("post", "/users/me/avatar", "Profile", "Upload profile picture (multipart field: avatar)", { multipart: ["avatar"] }),
  R("delete", "/users/me/avatar", "Profile", "Remove profile picture"),
  R("post", "/users/me/certificates", "Profile", "Upload a certificate (multipart: file, title, issuer)", { multipart: ["file", "title", "issuer"] }),
  R("delete", "/users/me/certificates/{id}", "Profile", "Remove a certificate"),
  R("post", "/users/me/deletion-request", "Settings", "Request account deletion"),
  R("delete", "/users/me/deletion-request", "Settings", "Withdraw account deletion request"),
  R("get", "/users/me/dashboard", "Dashboard", "Dashboard statistics from live data"),
  R("get", "/users/recommendations", "Discovery", "Database-ranked learning partner recommendations"),
  R("get", "/users/discover", "Discovery", "Search students (q, skill, category, department, college, proficiency, sort, page, limit)", { query: ["q", "skill", "category", "department", "college", "proficiency", "sort", "page", "limit"] }),
  R("get", "/users/{id}", "Discovery", "Public profile (respects privacy settings)"),
  R("get", "/skills/categories", "Skills", "Active skill categories", { public: true }),
  R("get", "/skills", "Skills", "Search the skill catalogue (q, category)", { query: ["q", "category"] }),
  R("get", "/skills/mine", "Skills", "My offered and wanted skills"),
  R("post", "/skills/mine", "Skills", "Add a skill", { body: { name: "React", categoryId: "<categoryId>", type: "offer", proficiency: "advanced", yearsOfExperience: 2, description: "Hooks, routing, state" } }),
  R("patch", "/skills/mine/{id}", "Skills", "Edit a skill", { body: { proficiency: "expert" } }),
  R("delete", "/skills/mine/{id}", "Skills", "Delete a skill"),
  R("get", "/connections", "Connections", "List connections (type=incoming|sent|accepted)", { query: ["type", "page", "limit"] }),
  R("get", "/connections/counts", "Connections", "Counts for each tab"),
  R("get", "/connections/status/{userId}", "Connections", "Connection status with a student"),
  R("post", "/connections", "Connections", "Send connection request", { body: { recipientId: "<userId>", message: "Hi! Can we swap React for UI/UX?" } }),
  R("patch", "/connections/{id}/accept", "Connections", "Accept a request"),
  R("patch", "/connections/{id}/reject", "Connections", "Reject a request"),
  R("delete", "/connections/{id}", "Connections", "Cancel a sent request or remove a connection"),
  R("get", "/conversations", "Chat", "Conversation list with unread counts"),
  R("post", "/conversations", "Chat", "Open a conversation with a connection", { body: { userId: "<userId>" } }),
  R("get", "/conversations/{id}/messages", "Chat", "Message history (before=ISO date, limit)", { query: ["before", "limit"] }),
  R("post", "/conversations/{id}/messages", "Chat", "Send a message (JSON text or multipart text + file)", { body: { text: "Hello!" } }),
  R("patch", "/conversations/{id}/read", "Chat", "Mark conversation as read"),
  R("get", "/sessions", "Sessions", "List sessions (scope=upcoming|pending|past|all)", { query: ["scope", "page", "limit"] }),
  R("post", "/sessions", "Sessions", "Request a learning session", { body: { mentorId: "<userId>", skillId: "<skillId>", scheduledAt: "2027-01-15T10:30:00+05:30", durationMinutes: 60, timezone: "Asia/Kolkata", description: "Intro to hooks" } }),
  R("patch", "/sessions/{id}/accept", "Sessions", "Mentor accepts", { body: { meetingLink: "https://meet.google.com/abc-defg-hij" } }),
  R("patch", "/sessions/{id}/reject", "Sessions", "Mentor rejects"),
  R("patch", "/sessions/{id}/cancel", "Sessions", "Cancel", { body: { reason: "Exam clash" } }),
  R("patch", "/sessions/{id}/reschedule", "Sessions", "Reschedule", { body: { scheduledAt: "2027-01-16T10:30:00+05:30" } }),
  R("patch", "/sessions/{id}/complete", "Sessions", "Mark complete"),
  R("post", "/reviews", "Reviews", "Review a completed session", { body: { sessionId: "<sessionId>", rating: 5, comment: "Clear and patient." } }),
  R("get", "/reviews/mine", "Reviews", "Sessions I've already reviewed"),
  R("get", "/reviews/user/{id}", "Reviews", "Reviews received by a student"),
  R("get", "/notifications", "Notifications", "Notification history (unread=true, page, limit)", { query: ["unread", "page", "limit"] }),
  R("get", "/notifications/unread-count", "Notifications", "Unread count"),
  R("patch", "/notifications/read-all", "Notifications", "Mark all read"),
  R("patch", "/notifications/{id}/read", "Notifications", "Mark one read"),
  R("delete", "/notifications/{id}", "Notifications", "Delete one"),
  R("get", "/resources", "Resources", "Browse resources (q, category, mine)", { query: ["q", "category", "mine", "page", "limit"] }),
  R("post", "/resources", "Resources", "Share a link (JSON) or file (multipart)", { body: { title: "SQL joins cheat sheet", categoryId: "<categoryId>", kind: "link", url: "https://example.com/sql", visibility: "public" } }),
  R("get", "/resources/{id}/open", "Resources", "Get a permitted resource's URL"),
  R("delete", "/resources/{id}", "Resources", "Delete own resource"),
  R("post", "/reports", "Moderation", "Report a user, review, resource or message", { body: { targetType: "user", targetId: "<id>", reason: "spam", details: "Sends promotional links" } }),
  R("get", "/reports/mine", "Moderation", "My reports"),
  R("get", "/ai/status", "AI", "Whether Gemini is configured and my remaining quota"),
  R("get", "/ai/matches", "AI", "AI-explained matches (falls back to database ranking)"),
  R("post", "/ai/assistant", "AI", "Ask the learning assistant", { body: { mode: "roadmap", prompt: "Become job-ready in React in 3 months" } }),
  R("get", "/admin/stats", "Admin", "Platform statistics"),
  R("get", "/admin/users", "Admin", "List users (q, role, status)", { query: ["q", "role", "status", "page", "limit"] }),
  R("patch", "/admin/users/{id}/status", "Admin", "Suspend or reactivate", { body: { status: "suspended", note: "Spam" } }),
  R("patch", "/admin/users/{id}/role", "Admin", "Super admin: change role", { body: { role: "admin" } }),
  R("delete", "/admin/users/{id}", "Admin", "Delete account (processes deletion requests)"),
  R("get", "/admin/categories", "Admin", "All categories"),
  R("post", "/admin/categories", "Admin", "Create category", { body: { name: "Photography", description: "Camera and editing skills" } }),
  R("put", "/admin/categories/{id}", "Admin", "Update category", { body: { name: "Photography", isActive: true } }),
  R("delete", "/admin/categories/{id}", "Admin", "Delete unused category"),
  R("get", "/admin/sessions", "Admin", "All sessions (status)", { query: ["status", "page", "limit"] }),
  R("get", "/admin/connections", "Admin", "All connections"),
  R("get", "/admin/reports", "Admin", "Reports (status)", { query: ["status", "page", "limit"] }),
  R("patch", "/admin/reports/{id}", "Admin", "Resolve/reject a report", { body: { status: "resolved", note: "Review removed", hideContent: true } }),
  R("patch", "/admin/reviews/{id}/visibility", "Admin", "Hide or restore a review", { body: { hidden: true } }),
  R("get", "/admin/activity", "Admin", "Audit/activity log"),
];

const paths = {};
for (const r of routes) {
  const params = [];
  (r.path.match(/{(\w+)}/g) || []).forEach((p) => params.push({ name: p.slice(1, -1), in: "path", required: true, schema: { type: "string" } }));
  (r.query || []).forEach((q) => params.push({ name: q, in: "query", required: false, schema: { type: "string" } }));
  if (r.method !== "get") params.push({ name: "X-CSRF-Token", in: "header", required: true, schema: { type: "string" } });
  const op = {
    tags: [r.tag],
    summary: r.summary,
    parameters: params,
    security: r.public ? [] : [{ cookieAuth: [] }],
    responses: { 200: { description: "Success" }, 400: { description: "Validation error" }, 401: { description: "Not logged in" }, 403: { description: "Forbidden" }, 404: { description: "Not found" } },
  };
  if (r.body) op.requestBody = { content: { "application/json": { schema: { type: "object" }, example: r.body } } };
  if (r.multipart) {
    op.requestBody = {
      content: { "multipart/form-data": { schema: { type: "object", properties: Object.fromEntries(r.multipart.map((f) => [f, { type: f === "file" || f === "avatar" ? "string" : "string", format: f === "file" || f === "avatar" ? "binary" : undefined }])) } } },
    };
  }
  paths[r.path] = { ...(paths[r.path] || {}), [r.method]: op };
}

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "SkillConnect API",
    version: "1.0.0",
    description: "Peer-to-peer skill exchange platform. Authenticate with POST /auth/login (sets an HttpOnly cookie). Send the token from GET /auth/csrf in X-CSRF-Token on every non-GET request.",
  },
  servers: [{ url: "/api/v1" }],
  components: { securitySchemes: { cookieAuth: { type: "apiKey", in: "cookie", name: "token" } } },
  paths,
  routes,
};
