const { connect, disconnect, registerUser, addSkill } = require("./helpers");

beforeAll(connect);
afterAll(disconnect);

describe("Student discovery and matching", () => {
  let me, mentor, designer, hidden;
  beforeAll(async () => {
    me = await registerUser({ name: "Learner Lee", department: "IT" });
    mentor = await registerUser({ name: "Mentor Maya", department: "CSE" });
    designer = await registerUser({ name: "Designer Dev", department: "Design" });
    hidden = await registerUser({ name: "Hidden Hari", department: "CSE" });
    await addSkill(me.agent, "React", "want");
    await addSkill(me.agent, "SQL", "offer");
    await addSkill(mentor.agent, "React", "offer", { proficiency: "expert", years: 3 });
    await addSkill(mentor.agent, "SQL", "want");
    await addSkill(designer.agent, "Figma", "offer", { category: "UI/UX Design", proficiency: "intermediate" });
    await addSkill(hidden.agent, "React", "offer");
    await hidden.agent.patch("/api/v1/users/me/settings").send({ profileVisibility: "private" });
  });

  test("searches by skill and hides private profiles and myself", async () => {
    const res = await me.agent.get("/api/v1/users/discover?skill=react");
    expect(res.status).toBe(200);
    const names = res.body.users.map((u) => u.name);
    expect(names).toContain("Mentor Maya");
    expect(names).not.toContain("Hidden Hari");
    expect(names).not.toContain("Learner Lee");
  });

  test("filters by department and proficiency, and paginates", async () => {
    const dept = await me.agent.get("/api/v1/users/discover?department=design");
    expect(dept.body.users.map((u) => u.name)).toEqual(["Designer Dev"]);
    const prof = await me.agent.get("/api/v1/users/discover?proficiency=advanced");
    expect(prof.body.users.map((u) => u.name)).toEqual(["Mentor Maya"]);
    const page = await me.agent.get("/api/v1/users/discover?limit=1&page=2&sort=name");
    expect(page.body.users).toHaveLength(1);
    expect(page.body.pagination.total).toBe(2);
  });

  test("free-text search matches skills and names", async () => {
    const res = await me.agent.get("/api/v1/users/discover?q=figma");
    expect(res.body.users.map((u) => u.name)).toEqual(["Designer Dev"]);
  });

  test("recommends complementary partners with reasons (database engine)", async () => {
    const res = await me.agent.get("/api/v1/users/recommendations");
    expect(res.status).toBe(200);
    expect(res.body.matches[0].user.name).toBe("Mentor Maya");
    expect(res.body.matches[0].reasons.join(" ")).toMatch(/Mutual skill exchange/);
  });

  test("AI endpoints fall back gracefully without a Gemini key", async () => {
    const status = await me.agent.get("/api/v1/ai/status");
    expect(status.body.available).toBe(false);
    const matches = await me.agent.get("/api/v1/ai/matches");
    expect(matches.status).toBe(200);
    expect(matches.body.source).toBe("database");
    const assistant = await me.agent.post("/api/v1/ai/assistant").send({ mode: "roadmap", prompt: "Learn React in 2 months" });
    expect(assistant.status).toBe(503);
  });
});
