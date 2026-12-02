import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-thirty-two-characters-long";
process.env.JWT_EXPIRES_IN = "7d";
process.env.MONGODB_URI = process.env.MONGODB_URI_EXCHANGES_TEST || "mongodb://127.0.0.1:27017/skillswap_exchanges_test";
process.env.CLIENT_ORIGINS = "http://allowed.example";
process.env.COOKIE_SAMESITE = "lax";
process.env.GENERAL_RATE_LIMIT_MAX = "300";
process.env.AUTH_RATE_LIMIT_MAX = "10";

const [{ default: request }, { default: bcrypt }, { default: jwt }, { default: mongoose }, { default: app }, { default: connectDB }, { default: User }, { default: Skill }, { default: Exchange }] = await Promise.all([
  import("supertest"), import("bcryptjs"), import("jsonwebtoken"), import("mongoose"), import("../src/app.js"), import("../src/config/db.js"), import("../src/models/User.js"), import("../src/models/Skill.js"), import("../src/models/Exchange.js")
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

const databaseTest = (name, callback) => test(name, { skip: databaseAvailable ? false : "MongoDB is not reachable at MONGODB_URI_EXCHANGES_TEST" }, callback);
const nextEmail = (prefix = "student") => `${prefix}-${++sequence}@example.com`;
const registration = (overrides = {}) => ({ firstName: "Ada", lastName: "Lovelace", email: nextEmail(), password, university: "University of Tunis", city: "Tunis", ...overrides });
const skillBody = (overrides = {}) => ({ name: "Python", title: "Python tutoring", category: "technology", type: "offered", level: "beginner", ...overrides });

async function register(overrides = {}) {
  const response = await request(app).post("/api/auth/register").set("X-Client-Platform", "mobile").send(registration(overrides));
  assert.equal(response.status, 201);
  return response.body;
}
async function addSkill(token, overrides = {}) {
  const response = await request(app).post("/api/skills").set("Authorization", `Bearer ${token}`).send(skillBody(overrides));
  assert.equal(response.status, 201);
  return response.body.skill;
}
async function exchange(token, targetSkillId, offeredSkillId, extras = {}) {
  return request(app).post("/api/exchanges").set("Authorization", `Bearer ${token}`).send({ targetSkillId, offeredSkillId, ...extras });
}
function tokenFor(user) {
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
}

before(async () => {
  if (databaseAvailable) {
    await connectDB({ serverSelectionTimeoutMS: 2000 });
    await Promise.all([User.init(), Skill.init(), Exchange.init()]);
  }
});
afterEach(async () => { if (databaseAvailable) await Promise.all([Exchange.deleteMany({}), Skill.deleteMany({}), User.deleteMany({})]); });
after(async () => { await mongoose.disconnect(); });

databaseTest("creates an exchange from snapshots, exposes roles, and supports both credentials", async () => {
  const a = await register();
  const b = await register({ firstName: "B" });
  const offered = await addSkill(a.token, { name: "Python", title: "Teach Python" });
  const target = await addSkill(b.token, { name: "Design", title: "Teach Design", category: "art_design" });
  const created = await exchange(a.token, target.id, offered.id, { message: "Hello", receiverId: a.user.id, status: "accepted" });
  assert.equal(created.status, 201);
  assert.equal(created.body.exchange.receiver.id, b.user.id);
  assert.deepEqual(created.body.exchange.offeredSkill, { id: offered.id, name: "Python", title: "Teach Python", category: "technology", level: "beginner", type: "offered" });
  assert.equal(created.body.exchange.targetSkill.type, "offered");
  assert.equal(created.body.exchange.myRole, "requester");
  assert.equal("email" in created.body.exchange.receiver, false);
  const received = await request(app).get("/api/exchanges").set("Authorization", `Bearer ${b.token}`);
  assert.equal(received.status, 200);
  assert.equal(received.body.exchanges[0].myRole, "receiver");
  const agent = request.agent(app);
  assert.equal((await agent.post("/api/auth/register").send(registration())).status, 201);
  assert.equal((await agent.get("/api/exchanges")).status, 200);
  assert.equal((await request(app).get("/api/exchanges")).status, 401);
});

databaseTest("validates wanted matching and creation rejections", async () => {
  const a = await register();
  const b = await register({ firstName: "B" });
  const ownOffered = await addSkill(a.token, { name: "Électronique", category: "sciences" });
  const ownWanted = await addSkill(a.token, { name: "Drawing", category: "art_design", type: "wanted" });
  const targetSameName = await addSkill(b.token, { name: "electronique", category: "technology", type: "wanted" });
  const targetCategory = await addSkill(b.token, { name: "Chemistry", category: "sciences", type: "wanted" });
  const unrelated = await addSkill(b.token, { name: "French", category: "languages", type: "wanted" });
  assert.equal((await exchange(a.token, targetSameName.id, ownOffered.id)).status, 201);
  assert.equal((await exchange(a.token, targetCategory.id, ownOffered.id)).status, 201);
  assert.equal((await exchange(a.token, unrelated.id, ownOffered.id)).body.code, "SKILL_MISMATCH");
  assert.equal((await exchange(a.token, ownWanted.id, ownOffered.id)).status, 400);
  assert.equal((await exchange(a.token, targetSameName.id, ownWanted.id)).status, 400);
  assert.equal((await exchange(a.token, targetSameName.id, "0123456789abcdef01234567")).status, 404);
  assert.equal((await exchange(a.token, "bad", ownOffered.id)).status, 400);
  assert.equal((await exchange(a.token, targetSameName.id, ownOffered.id, { message: "x".repeat(501) })).status, 400);
  const admin = await User.create({ firstName: "Admin", lastName: "User", email: nextEmail("admin"), password: await bcrypt.hash(password, 12), role: "admin" });
  assert.equal((await exchange(tokenFor(admin), targetSameName.id, ownOffered.id)).status, 403);
  await User.findByIdAndUpdate(b.user.id, { status: "suspended" });
  assert.equal((await exchange(a.token, targetSameName.id, ownOffered.id)).status, 404);
});

databaseTest("enforces duplicate active exchanges and atomic participant transitions", async () => {
  const a = await register();
  const b = await register({ firstName: "B" });
  const c = await register({ firstName: "C" });
  const offered = await addSkill(a.token);
  const target = await addSkill(b.token, { name: "Design", category: "art_design" });
  const first = await exchange(a.token, target.id, offered.id);
  assert.equal((await exchange(a.token, target.id, offered.id)).body.code, "DUPLICATE_EXCHANGE");
  const id = first.body.exchange.id;
  assert.equal((await request(app).put(`/api/exchanges/${id}`).set("Authorization", `Bearer ${a.token}`).send({ status: "accepted" })).status, 403);
  assert.equal((await request(app).put(`/api/exchanges/${id}`).set("Authorization", `Bearer ${c.token}`).send({ status: "rejected" })).status, 404);
  const rejected = await request(app).put(`/api/exchanges/${id}`).set("Authorization", `Bearer ${b.token}`).send({ status: "rejected" });
  assert.equal(rejected.status, 200);
  assert.ok(rejected.body.exchange.respondedAt);
  assert.equal((await exchange(a.token, target.id, offered.id)).status, 201);
  const active = (await request(app).get("/api/exchanges").query({ status: "pending" }).set("Authorization", `Bearer ${a.token}`)).body.exchanges[0];
  assert.equal((await request(app).put(`/api/exchanges/${active.id}`).set("Authorization", `Bearer ${b.token}`).send({ status: "cancelled" })).status, 403);
  assert.equal((await request(app).put(`/api/exchanges/${active.id}`).set("Authorization", `Bearer ${a.token}`).send({ status: "cancelled" })).status, 200);
  assert.equal((await exchange(a.token, target.id, offered.id)).status, 201);
});

databaseTest("completes accepted exchanges, lists directions and protects active skill references", async () => {
  const a = await register();
  const b = await register({ firstName: "B" });
  const c = await register({ firstName: "C" });
  const offered = await addSkill(a.token);
  const target = await addSkill(b.token, { name: "Design", category: "art_design" });
  const created = await exchange(a.token, target.id, offered.id);
  const id = created.body.exchange.id;
  assert.equal((await request(app).delete(`/api/skills/${offered.id}`).set("Authorization", `Bearer ${a.token}`)).body.code, "SKILL_IN_USE");
  assert.equal((await request(app).delete(`/api/skills/${target.id}`).set("Authorization", `Bearer ${b.token}`)).body.code, "SKILL_IN_USE");
  assert.equal((await request(app).put(`/api/exchanges/${id}/complete`).set("Authorization", `Bearer ${a.token}`)).body.code, "INVALID_TRANSITION");
  assert.equal((await request(app).put(`/api/exchanges/${id}`).set("Authorization", `Bearer ${b.token}`).send({ status: "accepted" })).status, 200);
  const complete = await request(app).put(`/api/exchanges/${id}/complete`).set("Authorization", `Bearer ${a.token}`);
  assert.equal(complete.status, 200);
  assert.ok(complete.body.exchange.completedAt);
  assert.equal((await request(app).put(`/api/exchanges/${id}/complete`).set("Authorization", `Bearer ${b.token}`)).body.code, "INVALID_TRANSITION");
  assert.equal((await request(app).delete(`/api/skills/${offered.id}`).set("Authorization", `Bearer ${a.token}`)).status, 204);
  assert.equal((await request(app).delete(`/api/skills/${target.id}`).set("Authorization", `Bearer ${b.token}`)).status, 204);
  const sent = await request(app).get("/api/exchanges").query({ direction: "sent", status: "completed", limit: 1 }).set("Authorization", `Bearer ${a.token}`);
  assert.deepEqual(sent.body.pagination, { page: 1, limit: 1, total: 1, pages: 1 });
  assert.equal(sent.body.exchanges[0].offeredSkill.name, "Python");
  assert.equal((await request(app).get("/api/exchanges").set("Authorization", `Bearer ${c.token}`)).body.exchanges.length, 0);
});
