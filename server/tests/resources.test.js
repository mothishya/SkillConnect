const { connect, disconnect, registerUser, category, connectUsers } = require("./helpers");

beforeAll(connect);
afterAll(disconnect);

describe("Learning resources", () => {
  test("shares links with visibility rules and ownership checks", async () => {
    const owner = await registerUser();
    const friend = await registerUser();
    const stranger = await registerUser();
    await connectUsers(owner, friend);
    const cat = await category("Database Management");
    const base = { categoryId: String(cat._id), kind: "link" };

    const pub = await owner.agent.post("/api/v1/resources").send({ ...base, title: "SQL joins", url: "https://example.com/sql" });
    expect(pub.status).toBe(201);
    const friendsOnly = await owner.agent.post("/api/v1/resources").send({ ...base, title: "My notes", url: "https://example.com/notes", visibility: "connections" });
    expect((await owner.agent.post("/api/v1/resources").send({ ...base, title: "No url" })).status).toBe(400);

    expect((await stranger.agent.get("/api/v1/resources")).body.resources.map((r) => r.title)).toEqual(["SQL joins"]);
    expect((await friend.agent.get("/api/v1/resources")).body.resources).toHaveLength(2);
    expect((await stranger.agent.get(`/api/v1/resources/${friendsOnly.body.resource._id}/open`)).status).toBe(404);
    expect((await friend.agent.get(`/api/v1/resources/${friendsOnly.body.resource._id}/open`)).body.url).toBe("https://example.com/notes");

    expect((await stranger.agent.delete(`/api/v1/resources/${pub.body.resource._id}`)).status).toBe(403);
    expect((await owner.agent.delete(`/api/v1/resources/${pub.body.resource._id}`)).status).toBe(200);
  });

  test("file uploads require Cloudinary configuration", async () => {
    const owner = await registerUser();
    const cat = await category();
    const res = await owner.agent
      .post("/api/v1/resources")
      .field("title", "Notes PDF")
      .field("categoryId", String(cat._id))
      .field("kind", "file")
      .attach("file", Buffer.from("%PDF-1.4"), { filename: "notes.pdf", contentType: "application/pdf" });
    expect(res.status).toBe(503);
  });
});
