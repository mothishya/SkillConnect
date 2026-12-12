const { connect, disconnect, registerUser, addSkill } = require("./helpers");
const LearningSession = require("../models/LearningSession");
const User = require("../models/User");

beforeAll(connect);
afterAll(disconnect);

const inHours = (h) => new Date(Date.now() + h * 3600000).toISOString();

describe("Learning sessions and reviews", () => {
  let mentor, learner, outsider, skillId;
  beforeAll(async () => {
    mentor = await registerUser({ name: "Mentor" });
    learner = await registerUser({ name: "Learner" });
    outsider = await registerUser({ name: "Outsider" });
    skillId = String((await addSkill(mentor.agent, "Node.js")).skill._id);
  });

  test("validates booking rules", async () => {
    const base = { mentorId: mentor.user._id, skillId, durationMinutes: 60, timezone: "Asia/Kolkata" };
    expect((await learner.agent.post("/api/v1/sessions").send({ ...base, scheduledAt: inHours(-2) })).status).toBe(400);
    expect((await learner.agent.post("/api/v1/sessions").send({ ...base, scheduledAt: "not-a-date" })).status).toBe(400);
    expect((await mentor.agent.post("/api/v1/sessions").send({ ...base, scheduledAt: inHours(24) })).status).toBe(400);
    const otherSkill = String((await addSkill(outsider.agent, "Rust")).skill._id);
    expect((await learner.agent.post("/api/v1/sessions").send({ ...base, skillId: otherSkill, scheduledAt: inHours(24) })).status).toBe(400);
  });

  test("books, prevents overlaps, accepts, completes and reviews", async () => {
    const booking = { mentorId: mentor.user._id, skillId, scheduledAt: inHours(48), durationMinutes: 60, timezone: "Asia/Kolkata", description: "Express basics" };
    const created = await learner.agent.post("/api/v1/sessions").send(booking);
    expect(created.status).toBe(201);
    const id = created.body.session._id;

    // Overlapping booking for the same mentor is rejected.
    const clash = await outsider.agent.post("/api/v1/sessions").send({ ...booking, scheduledAt: new Date(Date.parse(booking.scheduledAt) + 30 * 60000).toISOString() });
    expect(clash.status).toBe(409);

    expect((await learner.agent.patch(`/api/v1/sessions/${id}/accept`).send({})).status).toBe(404);
    expect((await outsider.agent.patch(`/api/v1/sessions/${id}/cancel`).send({})).status).toBe(404);
    const accepted = await mentor.agent.patch(`/api/v1/sessions/${id}/accept`).send({ meetingLink: "https://meet.google.com/abc-defg-hij" });
    expect(accepted.status).toBe(200);
    expect((await learner.agent.get("/api/v1/sessions?scope=upcoming")).body.sessions).toHaveLength(1);

    // Cannot complete or review before the session happens.
    expect((await learner.agent.patch(`/api/v1/sessions/${id}/complete`)).status).toBe(400);
    expect((await learner.agent.post("/api/v1/reviews").send({ sessionId: id, rating: 5 })).status).toBe(400);

    // Simulate time passing.
    await LearningSession.updateOne({ _id: id }, { scheduledAt: new Date(Date.now() - 3600000) });
    expect((await learner.agent.patch(`/api/v1/sessions/${id}/complete`)).status).toBe(200);

    expect((await outsider.agent.post("/api/v1/reviews").send({ sessionId: id, rating: 5 })).status).toBe(403);
    expect((await learner.agent.post("/api/v1/reviews").send({ sessionId: id, rating: 6 })).status).toBe(400);
    expect((await learner.agent.post("/api/v1/reviews").send({ sessionId: id, rating: 4, comment: "Great!" })).status).toBe(201);
    expect((await learner.agent.post("/api/v1/reviews").send({ sessionId: id, rating: 5 })).status).toBe(409);

    const updated = await User.findById(mentor.user._id).lean();
    expect(updated.ratingAverage).toBe(4);
    expect(updated.ratingCount).toBe(1);
    expect((await learner.agent.get("/api/v1/reviews/mine")).body.reviewed).toContain(id);
  });

  test("reschedules (back to pending for the mentor) and cancels", async () => {
    const created = await learner.agent.post("/api/v1/sessions").send({ mentorId: mentor.user._id, skillId, scheduledAt: inHours(100), durationMinutes: 30 });
    const id = created.body.session._id;
    await mentor.agent.patch(`/api/v1/sessions/${id}/accept`).send({});
    const moved = await learner.agent.patch(`/api/v1/sessions/${id}/reschedule`).send({ scheduledAt: inHours(120) });
    expect(moved.status).toBe(200);
    expect(moved.body.session.status).toBe("pending");
    expect((await learner.agent.patch(`/api/v1/sessions/${id}/cancel`).send({ reason: "Exams" })).status).toBe(200);
    expect((await learner.agent.patch(`/api/v1/sessions/${id}/cancel`).send({})).status).toBe(400);
  });

  test("sends reminders once for sessions starting within the hour", async () => {
    const { sendDueReminders } = require("../controllers/sessionController");
    await LearningSession.create({ mentor: mentor.user._id, learner: learner.user._id, requestedBy: learner.user._id, skill: skillId, scheduledAt: new Date(Date.now() + 30 * 60000), status: "accepted" });
    expect(await sendDueReminders()).toBe(1);
    expect(await sendDueReminders()).toBe(0);
  });
});
