import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-thirty-two-characters-long";
process.env.MONGODB_URI = process.env.MONGODB_URI_MESSAGING_RATE_TEST || "mongodb://127.0.0.1:27017/skillswap_messaging_rate_test";
process.env.CLIENT_ORIGINS = "http://allowed.example";
process.env.MESSAGE_RATE_LIMIT_MAX = "3";
process.env.GENERAL_RATE_LIMIT_MAX = "300";

const [{ default: request }, { default: mongoose }, { default: app }, { default: connectDB }, { default: User }, { default: Conversation }, { default: Message }] = await Promise.all([
  import("supertest"), import("mongoose"), import("../src/app.js"), import("../src/config/db.js"), import("../src/models/User.js"), import("../src/models/Conversation.js"), import("../src/models/Message.js")
]);
let databaseAvailable = false;
try { await connectDB({ serverSelectionTimeoutMS: 2000 }); databaseAvailable = true; await mongoose.disconnect(); } catch { await mongoose.disconnect(); }
const databaseTest = (name, callback) => test(name, { skip: databaseAvailable ? false : "MongoDB is not reachable at MONGODB_URI_MESSAGING_RATE_TEST" }, callback);
let sequence = 0;
const body = (name) => ({ firstName: name, lastName: "Test", email: `${name}-${++sequence}@example.com`, password: "correct horse battery staple", university: "University of Tunis", city: "Tunis" });
before(async () => { if (databaseAvailable) { await connectDB({ serverSelectionTimeoutMS: 2000 }); await Promise.all([Conversation.init(), Message.init()]); } });
afterEach(async () => { if (databaseAvailable) await Promise.all([Message.deleteMany({}), Conversation.deleteMany({}), User.deleteMany({})]); });
after(async () => { await mongoose.disconnect(); });

databaseTest("limits the fourth message from one authenticated user", async () => {
  const a = (await request(app).post("/api/auth/register").set("X-Client-Platform", "mobile").send(body("a"))).body;
  const b = (await request(app).post("/api/auth/register").set("X-Client-Platform", "mobile").send(body("b"))).body;
  const conversation = (await request(app).post("/api/conversations").set("Authorization", `Bearer ${a.token}`).send({ participantId: b.user.id })).body.conversation;
  for (let index = 0; index < 3; index += 1) assert.equal((await request(app).post("/api/messages").set("Authorization", `Bearer ${a.token}`).send({ conversationId: conversation.id, content: String(index) })).status, 201);
  const limited = await request(app).post("/api/messages").set("Authorization", `Bearer ${a.token}`).send({ conversationId: conversation.id, content: "four" });
  assert.equal(limited.status, 429);
  assert.equal(limited.body.code, "RATE_LIMITED");
});
