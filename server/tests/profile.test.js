const { connect, disconnect, registerUser, connectUsers } = require("./helpers");

beforeAll(connect);
afterAll(disconnect);

describe("Profile & settings", () => {
  test("updates profile fields and computes completion", async () => {
    const { agent } = await registerUser();
    const res = await agent.patch("/api/v1/users/me").send({
      bio: "Final-year student who enjoys building full-stack apps.",
      yearOfStudy: 4,
      availability: "Evenings",
      links: { github: "https://github.com/example" },
      achievements: ["Hackathon winner"],
    });
    expect(res.status).toBe(200);
    expect(res.body.user.yearOfStudy).toBe(4);
    expect(res.body.user.links.github).toBe("https://github.com/example");
    expect(res.body.user.profileCompletion).toBeGreaterThan(50);
  });

  test("rejects invalid profile data and unknown fields", async () => {
    const { agent } = await registerUser();
    expect((await agent.patch("/api/v1/users/me").send({ links: { github: "not a url" } })).status).toBe(400);
    expect((await agent.patch("/api/v1/users/me").send({ role: "admin" })).status).toBe(400);
  });

  test("saves settings in the database", async () => {
    const { agent } = await registerUser();
    const res = await agent.patch("/api/v1/users/me/settings").send({ profileVisibility: "connections", notifications: { messages: false } });
    expect(res.status).toBe(200);
    expect(res.body.user.settings.profileVisibility).toBe("connections");
    expect(res.body.user.settings.notifications.messages).toBe(false);
    expect(res.body.user.settings.notifications.sessions).toBe(true);
  });

  test("enforces profile privacy and hides private fields", async () => {
    const a = await registerUser();
    const b = await registerUser();
    await b.agent.patch("/api/v1/users/me").send({ registrationNumber: "REG123" });
    await b.agent.patch("/api/v1/users/me/settings").send({ profileVisibility: "connections" });
    const restricted = await a.agent.get(`/api/v1/users/${b.user._id}`);
    expect(restricted.body.restricted).toBe(true);
    await connectUsers(a, b);
    const visible = await a.agent.get(`/api/v1/users/${b.user._id}`);
    expect(visible.body.restricted).toBeUndefined();
    expect(visible.body.user.email).toBeUndefined();
    expect(visible.body.user.registrationNumber).toBeUndefined();
  });

  test("upload endpoints report missing Cloudinary configuration clearly", async () => {
    const { agent } = await registerUser();
    const res = await agent.post("/api/v1/users/me/avatar").attach("avatar", Buffer.from([0x89, 0x50, 0x4e, 0x47]), { filename: "a.png", contentType: "image/png" });
    expect(res.status).toBe(503);
    const bad = await agent.post("/api/v1/users/me/avatar").attach("avatar", Buffer.from("x"), { filename: "a.exe", contentType: "application/x-msdownload" });
    expect(bad.status).toBe(400);
  });

  test("dashboard returns real counts", async () => {
    const { agent } = await registerUser();
    const res = await agent.get("/api/v1/users/me/dashboard");
    expect(res.status).toBe(200);
    expect(res.body.stats.skillsOffered).toBe(0);
    expect(res.body.progress).toHaveLength(6);
  });
});
