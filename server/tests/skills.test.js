const { connect, disconnect, registerUser, addSkill, category } = require("./helpers");

beforeAll(connect);
afterAll(disconnect);

describe("Skill CRUD", () => {
  test("adds, lists, edits and deletes skills", async () => {
    const { agent } = await registerUser();
    const skill = await addSkill(agent, "React");
    expect(skill.skill.name).toBe("React");
    const list = await agent.get("/api/v1/skills/mine");
    expect(list.body.skills).toHaveLength(1);
    const edit = await agent.patch(`/api/v1/skills/mine/${skill._id}`).send({ proficiency: "expert" });
    expect(edit.body.skill.proficiency).toBe("expert");
    expect((await agent.delete(`/api/v1/skills/mine/${skill._id}`)).status).toBe(200);
    expect((await agent.get("/api/v1/skills/mine")).body.skills).toHaveLength(0);
  });

  test("prevents duplicates case-insensitively but allows offer + want", async () => {
    const { agent } = await registerUser();
    await addSkill(agent, "Python");
    const cat = await category();
    const dup = await agent.post("/api/v1/skills/mine").send({ name: "  python ", categoryId: String(cat._id), type: "offer" });
    expect(dup.status).toBe(409);
    const want = await agent.post("/api/v1/skills/mine").send({ name: "PYTHON", categoryId: String(cat._id), type: "want" });
    expect(want.status).toBe(201);
  });

  test("students cannot edit or delete other students' skills", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const skill = await addSkill(a.agent, "Go");
    expect((await b.agent.patch(`/api/v1/skills/mine/${skill._id}`).send({ proficiency: "expert" })).status).toBe(404);
    expect((await b.agent.delete(`/api/v1/skills/mine/${skill._id}`)).status).toBe(404);
  });

  test("validates category and input", async () => {
    const { agent } = await registerUser();
    const res = await agent.post("/api/v1/skills/mine").send({ name: "X", categoryId: "000000000000000000000000", type: "offer" });
    expect(res.status).toBe(400);
    const bad = await agent.post("/api/v1/skills/mine").send({ name: "", type: "teach" });
    expect(bad.status).toBe(400);
  });

  test("lists categories publicly", async () => {
    const { agent } = await registerUser();
    const res = await agent.get("/api/v1/skills/categories");
    expect(res.body.categories.length).toBeGreaterThanOrEqual(10);
  });
});
