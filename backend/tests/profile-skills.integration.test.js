import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-thirty-two-characters-long";
process.env.JWT_EXPIRES_IN = "7d";
process.env.MONGODB_URI = process.env.MONGODB_URI_PROFILE_SKILLS_TEST || "mongodb://127.0.0.1:27017/skillswap_profile_skills_test";
process.env.CLIENT_ORIGINS = "http://allowed.example";
process.env.COOKIE_SAMESITE = "lax";
process.env.GENERAL_RATE_LIMIT_MAX = "300";
process.env.AUTH_RATE_LIMIT_MAX = "10";

const [{ default: request }, { default: bcrypt }, { default: jwt }, { default: mongoose }, { default: app }, { default: connectDB }, { default: User }, { default: Skill }] = await Promise.all([
  import("supertest"),
  import("bcryptjs"),
  import("jsonwebtoken"),
  import("mongoose"),
  import("../src/app.js"),
  import("../src/config/db.js"),
  import("../src/models/User.js"),
  import("../src/models/Skill.js")
]);

const password = "correct horse battery staple";
const categories = ["technology", "music", "languages", "art_design", "sports", "cooking", "sciences", "literature", "other"];
let sequence = 0;
let databaseAvailable = false;

try {
  await connectDB({ serverSelectionTimeoutMS: 2000 });
  databaseAvailable = true;
  await mongoose.disconnect();
} catch {
  await mongoose.disconnect();
}

const databaseTest = (name, callback) => test(name, {
  skip: databaseAvailable ? false : "MongoDB is not reachable at MONGODB_URI_PROFILE_SKILLS_TEST"
}, callback);

function nextEmail(prefix = "student") {
  sequence += 1;
  return `${prefix}-${sequence}@example.com`;
}

function registration(overrides = {}) {
  return {
    firstName: "Ada",
    lastName: "Lovelace",
    email: nextEmail(),
    password,
    university: "University of Tunis",
    city: "Tunis",
    ...overrides
  };
}

function skillBody(overrides = {}) {
  return {
    name: "JavaScript",
    title: "JavaScript tutoring",
    description: "Friendly lessons for beginners",
    category: "technology",
    type: "offered",
    level: "beginner",
    exchangeInReturn: "French conversation",
    availability: { days: ["monday"], timeSlot: "evening" },
    ...overrides
  };
}

async function mobileRegister(overrides = {}) {
  const response = await request(app)
    .post("/api/auth/register")
    .set("X-Client-Platform", "mobile")
    .send(registration(overrides));
  assert.equal(response.status, 201);
  return response;
}

async function createAdmin() {
  return User.create({
    firstName: "Admin",
    lastName: "User",
    email: nextEmail("admin"),
    password: await bcrypt.hash(password, 12),
    role: "admin",
    status: "active"
  });
}

function tokenFor(user) {
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
}

function createSkill(token, body = {}) {
  return request(app).post("/api/skills").set("Authorization", `Bearer ${token}`).send(skillBody(body));
}

before(async () => {
  if (databaseAvailable) {
    await connectDB({ serverSelectionTimeoutMS: 2000 });
    await Promise.all([User.init(), Skill.init()]);
  }
});

afterEach(async () => {
  if (databaseAvailable) {
    await Skill.deleteMany({});
    await User.deleteMany({});
  }
});

after(async () => {
  await mongoose.disconnect();
});

databaseTest("GET and PUT /users/me update profile fields only and validate profile pictures", async () => {
  const registered = await mobileRegister();
  const before = await request(app).get("/api/users/me").set("Authorization", `Bearer ${registered.body.token}`);
  const updated = await request(app)
    .put("/api/users/me")
    .set("Authorization", `Bearer ${registered.body.token}`)
    .send({
      firstName: "Grace",
      bio: "Compiler pioneer",
      university: "Yale",
      city: "New Haven",
      profilePicture: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Jd0YAAAAASUVORK5CYII=",
      email: "changed@example.com",
      role: "admin",
      status: "suspended"
    });
  const invalidPicture = await request(app)
    .put("/api/users/me")
    .set("Authorization", `Bearer ${registered.body.token}`)
    .send({ profilePicture: "http://example.com/grace.png" });

  assert.equal(before.status, 200);
  assert.equal(before.body.user.id, registered.body.user.id);
  assert.equal(updated.status, 200);
  assert.equal(updated.body.user.firstName, "Grace");
  assert.equal(updated.body.user.bio, "Compiler pioneer");
  assert.equal(updated.body.user.role, "student");
  assert.equal(updated.body.user.status, "active");
  assert.equal(updated.body.user.email, registered.body.user.email);
  assert.match(updated.body.user.profilePicture, /^data:image\/png;base64,/);
  assert.equal(invalidPicture.status, 400);
  assert.equal(invalidPicture.body.code, "VALIDATION_ERROR");
});

