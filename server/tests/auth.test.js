const { app, request, connect, disconnect, makeAgent, registerUser } = require("./helpers");
const Token = require("../models/Token");
const { hashToken } = require("../utils/tokens");

beforeAll(connect);
afterAll(disconnect);

describe("Auth", () => {
  test("registers a student, sets an HttpOnly cookie and never returns the password", async () => {
    const agent = await makeAgent();
    const res = await agent.post("/api/v1/auth/register").send({ name: "Asha Rao", email: "asha@test.edu", password: "Passw0rd1" });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("asha@test.edu");
    expect(res.body.user.password).toBeUndefined();
    const cookie = res.headers["set-cookie"].join(";");
    expect(cookie).toMatch(/token=/);
    expect(cookie).toMatch(/HttpOnly/i);
  });

  test("rejects duplicate emails and weak passwords", async () => {
    const agent = await makeAgent();
    const dup = await agent.post("/api/v1/auth/register").send({ name: "Asha", email: "asha@test.edu", password: "Passw0rd1" });
    expect(dup.status).toBe(409);
    const weak = await agent.post("/api/v1/auth/register").send({ name: "Bob", email: "bob@test.edu", password: "short" });
    expect(weak.status).toBe(400);
  });

  test("blocks mutating requests without a CSRF token", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ email: "asha@test.edu", password: "Passw0rd1" });
    expect(res.status).toBe(403);
  });

  test("logs in, restores the session and logs out", async () => {
    const agent = await makeAgent();
    const bad = await agent.post("/api/v1/auth/login").send({ email: "asha@test.edu", password: "wrongpass1" });
    expect(bad.status).toBe(401);
    const login = await agent.post("/api/v1/auth/login").send({ email: "asha@test.edu", password: "Passw0rd1" });
    expect(login.status).toBe(200);
    const me = await agent.get("/api/v1/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.user.name).toBe("Asha Rao");
    await agent.post("/api/v1/auth/logout");
    expect((await agent.get("/api/v1/auth/me")).status).toBe(401);
  });

  test("protected routes require login", async () => {
    expect((await request(app).get("/api/v1/users/me")).status).toBe(401);
  });

  test("resets a password with a valid token and invalidates old sessions", async () => {
    const { agent, user, email } = await registerUser();
    const forgot = await agent.post("/api/v1/auth/forgot-password").send({ email });
    expect(forgot.status).toBe(200);
    expect(await Token.countDocuments({ user: user._id, type: "reset_password" })).toBe(1);

    // Tokens are stored hashed, so create a known one for the test.
    const raw = "a".repeat(64);
    await Token.deleteMany({ user: user._id });
    await Token.create({ user: user._id, type: "reset_password", tokenHash: hashToken(raw), expiresAt: new Date(Date.now() + 60000) });

    const other = await makeAgent();
    const reset = await other.post("/api/v1/auth/reset-password").send({ token: raw, password: "NewPassw0rd" });
    expect(reset.status).toBe(200);
    expect((await agent.get("/api/v1/auth/me")).status).toBe(401); // old session revoked
    const reuse = await other.post("/api/v1/auth/reset-password").send({ token: raw, password: "Another1pass" });
    expect(reuse.status).toBe(400); // single use
    const login = await other.post("/api/v1/auth/login").send({ email, password: "NewPassw0rd" });
    expect(login.status).toBe(200);
  });

  test("changes password only with the correct current password", async () => {
    const { agent } = await registerUser();
    const wrong = await agent.patch("/api/v1/auth/change-password").send({ currentPassword: "nope", newPassword: "Changed123" });
    expect(wrong.status).toBe(400);
    const okRes = await agent.patch("/api/v1/auth/change-password").send({ currentPassword: "Passw0rd1", newPassword: "Changed123" });
    expect(okRes.status).toBe(200);
    expect((await agent.get("/api/v1/auth/me")).status).toBe(200); // this device stays signed in
  });

  test("verifies email with a valid token", async () => {
    const { user } = await registerUser();
    const raw = "b".repeat(64);
    await Token.create({ user: user._id, type: "verify_email", tokenHash: hashToken(raw), expiresAt: new Date(Date.now() + 60000) });
    const agent = await makeAgent();
    expect((await agent.post("/api/v1/auth/verify-email").send({ token: raw })).status).toBe(200);
    expect((await agent.post("/api/v1/auth/verify-email").send({ token: "c".repeat(64) })).status).toBe(400);
  });
});
