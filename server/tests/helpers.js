const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const { ensureBaseData } = require("../utils/bootstrap");
const User = require("../models/User");
const SkillCategory = require("../models/SkillCategory");

async function connect() {
  // Each test file gets its own database so Jest files never interfere.
  const name = `skillconnect_test_${process.env.JEST_WORKER_ID || 0}_${Math.random().toString(36).slice(2, 8)}`;
  const uri = process.env.MONGO_URI.replace(/\/[^/?]*(\?|$)/, `/${name}$1`);
  // Jest runs CommonJS in a VM without dynamic import(); hand the driver the os module directly.
  await mongoose.connect(uri, { runtimeAdapters: { os: require("os") } });
  await mongoose.connection.db.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  await ensureBaseData();
}

async function disconnect() {
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
}

// A supertest agent that keeps cookies and sends the CSRF header automatically.
async function makeAgent() {
  const agent = request.agent(app);
  const res = await agent.get("/api/v1/auth/csrf");
  const token = res.body.csrfToken;
  const wrap = {};
  for (const m of ["get", "post", "put", "patch", "delete"]) {
    wrap[m] = (url) => {
      const r = agent[m](url);
      return m === "get" ? r : r.set("X-CSRF-Token", token);
    };
  }
  wrap.raw = agent;
  wrap.csrf = token;
  return wrap;
}

let counter = 0;
async function registerUser(overrides = {}) {
  counter += 1;
  const agent = await makeAgent();
  const body = {
    name: overrides.name || `Student ${counter}`,
    email: overrides.email || `student${counter}_${Date.now()}@test.edu`,
    password: "Passw0rd1",
    college: overrides.college || "Test College",
    department: overrides.department || "CSE",
  };
  const res = await agent.post("/api/v1/auth/register").send(body);
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  if (overrides.role) await User.updateOne({ _id: res.body.user._id }, { role: overrides.role });
  return { agent, user: res.body.user, password: body.password, email: body.email };
}

const category = (name = "Programming") => SkillCategory.findOne({ name }).lean();

async function addSkill(agent, name, type = "offer", extra = {}) {
  const cat = await category(extra.category || "Programming");
  const res = await agent.post("/api/v1/skills/mine").send({ name, categoryId: String(cat._id), type, proficiency: extra.proficiency || "advanced", yearsOfExperience: extra.years ?? 2 });
  if (res.status !== 201) throw new Error(`addSkill failed: ${JSON.stringify(res.body)}`);
  return res.body.skill;
}

async function connectUsers(a, b) {
  const sent = await a.agent.post("/api/v1/connections").send({ recipientId: b.user._id });
  await b.agent.patch(`/api/v1/connections/${sent.body.connection._id}/accept`);
  return sent.body.connection._id;
}

module.exports = { app, request, connect, disconnect, makeAgent, registerUser, addSkill, category, connectUsers };