databaseTest("GET /users/me/dashboard returns the student dashboard contract", async () => {
  const registered = await mobileRegister();
  const response = await request(app)
    .get("/api/users/me/dashboard")
    .set("Authorization", `Bearer ${registered.body.token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.stats, {
    activeSkills: 0,
    conversations: 0,
    unreadMessages: 0,
    completedExchanges: 0,
    pendingReceived: 0
  });
  assert.deepEqual(response.body.recentRequests, []);
});

databaseTest("GET /users/:id exposes PublicUser, validates ids, and protects suspended profiles", async () => {
  const owner = await mobileRegister({ firstName: "Public", lastName: "Student" });
  const student = await mobileRegister();
  const admin = await createAdmin();
  const publicProfile = await request(app)
    .get(`/api/users/${owner.body.user.id}`)
    .set("Authorization", `Bearer ${student.body.token}`);
  const invalid = await request(app).get("/api/users/not-an-object-id").set("Authorization", `Bearer ${student.body.token}`);
  await User.findByIdAndUpdate(owner.body.user.id, { status: "suspended" });
  const hidden = await request(app)
    .get(`/api/users/${owner.body.user.id}`)
    .set("Authorization", `Bearer ${student.body.token}`);
  const adminView = await request(app)
    .get(`/api/users/${owner.body.user.id}`)
    .set("Authorization", `Bearer ${tokenFor(admin)}`);

  assert.equal(publicProfile.status, 200);
  assert.equal("email" in publicProfile.body.user, false);
  assert.deepEqual(publicProfile.body.user.rating, { average: 0, count: 0 });
  assert.equal(invalid.status, 400);
  assert.equal(hidden.status, 404);
  assert.equal(adminView.status, 200);
});

databaseTest("skills use the authenticated owner and reject normalized duplicate names", async () => {
  const owner = await mobileRegister();
  const attacker = await mobileRegister();
  const first = await createSkill(owner.body.token, { name: "Électronique", userId: attacker.body.user.id });
  const duplicate = await createSkill(owner.body.token, { name: "electronique" });
  const otherType = await createSkill(owner.body.token, { name: "electronique", type: "wanted" });

  assert.equal(first.status, 201);
  assert.equal(first.body.skill.userId, owner.body.user.id);
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.code, "DUPLICATE_SKILL");
  assert.equal(otherType.status, 201);
});

databaseTest("skill validation rejects invalid listing fields", async () => {
  const owner = await mobileRegister();
  const invalidCategory = await createSkill(owner.body.token, { category: "programming" });
  const invalidLevel = await createSkill(owner.body.token, { level: "master" });
  const invalidDay = await createSkill(owner.body.token, { availability: { days: ["funday"], timeSlot: "morning" } });

  for (const response of [invalidCategory, invalidLevel, invalidDay]) {
    assert.equal(response.status, 400);
    assert.equal(response.body.code, "VALIDATION_ERROR");
  }
});

databaseTest("skill discovery excludes own skills and supports filters and pagination", async () => {
  const caller = await mobileRegister();
  const owner = await mobileRegister();
  await createSkill(caller.body.token, { name: "Private skill" });
  await createSkill(owner.body.token, { name: "JavaScript", title: "JavaScript coaching", category: "technology", type: "offered", level: "advanced" });
  await createSkill(owner.body.token, { name: "French", title: "French practice", category: "languages", type: "wanted", level: "intermediate" });
  await createSkill(owner.body.token, { name: "Watercolor", title: "Watercolor basics", category: "art_design", type: "offered", level: "beginner" });
  const defaultList = await request(app).get("/api/skills").set("Authorization", `Bearer ${caller.body.token}`);
  const mine = await request(app).get("/api/skills").query({ mine: "true" }).set("Authorization", `Bearer ${caller.body.token}`);
  const filtered = await request(app)
    .get("/api/skills")
    .query({ q: "script", category: "technology", type: "offered", level: "advanced", userId: owner.body.user.id })
    .set("Authorization", `Bearer ${caller.body.token}`);
  const paged = await request(app).get("/api/skills").query({ page: 2, limit: 1 }).set("Authorization", `Bearer ${caller.body.token}`);

  assert.equal(defaultList.body.pagination.total, 3);
  assert.equal(defaultList.body.skills.every((skill) => skill.userId === owner.body.user.id), true);
  assert.equal(mine.body.pagination.total, 1);
  assert.equal(mine.body.skills[0].userId, caller.body.user.id);
  assert.equal(filtered.body.pagination.total, 1);
  assert.equal(filtered.body.skills[0].name, "JavaScript");
  assert.equal(filtered.body.skills[0].owner.city, "Tunis");
  assert.deepEqual(paged.body.pagination, { page: 2, limit: 1, total: 3, pages: 3 });
  assert.equal(paged.body.skills.length, 1);
});

databaseTest("suspended owners' skills are hidden from discovery and detail", async () => {
  const caller = await mobileRegister();
  const owner = await mobileRegister();
  const created = await createSkill(owner.body.token);
  await User.findByIdAndUpdate(owner.body.user.id, { status: "suspended" });
  const list = await request(app).get("/api/skills").set("Authorization", `Bearer ${caller.body.token}`);
  const detail = await request(app)
    .get(`/api/skills/${created.body.skill.id}`)
    .set("Authorization", `Bearer ${caller.body.token}`);

  assert.equal(list.body.pagination.total, 0);
  assert.equal(detail.status, 404);
});

databaseTest("only owners can update or delete skills and type remains unchanged", async () => {
  const owner = await mobileRegister();
  const other = await mobileRegister();
  const created = await createSkill(owner.body.token, { name: "Piano", title: "Piano lessons", type: "offered" });
  const otherUpdate = await request(app)
    .put(`/api/skills/${created.body.skill.id}`)
    .set("Authorization", `Bearer ${other.body.token}`)
    .send({ title: "Not allowed" });
  const otherDelete = await request(app)
    .delete(`/api/skills/${created.body.skill.id}`)
    .set("Authorization", `Bearer ${other.body.token}`);
  const updated = await request(app)
    .put(`/api/skills/${created.body.skill.id}`)
    .set("Authorization", `Bearer ${owner.body.token}`)
    .send({ name: "Piano performance", title: "Advanced piano lessons", type: "wanted" });
  const deleted = await request(app)
    .delete(`/api/skills/${created.body.skill.id}`)
    .set("Authorization", `Bearer ${owner.body.token}`);

  assert.equal(otherUpdate.status, 404);
  assert.equal(otherDelete.status, 404);
  assert.equal(updated.status, 200);
  assert.equal(updated.body.skill.name, "Piano performance");
  assert.equal(updated.body.skill.type, "offered");
  assert.equal(deleted.status, 204);
});

databaseTest("skill categories accept both cookie and Bearer authentication", async () => {
  const agent = request.agent(app);
  const webRegistration = await agent.post("/api/auth/register").send(registration());
  const mobile = await mobileRegister();
  const cookieCategories = await agent.get("/api/skills/categories");
  const bearerCategories = await request(app)
    .get("/api/skills/categories")
    .set("Authorization", `Bearer ${mobile.body.token}`);

  assert.equal(webRegistration.status, 201);
  assert.equal(cookieCategories.status, 200);
  assert.equal(bearerCategories.status, 200);
  assert.deepEqual(cookieCategories.body.categories, categories);
  assert.deepEqual(bearerCategories.body.categories, categories);
});
