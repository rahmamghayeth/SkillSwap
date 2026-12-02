import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-thirty-two-characters-long";
process.env.JWT_EXPIRES_IN = "7d";
process.env.MONGODB_URI = process.env.MONGODB_URI_MATCHING_TEST || "mongodb://127.0.0.1:27017/skillswap_matching_test";
process.env.CLIENT_ORIGINS = "http://allowed.example";
process.env.COOKIE_SAMESITE = "lax";
process.env.GENERAL_RATE_LIMIT_MAX = "300";
process.env.AUTH_RATE_LIMIT_MAX = "10";

const [{ default: request }, { default: bcrypt }, { default: jwt }, { default: mongoose }, { default: app }, { default: connectDB }, { default: User }, { default: Skill }] = await Promise.all([
  import("supertest"), import("bcryptjs"), import("jsonwebtoken"), import("mongoose"), import("../src/app.js"), import("../src/config/db.js"), import("../src/models/User.js"), import("../src/models/Skill.js")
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

const databaseTest = (name, callback) => test(name, { skip: databaseAvailable ? false : "MongoDB is not reachable at MONGODB_URI_MATCHING_TEST" }, callback);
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

function tokenFor(user) {
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
}

before(async () => {
  if (databaseAvailable) {
    await connectDB({ serverSelectionTimeoutMS: 2000 });
    await Promise.all([User.init(), Skill.init()]);
  }
});
afterEach(async () => { if (databaseAvailable) await Promise.all([Skill.deleteMany({}), User.deleteMany({})]); });
after(async () => { await mongoose.disconnect(); });

databaseTest("matching returns a mutual strong match with the expected skills and score", async () => {
  const a = await register();
  const b = await register();
  const python = await addSkill(a.token, { name: "Python", title: "Python tutoring", type: "offered" });
  await addSkill(a.token, { name: "Design", title: "Design wanted", category: "art_design", type: "wanted" });
  await addSkill(b.token, { name: "Design", title: "Design mentoring", category: "art_design", type: "offered" });
  await addSkill(b.token, { name: "Python", title: "Python wanted", type: "wanted" });
  const response = await request(app).get("/api/matching").set("Authorization", `Bearer ${a.token}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.matches.length, 1);
  assert.equal(response.body.matches[0].user.id, b.user.id);
  assert.equal(response.body.matches[0].matchType, "mutual");
  assert.equal(response.body.matches[0].score, 6);
  assert.equal(response.body.matches[0].canTeachYou[0].name, "Design");
  assert.equal(response.body.matches[0].wantsFromYou[0].id, python.id);
});

databaseTest("matching normalizes accents and chooses one best match per skill", async () => {
  const a = await register();
  const strong = await register({ firstName: "Strong" });
  const weak = await register({ firstName: "Weak" });
  await addSkill(a.token, { name: "Électronique", title: "Electronics wanted", category: "sciences", type: "wanted" });
  const matched = await addSkill(strong.token, { name: "electronique", title: "Electronics help", category: "sciences" });
  await addSkill(strong.token, { name: "Circuits", title: "Circuit help", category: "sciences" });
  await addSkill(weak.token, { name: "Biology", title: "Biology help", category: "sciences" });
  const response = await request(app).get("/api/matching").set("Authorization", `Bearer ${a.token}`);
  const strongMatch = response.body.matches.find((match) => match.user.id === strong.user.id);
  const weakMatch = response.body.matches.find((match) => match.user.id === weak.user.id);

  assert.equal(strongMatch.score, 3);
  assert.deepEqual(strongMatch.canTeachYou.map((skill) => skill.id), [matched.id]);
  assert.equal(weakMatch.score, 1);
});

databaseTest("matching filters one-way candidates, orders mutual first, paginates, and excludes ineligible users", async () => {
  const a = await register();
  const mutual = await register({ firstName: "Mutual" });
  const oneWay = await register({ firstName: "One" });
  const suspended = await register({ firstName: "Suspended" });
  const admin = await User.create({ firstName: "Admin", lastName: "User", email: nextEmail("admin"), password: await bcrypt.hash(password, 12), role: "admin", status: "active" });
  await addSkill(a.token, { name: "Python", type: "offered" });
  await addSkill(a.token, { name: "Design", category: "art_design", type: "wanted" });
  await addSkill(mutual.token, { name: "Design", category: "art_design", type: "offered" });
  await addSkill(mutual.token, { name: "Python", type: "wanted" });
  await addSkill(oneWay.token, { name: "Design", category: "art_design", type: "offered" });
  await addSkill(suspended.token, { name: "Design", category: "art_design", type: "offered" });
  await addSkill(tokenFor(admin), { name: "Design", category: "art_design", type: "offered" });
  await User.findByIdAndUpdate(suspended.user.id, { status: "suspended" });
  const all = await request(app).get("/api/matching").set("Authorization", `Bearer ${a.token}`);
  const onlyMutual = await request(app).get("/api/matching").query({ mutualOnly: "true", limit: 1 }).set("Authorization", `Bearer ${a.token}`);

  assert.deepEqual(all.body.matches.map((match) => match.user.id), [mutual.user.id, oneWay.user.id]);
  assert.equal(all.body.matches[1].wantsFromYou.length, 0);
  assert.equal(onlyMutual.body.pagination.total, 1);
  assert.deepEqual(onlyMutual.body.pagination, { page: 1, limit: 1, total: 1, pages: 1 });
  await User.findByIdAndUpdate(mutual.user.id, { status: "suspended" });
  const afterSuspension = await request(app).get("/api/matching").set("Authorization", `Bearer ${a.token}`);
  assert.deepEqual(afterSuspension.body.matches.map((match) => match.user.id), [oneWay.user.id]);
});

databaseTest("matching handles empty skills, both auth methods, and invalid queries", async () => {
  const agent = request.agent(app);
  const web = await agent.post("/api/auth/register").send(registration());
  const mobile = await register();
  const empty = await request(app).get("/api/matching").set("Authorization", `Bearer ${mobile.token}`);
  const cookie = await agent.get("/api/matching");
  const bearer = await request(app).get("/api/matching").set("Authorization", `Bearer ${mobile.token}`);
  const anonymous = await request(app).get("/api/matching");
  const invalid = await request(app).get("/api/matching").query({ page: 0, limit: 1000, mutualOnly: "maybe" }).set("Authorization", `Bearer ${mobile.token}`);

  assert.equal(web.status, 201);
  assert.deepEqual(empty.body, { matches: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } });
  assert.equal(cookie.status, 200);
  assert.equal(bearer.status, 200);
  assert.equal(anonymous.status, 401);
  assert.equal(invalid.status, 400);
});
