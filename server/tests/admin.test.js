const { connect, disconnect, registerUser, makeAgent } = require("./helpers");

beforeAll(connect);
afterAll(disconnect);

describe("Admin permissions and moderation", () => {
  test("students cannot reach admin endpoints", async () => {
    const s = await registerUser();
    expect((await s.agent.get("/api/v1/admin/stats")).status).toBe(403);
    expect((await s.agent.get("/api/v1/admin/users")).status).toBe(403);
  });

  test("admin sees live stats and can suspend/reactivate a student", async () => {
    const admin = await registerUser({ role: "admin" });
    const student = await registerUser();
    // Role changes require a fresh login to update the token's role claim; role checks read the DB.
    const stats = await admin.agent.get("/api/v1/admin/stats");
    expect(stats.status).toBe(200);
    expect(stats.body.stats.students).toBeGreaterThanOrEqual(1);

    const suspend = await admin.agent.patch(`/api/v1/admin/users/${student.user._id}/status`).send({ status: "suspended", note: "test" });
    expect(suspend.status).toBe(200);
    expect((await student.agent.get("/api/v1/users/me")).status).toBe(401);
    const relogin = await (await makeAgent()).post("/api/v1/auth/login").send({ email: student.email, password: student.password });
    expect(relogin.status).toBe(403);

    await admin.agent.patch(`/api/v1/admin/users/${student.user._id}/status`).send({ status: "active" });
    const ok = await (await makeAgent()).post("/api/v1/auth/login").send({ email: student.email, password: student.password });
    expect(ok.status).toBe(200);
    expect((await admin.agent.get("/api/v1/admin/activity")).body.activity.length).toBeGreaterThan(0);
  });

  test("only a super admin can change roles, and admins can't suspend admins", async () => {
    const admin = await registerUser({ role: "admin" });
    const otherAdmin = await registerUser({ role: "admin" });
    const superAdmin = await registerUser({ role: "superadmin" });
    const student = await registerUser();
    expect((await admin.agent.patch(`/api/v1/admin/users/${student.user._id}/role`).send({ role: "admin" })).status).toBe(403);
    expect((await admin.agent.patch(`/api/v1/admin/users/${otherAdmin.user._id}/status`).send({ status: "suspended" })).status).toBe(403);
    expect((await superAdmin.agent.patch(`/api/v1/admin/users/${student.user._id}/role`).send({ role: "admin" })).status).toBe(200);
    expect((await superAdmin.agent.patch(`/api/v1/admin/users/${superAdmin.user._id}/role`).send({ role: "student" })).status).toBe(403);
  });

  test("manages categories", async () => {
    const admin = await registerUser({ role: "admin" });
    const created = await admin.agent.post("/api/v1/admin/categories").send({ name: "Photography", description: "Cameras" });
    expect(created.status).toBe(201);
    expect((await admin.agent.post("/api/v1/admin/categories").send({ name: "photography" })).status).toBe(409);
    const id = created.body.category._id;
    expect((await admin.agent.put(`/api/v1/admin/categories/${id}`).send({ name: "Photo & Video", isActive: false })).status).toBe(200);
    expect((await admin.agent.delete(`/api/v1/admin/categories/${id}`)).status).toBe(200);
  });

  test("report flow: student reports, admin resolves and suspends", async () => {
    const admin = await registerUser({ role: "admin" });
    const reporter = await registerUser();
    const spammer = await registerUser();
    expect((await reporter.agent.post("/api/v1/reports").send({ targetType: "user", targetId: reporter.user._id, reason: "spam" })).status).toBe(400);
    const report = await reporter.agent.post("/api/v1/reports").send({ targetType: "user", targetId: spammer.user._id, reason: "spam", details: "Promo links" });
    expect(report.status).toBe(201);
    expect((await reporter.agent.post("/api/v1/reports").send({ targetType: "user", targetId: spammer.user._id, reason: "spam" })).status).toBe(409);

    const open = await admin.agent.get("/api/v1/admin/reports?status=open");
    expect(open.body.reports[0].target.preview).toMatch(spammer.email);
    const resolved = await admin.agent.patch(`/api/v1/admin/reports/${report.body.report._id}`).send({ status: "resolved", note: "Confirmed", hideContent: true });
    expect(resolved.status).toBe(200);
    expect(resolved.body.report.history.length).toBe(3);
    expect((await spammer.agent.get("/api/v1/users/me")).status).toBe(401);
  });
});
