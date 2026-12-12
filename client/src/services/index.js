import api from "../api";

const d = (p) => p.then((r) => r.data);

export const authService = {
  register: (body) => d(api.post("/auth/register", body)),
  login: (body) => d(api.post("/auth/login", body)),
  logout: () => d(api.post("/auth/logout")),
  me: () => d(api.get("/auth/me")),
  verifyEmail: (token) => d(api.post("/auth/verify-email", { token })),
  resendVerification: (email) => d(api.post("/auth/resend-verification", { email })),
  forgotPassword: (email) => d(api.post("/auth/forgot-password", { email })),
  resetPassword: (token, password) => d(api.post("/auth/reset-password", { token, password })),
  changePassword: (body) => d(api.patch("/auth/change-password", body)),
};

export const userService = {
  me: () => d(api.get("/users/me")),
  update: (body) => d(api.patch("/users/me", body)),
  settings: (body) => d(api.patch("/users/me/settings", body)),
  uploadAvatar: (file) => {
    const f = new FormData();
    f.append("avatar", file);
    return d(api.post("/users/me/avatar", f));
  },
  removeAvatar: () => d(api.delete("/users/me/avatar")),
  addCertificate: (file, title, issuer) => {
    const f = new FormData();
    f.append("file", file);
    f.append("title", title);
    f.append("issuer", issuer || "");
    return d(api.post("/users/me/certificates", f));
  },
  removeCertificate: (id) => d(api.delete(`/users/me/certificates/${id}`)),
  requestDeletion: () => d(api.post("/users/me/deletion-request")),
  cancelDeletion: () => d(api.delete("/users/me/deletion-request")),
  dashboard: () => d(api.get("/users/me/dashboard")),
  recommendations: () => d(api.get("/users/recommendations")),
  discover: (params) => d(api.get("/users/discover", { params })),
  profile: (id) => d(api.get(`/users/${id}`)),
};

export const skillService = {
  categories: () => d(api.get("/skills/categories")),
  search: (params) => d(api.get("/skills", { params })),
  mine: () => d(api.get("/skills/mine")),
  add: (body) => d(api.post("/skills/mine", body)),
  update: (id, body) => d(api.patch(`/skills/mine/${id}`, body)),
  remove: (id) => d(api.delete(`/skills/mine/${id}`)),
};

export const connectionService = {
  list: (type, page = 1) => d(api.get("/connections", { params: { type, page } })),
  counts: () => d(api.get("/connections/counts")),
  status: (userId) => d(api.get(`/connections/status/${userId}`)),
  send: (recipientId, message = "") => d(api.post("/connections", { recipientId, message })),
  accept: (id) => d(api.patch(`/connections/${id}/accept`)),
  reject: (id) => d(api.patch(`/connections/${id}/reject`)),
  remove: (id) => d(api.delete(`/connections/${id}`)),
};

export const chatService = {
  list: () => d(api.get("/conversations")),
  start: (userId) => d(api.post("/conversations", { userId })),
  messages: (id, before) => d(api.get(`/conversations/${id}/messages`, { params: before ? { before } : {} })),
  send: (id, text, file) => {
    if (!file) return d(api.post(`/conversations/${id}/messages`, { text }));
    const f = new FormData();
    f.append("text", text || "");
    f.append("file", file);
    return d(api.post(`/conversations/${id}/messages`, f));
  },
  markRead: (id) => d(api.patch(`/conversations/${id}/read`)),
};

export const sessionService = {
  list: (scope, page = 1) => d(api.get("/sessions", { params: { scope, page } })),
  create: (body) => d(api.post("/sessions", body)),
  accept: (id, meetingLink) => d(api.patch(`/sessions/${id}/accept`, { meetingLink })),
  reject: (id) => d(api.patch(`/sessions/${id}/reject`)),
  cancel: (id, reason) => d(api.patch(`/sessions/${id}/cancel`, { reason })),
  reschedule: (id, scheduledAt, durationMinutes) => d(api.patch(`/sessions/${id}/reschedule`, { scheduledAt, durationMinutes })),
  complete: (id) => d(api.patch(`/sessions/${id}/complete`)),
};

export const reviewService = {
  create: (body) => d(api.post("/reviews", body)),
  mine: () => d(api.get("/reviews/mine")),
  forUser: (id, page = 1) => d(api.get(`/reviews/user/${id}`, { params: { page } })),
};

export const notificationService = {
  list: (page = 1, unread = false) => d(api.get("/notifications", { params: { page, unread: unread || undefined } })),
  unreadCount: () => d(api.get("/notifications/unread-count")),
  markRead: (id) => d(api.patch(`/notifications/${id}/read`)),
  markAllRead: () => d(api.patch("/notifications/read-all")),
  remove: (id) => d(api.delete(`/notifications/${id}`)),
};

export const resourceService = {
  list: (params) => d(api.get("/resources", { params })),
  createLink: (body) => d(api.post("/resources", { ...body, kind: "link" })),
  createFile: (body, file) => {
    const f = new FormData();
    Object.entries({ ...body, kind: "file" }).forEach(([k, v]) => f.append(k, v));
    f.append("file", file);
    return d(api.post("/resources", f));
  },
  open: (id) => d(api.get(`/resources/${id}/open`)),
  remove: (id) => d(api.delete(`/resources/${id}`)),
};

export const reportService = {
  create: (body) => d(api.post("/reports", body)),
  mine: () => d(api.get("/reports/mine")),
};

export const aiService = {
  status: () => d(api.get("/ai/status")),
  matches: () => d(api.get("/ai/matches")),
  ask: (mode, prompt) => d(api.post("/ai/assistant", { mode, prompt }, { timeout: 60000 })),
};

export const adminService = {
  stats: () => d(api.get("/admin/stats")),
  users: (params) => d(api.get("/admin/users", { params })),
  setStatus: (id, status, note) => d(api.patch(`/admin/users/${id}/status`, { status, note })),
  setRole: (id, role) => d(api.patch(`/admin/users/${id}/role`, { role })),
  deleteUser: (id) => d(api.delete(`/admin/users/${id}`)),
  categories: () => d(api.get("/admin/categories")),
  createCategory: (body) => d(api.post("/admin/categories", body)),
  updateCategory: (id, body) => d(api.put(`/admin/categories/${id}`, body)),
  deleteCategory: (id) => d(api.delete(`/admin/categories/${id}`)),
  sessions: (params) => d(api.get("/admin/sessions", { params })),
  reports: (params) => d(api.get("/admin/reports", { params })),
  updateReport: (id, body) => d(api.patch(`/admin/reports/${id}`, body)),
  activity: (page = 1) => d(api.get("/admin/activity", { params: { page } })),
};
