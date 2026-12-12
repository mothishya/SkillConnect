const { z } = require("zod");

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const idParam = z.object({ id: objectId });
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");
const optionalUrl = z.union([z.literal(""), z.url("Enter a valid URL").max(300)]).optional();
const proficiency = z.enum(["beginner", "intermediate", "advanced", "expert"]);
const pageQuery = {
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
};

const auth = {
  register: z.object({
    name: z.string().trim().min(2, "Name is too short").max(80),
    email: z.email("Enter a valid email").trim().toLowerCase(),
    password,
    college: z.string().trim().max(120).optional().default(""),
    department: z.string().trim().max(120).optional().default(""),
  }),
  login: z.object({
    email: z.email("Enter a valid email").trim().toLowerCase(),
    password: z.string().min(1, "Password is required").max(128),
  }),
  email: z.object({ email: z.email("Enter a valid email").trim().toLowerCase() }),
  token: z.object({ token: z.string().length(64, "Invalid or expired link") }),
  reset: z.object({ token: z.string().length(64, "Invalid or expired link"), password }),
  changePassword: z.object({ currentPassword: z.string().min(1), newPassword: password }),
};

const users = {
  updateProfile: z
    .object({
      name: z.string().trim().min(2).max(80),
      college: z.string().trim().max(120),
      department: z.string().trim().max(120),
      yearOfStudy: z.union([z.coerce.number().int().min(1).max(6), z.literal(null)]),
      registrationNumber: z.string().trim().max(40),
      bio: z.string().trim().max(600),
      experienceLevel: z.enum(["beginner", "intermediate", "advanced", "expert", ""]),
      learningPreferences: z.string().trim().max(300),
      availability: z.string().trim().max(160),
      achievements: z.array(z.string().trim().min(1).max(160)).max(20),
      links: z.object({ github: optionalUrl, linkedin: optionalUrl, portfolio: optionalUrl }),
    })
    .partial()
    .strict(),
  settings: z
    .object({
      profileVisibility: z.enum(["public", "connections", "private"]),
      showEmail: z.boolean(),
      showRegistrationNumber: z.boolean(),
      notifications: z
        .object({ connections: z.boolean(), messages: z.boolean(), sessions: z.boolean(), reviews: z.boolean() })
        .partial(),
      email: z.object({ sessions: z.boolean(), connections: z.boolean() }).partial(),
    })
    .partial()
    .strict(),
  certificate: z.object({ title: z.string().trim().min(2).max(120), issuer: z.string().trim().max(120).optional().default("") }),
  discover: z.object({
    ...pageQuery,
    q: z.string().trim().max(80).optional(),
    skill: z.string().trim().max(60).optional(),
    category: objectId.optional(),
    department: z.string().trim().max(120).optional(),
    college: z.string().trim().max(120).optional(),
    proficiency: proficiency.optional(),
    sort: z.enum(["rating", "experience", "newest", "name"]).optional(),
  }),
};

const skills = {
  create: z.object({
    name: z.string().trim().min(1, "Skill name is required").max(60),
    categoryId: objectId,
    type: z.enum(["offer", "want"]),
    proficiency: proficiency.optional().default("beginner"),
    yearsOfExperience: z.coerce.number().min(0).max(40).optional().default(0),
    description: z.string().trim().max(400).optional().default(""),
  }),
  update: z
    .object({
      proficiency,
      yearsOfExperience: z.coerce.number().min(0).max(40),
      description: z.string().trim().max(400),
    })
    .partial()
    .strict(),
  search: z.object({ q: z.string().trim().max(60).optional(), category: objectId.optional() }),
};

const connections = {
  create: z.object({ recipientId: objectId, message: z.string().trim().max(300).optional().default("") }),
  list: z.object({ type: z.enum(["incoming", "sent", "accepted"]).optional().default("accepted"), ...pageQuery }),
};

const chat = {
  start: z.object({ userId: objectId }),
  message: z.object({ text: z.string().trim().max(4000).optional().default("") }),
  history: z.object({ before: z.iso.datetime().optional(), limit: z.coerce.number().int().min(1).max(50).optional() }),
};

const sessions = {
  create: z.object({
    mentorId: objectId,
    skillId: objectId,
    scheduledAt: z.iso.datetime({ offset: true, message: "Choose a valid date and time" }),
    durationMinutes: z.coerce.number().int().min(15).max(240).optional().default(60),
    description: z.string().trim().max(600).optional().default(""),
    timezone: z.string().trim().max(64).optional().default("UTC"),
    meetingLink: optionalUrl,
  }),
  reschedule: z.object({
    scheduledAt: z.iso.datetime({ offset: true, message: "Choose a valid date and time" }),
    durationMinutes: z.coerce.number().int().min(15).max(240).optional(),
  }),
  accept: z.object({ meetingLink: optionalUrl }),
  cancel: z.object({ reason: z.string().trim().max(300).optional().default("") }),
  list: z.object({ scope: z.enum(["upcoming", "pending", "past", "all"]).optional().default("upcoming"), ...pageQuery }),
};

const reviews = {
  create: z.object({
    sessionId: objectId,
    rating: z.coerce.number().int().min(1, "Rating must be 1–5").max(5, "Rating must be 1–5"),
    comment: z.string().trim().max(1000).optional().default(""),
  }),
};

const resources = {
  create: z.object({
    title: z.string().trim().min(2).max(120),
    description: z.string().trim().max(600).optional().default(""),
    categoryId: objectId,
    kind: z.enum(["file", "link"]),
    url: optionalUrl,
    visibility: z.enum(["public", "connections", "private"]).optional().default("public"),
  }),
  list: z.object({
    ...pageQuery,
    q: z.string().trim().max(80).optional(),
    category: objectId.optional(),
    mine: z.enum(["true", "false"]).optional(),
  }),
};

const reports = {
  create: z.object({
    targetType: z.enum(["user", "review", "resource", "message"]),
    targetId: objectId,
    reason: z.enum(["spam", "harassment", "inappropriate", "fake_profile", "plagiarism", "other"]),
    details: z.string().trim().max(1000).optional().default(""),
  }),
};

const ai = {
  assistant: z.object({
    mode: z.enum(["roadmap", "explain", "questions", "projects", "resources", "improve", "guidance"]),
    prompt: z.string().trim().min(3, "Tell the assistant a bit more").max(2000),
  }),
};

const admin = {
  users: z.object({
    ...pageQuery,
    q: z.string().trim().max(80).optional(),
    role: z.enum(["student", "admin", "superadmin"]).optional(),
    status: z.enum(["active", "suspended"]).optional(),
  }),
  status: z.object({ status: z.enum(["active", "suspended"]), note: z.string().trim().max(300).optional().default("") }),
  role: z.object({ role: z.enum(["student", "admin"]) }),
  category: z.object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(240).optional().default(""),
    isActive: z.boolean().optional(),
  }),
  reportUpdate: z.object({
    status: z.enum(["open", "resolved", "rejected"]),
    note: z.string().trim().max(500).optional().default(""),
    hideContent: z.boolean().optional().default(false),
  }),
  reportList: z.object({ ...pageQuery, status: z.enum(["open", "resolved", "rejected"]).optional() }),
  sessionList: z.object({ ...pageQuery, status: z.enum(["pending", "accepted", "rejected", "cancelled", "completed"]).optional() }),
};

module.exports = { objectId, idParam, auth, users, skills, connections, chat, sessions, reviews, resources, reports, ai, admin };
