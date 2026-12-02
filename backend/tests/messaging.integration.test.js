import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-thirty-two-characters-long";
process.env.JWT_EXPIRES_IN = "7d";
process.env.MONGODB_URI = process.env.MONGODB_URI_MESSAGING_TEST || "mongodb://127.0.0.1:27017/skillswap_messaging_test";
process.env.CLIENT_ORIGINS = "http://allowed.example";
process.env.COOKIE_SAMESITE = "lax";
process.env.GENERAL_RATE_LIMIT_MAX = "300";
process.env.MESSAGE_RATE_LIMIT_MAX = "30";

const [{ default: request }, { default: bcrypt }, { default: jwt }, { default: mongoose }, { default: app }, { default: connectDB }, { default: User }, { default: Conversation }, { default: Message }] = await Promise.all([
  import("supertest"), import("bcryptjs"), import("jsonwebtoken"), import("mongoose"), import("../src/app.js"), import("../src/config/db.js"), import("../src/models/User.js"), import("../src/models/Conversation.js"), import("../src/models/Message.js")
]);

const password = "correct horse battery staple";
let sequence = 0;
let databaseAvailable = false;
try {
  await connectDB({ serverSelectionTimeoutMS: 2000 });
  databaseAvailable = true;
  await mongoose.disconnect();
} catch {
  await mongoose.disconnect();
}
const databaseTest = (name, callback) => test(name, { skip: databaseAvailable ? false : "MongoDB is not reachable at MONGODB_URI_MESSAGING_TEST" }, callback);
const nextEmail = (prefix = "student") => `${prefix}-${++sequence}@example.com`;
const registration = (overrides = {}) => ({ firstName: "Ada", lastName: "Lovelace", email: nextEmail(), password, university: "University of Tunis", city: "Tunis", ...overrides });
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

async function register(overrides = {}) {
  const response = await request(app).post("/api/auth/register").set("X-Client-Platform", "mobile").send(registration(overrides));
  assert.equal(response.status, 201);
  return response.body;
}
function tokenFor(user) {
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
}
async function createConversation(token, participantId) {
  return request(app).post("/api/conversations").set(bearer(token)).send({ participantId });
}
async function createStudent(name) {
  return register({ firstName: name });
}

before(async () => {
  if (databaseAvailable) {
    await connectDB({ serverSelectionTimeoutMS: 2000 });
    await Promise.all([Conversation.init(), Message.init()]);
  }
});
afterEach(async () => { if (databaseAvailable) await Promise.all([Message.deleteMany({}), Conversation.deleteMany({}), User.deleteMany({})]); });
after(async () => { await mongoose.disconnect(); });

databaseTest("creates one conversation in either direction, including a creation race", async () => {
  const a = await createStudent("A");
  const b = await createStudent("B");
  const first = await createConversation(a.token, b.user.id);
  assert.equal(first.status, 201);
  assert.equal((await createConversation(a.token, b.user.id)).status, 200);
  const reverse = await createConversation(b.token, a.user.id);
  assert.equal(reverse.status, 200);
  assert.equal(reverse.body.conversation.id, first.body.conversation.id);
  const c = await createStudent("C");
  const d = await createStudent("D");
  const parallel = await Promise.all([createConversation(c.token, d.user.id), createConversation(d.token, c.user.id)]);
  assert.deepEqual(parallel.map((response) => response.status).sort(), [200, 201]);
  assert.equal(await Conversation.countDocuments({}), 2);
});

databaseTest("rejects invalid callers and participants, and accepts cookie and bearer credentials", async () => {
  const a = await createStudent("A");
  const b = await createStudent("B");
  assert.equal((await createConversation(a.token, a.user.id)).status, 400);
  assert.equal((await createConversation(a.token, "0123456789abcdef01234567")).status, 404);
  assert.equal((await createConversation(a.token, "bad")).status, 400);
  await User.findByIdAndUpdate(b.user.id, { status: "suspended" });
  assert.equal((await createConversation(a.token, b.user.id)).status, 404);
  const admin = await User.create({ firstName: "Admin", lastName: "User", email: nextEmail("admin"), password: await bcrypt.hash(password, 12), role: "admin" });
  assert.equal((await createConversation(a.token, admin.id)).status, 404);
  const adminToken = tokenFor(admin);
  assert.equal((await request(app).get("/api/conversations").set(bearer(adminToken))).status, 403);
  const active = await createStudent("Active");
  const activeConversation = (await createConversation(a.token, active.user.id)).body.conversation;
  assert.equal((await request(app).post("/api/messages").set(bearer(adminToken)).send({ conversationId: activeConversation.id, content: "x" })).status, 403);
  assert.equal((await request(app).get(`/api/messages/${activeConversation.id}`).set(bearer(adminToken))).status, 403);
  assert.equal((await request(app).put(`/api/conversations/${activeConversation.id}/read`).set(bearer(adminToken))).status, 403);
  const agent = request.agent(app);
  const cookieUser = (await agent.post("/api/auth/register").send(registration())).body.user;
  assert.equal((await agent.get("/api/conversations")).status, 200);
  const cookieConversation = await agent.post("/api/conversations").send({ participantId: a.user.id });
  assert.equal(cookieConversation.status, 201);
  assert.equal((await agent.post("/api/messages").send({ conversationId: cookieConversation.body.conversation.id, content: "cookie" })).status, 201);
  assert.ok(cookieUser.id);
  assert.equal((await request(app).get("/api/conversations")).status, 401);
});

