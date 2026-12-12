const { connect, disconnect, registerUser, connectUsers } = require("./helpers");

beforeAll(connect);
afterAll(disconnect);

describe("Chat authorization", () => {
  test("only connected students can open a conversation", async () => {
    const a = await registerUser();
    const b = await registerUser();
    expect((await a.agent.post("/api/v1/conversations").send({ userId: b.user._id })).status).toBe(403);
    await connectUsers(a, b);
    const res = await a.agent.post("/api/v1/conversations").send({ userId: b.user._id });
    expect(res.status).toBe(200);
    // Opening again returns the same conversation.
    const again = await b.agent.post("/api/v1/conversations").send({ userId: a.user._id });
    expect(again.body.conversation._id).toBe(res.body.conversation._id);
  });

  test("participants exchange messages; outsiders are blocked", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const outsider = await registerUser();
    await connectUsers(a, b);
    const convo = (await a.agent.post("/api/v1/conversations").send({ userId: b.user._id })).body.conversation;

    expect((await a.agent.post(`/api/v1/conversations/${convo._id}/messages`).send({ text: "Hi!" })).status).toBe(201);
    expect((await a.agent.post(`/api/v1/conversations/${convo._id}/messages`).send({ text: "   " })).status).toBe(400);

    const list = await b.agent.get("/api/v1/conversations");
    expect(list.body.conversations[0].unread).toBe(1);
    const history = await b.agent.get(`/api/v1/conversations/${convo._id}/messages`);
    expect(history.body.messages[0].text).toBe("Hi!");
    await b.agent.patch(`/api/v1/conversations/${convo._id}/read`);
    expect((await b.agent.get("/api/v1/conversations")).body.totalUnread).toBe(0);

    expect((await outsider.agent.get(`/api/v1/conversations/${convo._id}/messages`)).status).toBe(404);
    expect((await outsider.agent.post(`/api/v1/conversations/${convo._id}/messages`).send({ text: "hey" })).status).toBe(404);
  });

  test("messaging stops after the connection is removed", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const connectionId = await connectUsers(a, b);
    const convo = (await a.agent.post("/api/v1/conversations").send({ userId: b.user._id })).body.conversation;
    await a.agent.delete(`/api/v1/connections/${connectionId}`);
    expect((await a.agent.post(`/api/v1/conversations/${convo._id}/messages`).send({ text: "still there?" })).status).toBe(403);
  });
});
