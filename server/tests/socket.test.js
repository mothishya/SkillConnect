const http = require("http");
const { io: ioClient } = require("socket.io-client");
const { app, request, connect, disconnect, registerUser, connectUsers } = require("./helpers");
const { initSocket } = require("../sockets");

let server;
let url;
beforeAll(async () => {
  await connect();
  server = http.createServer(app);
  initSocket(server);
  await new Promise((r) => server.listen(0, r));
  url = `http://127.0.0.1:${server.address().port}`;
});
afterAll(async () => {
  await new Promise((r) => server.close(r));
  await disconnect();
});

const open = (token) =>
  new Promise((resolve, reject) => {
    const s = ioClient(url, { auth: token ? { token } : {}, transports: ["websocket"], forceNew: true });
    s.on("connect", () => resolve(s));
    s.on("connect_error", (e) => reject(e));
  });
const next = (s, event) => new Promise((r) => s.once(event, r));

describe("Real-time (Socket.IO)", () => {
  test("rejects anonymous sockets and REST use of socket tokens", async () => {
    await expect(open()).rejects.toThrow("unauthorized");
    const a = await registerUser();
    const { token } = (await a.agent.get("/api/v1/auth/socket-token")).body;
    const rest = await request(app).get("/api/v1/auth/me").set("Cookie", `token=${token}`);
    expect(rest.status).toBe(401);
  });

  test("delivers messages, typing, read receipts and notifications in real time", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const sockB = await open((await b.agent.get("/api/v1/auth/socket-token")).body.token);
    const sockA = await open((await a.agent.get("/api/v1/auth/socket-token")).body.token);

    // Connection request → live notification for B.
    const notified = next(sockB, "notification:new");
    await connectUsers(a, b);
    expect((await notified).type).toBe("connection_request");

    const convo = (await a.agent.post("/api/v1/conversations").send({ userId: b.user._id })).body.conversation;

    const typing = next(sockB, "typing");
    sockA.emit("typing", { conversationId: convo._id, isTyping: true });
    expect(await typing).toMatchObject({ conversationId: convo._id, isTyping: true });

    const incoming = next(sockB, "message:new");
    await a.agent.post(`/api/v1/conversations/${convo._id}/messages`).send({ text: "Hello in real time" });
    expect((await incoming).message.text).toBe("Hello in real time");

    const receipt = next(sockA, "message:read");
    await b.agent.patch(`/api/v1/conversations/${convo._id}/read`);
    expect((await receipt).readerId).toBe(b.user._id);

    sockA.close();
    sockB.close();
  });
});