databaseTest("sends, pages, lists, reads, and hides messages with suspended participants", async () => {
  const a = await createStudent("A");
  const b = await createStudent("B");
  const c = await createStudent("C");
  const conversation = (await createConversation(a.token, b.user.id)).body.conversation;
  const otherConversation = (await createConversation(a.token, c.user.id)).body.conversation;
  const rejected = await request(app).post("/api/messages").set(bearer(c.token)).send({ conversationId: conversation.id, content: "no" });
  assert.equal(rejected.status, 404);
  assert.equal((await request(app).get(`/api/messages/${conversation.id}`).set(bearer(c.token))).status, 404);
  assert.equal((await request(app).put(`/api/conversations/${conversation.id}/read`).set(bearer(c.token))).status, 404);
  for (let index = 1; index <= 5; index += 1) {
    const sent = await request(app).post("/api/messages").set(bearer(a.token)).send({ conversationId: conversation.id, content: `  message ${index}  `, senderId: c.user.id, readAt: new Date() });
    assert.equal(sent.status, 201);
    assert.equal(sent.body.message.content, `message ${index}`);
    assert.deepEqual(Object.keys(sent.body.message).sort(), ["content", "conversationId", "createdAt", "id", "readAt", "senderId"]);
  }
  assert.equal((await request(app).post("/api/messages").set(bearer(a.token)).send({ conversationId: conversation.id, content: "   " })).status, 400);
  assert.equal((await request(app).post("/api/messages").set(bearer(a.token)).send({ conversationId: conversation.id, content: "x".repeat(2001) })).status, 400);
  const firstPage = await request(app).get(`/api/messages/${conversation.id}`).query({ limit: 2 }).set(bearer(b.token));
  assert.equal(firstPage.status, 200);
  assert.equal(firstPage.body.hasMore, true);
  assert.deepEqual(firstPage.body.messages.map((message) => message.content), ["message 4", "message 5"]);
  const secondPage = await request(app).get(`/api/messages/${conversation.id}`).query({ limit: 2, before: firstPage.body.messages[0].id }).set(bearer(b.token));
  assert.deepEqual(secondPage.body.messages.map((message) => message.content), ["message 2", "message 3"]);
  assert.equal(new Set([...firstPage.body.messages, ...secondPage.body.messages].map((message) => message.id)).size, 4);
  const listed = await request(app).get("/api/conversations").query({ limit: 1 }).set(bearer(a.token));
  assert.deepEqual(listed.body.pagination, { page: 1, limit: 1, total: 2, pages: 2 });
  assert.equal(listed.body.conversations[0].id, conversation.id);
  assert.equal("email" in listed.body.conversations[0].otherUser, false);
  const unread = await request(app).get("/api/conversations").set(bearer(b.token));
  assert.equal(unread.body.conversations.find((item) => item.id === conversation.id).unreadCount, 5);
  assert.equal((await request(app).put(`/api/conversations/${conversation.id}/read`).set(bearer(b.token))).status, 204);
  assert.equal((await Message.countDocuments({ conversationId: conversation.id, senderId: a.user.id, readAt: null })), 0);
  assert.equal((await Message.countDocuments({ conversationId: conversation.id, senderId: b.user.id })), 0);
  const updated = await Conversation.findById(conversation.id);
  assert.equal(updated.lastMessage.content, "message 5");
  assert.equal("password" in (await request(app).get("/api/conversations").set(bearer(a.token))).body.conversations[0].otherUser, false);
  await User.findByIdAndUpdate(b.user.id, { status: "suspended" });
  assert.equal((await request(app).get("/api/conversations").set(bearer(a.token))).body.conversations.some((item) => item.id === conversation.id), false);
  assert.equal((await request(app).get(`/api/messages/${conversation.id}`).set(bearer(a.token))).status, 404);
  assert.equal((await request(app).post("/api/messages").set(bearer(a.token)).send({ conversationId: conversation.id, content: "hidden" })).status, 404);
  await User.findByIdAndUpdate(b.user.id, { status: "active" });
  assert.equal((await request(app).get(`/api/messages/${conversation.id}`).set(bearer(a.token))).status, 200);
  assert.ok(otherConversation.id);
});
