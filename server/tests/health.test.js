const { app, request, connect, disconnect } = require("./helpers");

beforeAll(connect);
afterAll(disconnect);

test("health endpoint reports database status and integrations", async () => {
  const res = await request(app).get("/api/v1/health");
  expect(res.status).toBe(200);
  expect(res.body.database).toBe("connected");
  expect(res.body.services).toEqual({ uploads: false, email: false, ai: false });
});

test("unknown routes return JSON 404 and NoSQL operators are stripped", async () => {
  expect((await request(app).get("/api/v1/nope")).status).toBe(404);
  const agentRes = await request(app).get("/api/v1/auth/csrf");
  const cookie = agentRes.headers["set-cookie"];
  const login = await request(app)
    .post("/api/v1/auth/login")
    .set("Cookie", cookie)
    .set("X-CSRF-Token", agentRes.body.csrfToken)
    .send({ email: { $gt: "" }, password: { $gt: "" } });
  expect(login.status).toBe(400);
});
