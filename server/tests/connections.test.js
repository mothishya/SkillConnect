const { connect, disconnect, registerUser } = require("./helpers");
const Notification = require("../models/Notification");

beforeAll(connect);
afterAll(disconnect);

describe("Connections", () => {
  test("full request lifecycle with notifications", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const sent = await a.agent.post("/api/v1/connections").send({ recipientId: b.user._id, message: "Let's swap skills" });
    expect(sent.status).toBe(201);
    expect(await Notification.countDocuments({ recipient: b.user._id, type: "connection_request" })).toBe(1);

    expect((await a.agent.get("/api/v1/connections?type=sent")).body.connections).toHaveLength(1);
    expect((await b.agent.get("/api/v1/connections?type=incoming")).body.connections).toHaveLength(1);

    // Only the recipient can accept.
    expect((await a.agent.patch(`/api/v1/connections/${sent.body.connection._id}/accept`)).status).toBe(404);
    expect((await b.agent.patch(`/api/v1/connections/${sent.body.connection._id}/accept`)).status).toBe(200);
    expect(await Notification.countDocuments({ recipient: a.user._id, type: "connection_accepted" })).toBe(1);

    const status = await a.agent.get(`/api/v1/connections/status/${b.user._id}`);
    expect(status.body.connection.status).toBe("accepted");
    expect((await b.agent.delete(`/api/v1/connections/${sent.body.connection._id}`)).status).toBe(200);
    expect((await a.agent.get("/api/v1/connections")).body.connections).toHaveLength(0);
  });

  test("prevents self, duplicate and reverse-duplicate requests", async () => {
    const a = await registerUser();
    const b = await registerUser();
    expect((await a.agent.post("/api/v1/connections").send({ recipientId: a.user._id })).status).toBe(400);
    expect((await a.agent.post("/api/v1/connections").send({ recipientId: b.user._id })).status).toBe(201);
    expect((await a.agent.post("/api/v1/connections").send({ recipientId: b.user._id })).status).toBe(409);
    expect((await b.agent.post("/api/v1/connections").send({ recipientId: a.user._id })).status).toBe(409);
  });

  test("sender can cancel, recipient can reject, and rejected pairs may retry", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const first = await a.agent.post("/api/v1/connections").send({ recipientId: b.user._id });
    expect((await b.agent.delete(`/api/v1/connections/${first.body.connection._id}`)).status).toBe(400);
    expect((await a.agent.delete(`/api/v1/connections/${first.body.connection._id}`)).status).toBe(200);
    const second = await a.agent.post("/api/v1/connections").send({ recipientId: b.user._id });
    expect((await b.agent.patch(`/api/v1/connections/${second.body.connection._id}/reject`)).status).toBe(200);
    expect((await a.agent.post("/api/v1/connections").send({ recipientId: b.user._id })).status).toBe(201);
  });

  test("notifications can be read individually and in bulk", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const c = await registerUser();
    await a.agent.post("/api/v1/connections").send({ recipientId: c.user._id });
    await b.agent.post("/api/v1/connections").send({ recipientId: c.user._id });
    const list = await c.agent.get("/api/v1/notifications");
    expect(list.body.unread).toBe(2);
    await c.agent.patch(`/api/v1/notifications/${list.body.notifications[0]._id}/read`);
    expect((await c.agent.get("/api/v1/notifications/unread-count")).body.unread).toBe(1);
    expect((await a.agent.patch(`/api/v1/notifications/${list.body.notifications[1]._id}/read`)).status).toBe(404);
    await c.agent.patch("/api/v1/notifications/read-all");
    expect((await c.agent.get("/api/v1/notifications/unread-count")).body.unread).toBe(0);
  });
});
