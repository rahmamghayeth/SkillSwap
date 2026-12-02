import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-thirty-two-characters-long";
process.env.JWT_EXPIRES_IN = "7d";
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST || "mongodb://127.0.0.1:27017/skillswap_test";
process.env.CLIENT_ORIGINS = "http://allowed.example";
process.env.COOKIE_SAMESITE = "lax";
process.env.GENERAL_RATE_LIMIT_MAX = "300";
process.env.AUTH_RATE_LIMIT_MAX = "10";

const [{ default: request }, { default: bcrypt }, { default: jwt }, { default: mongoose }, { default: app }, { default: connectDB }, { default: User }, { default: Exchange }, { default: Report }] = await Promise.all([
  import("supertest"),
  import("bcryptjs"),
  import("jsonwebtoken"),
  import("mongoose"),
  import("../src/app.js"),
  import("../src/config/db.js"),
  import("../src/models/User.js"),
  import("../src/models/Exchange.js"),
  import("../src/models/Report.js")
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

const databaseTest = (name, callback) => test(name, {
  skip: databaseAvailable ? false : "MongoDB is not reachable at MONGODB_URI_TEST"
}, callback);

function nextEmail(prefix = "student") {
  sequence += 1;
  return `${prefix}-${sequence}@example.com`;
}

function registration(email = nextEmail()) {
  return {
    firstName: "Ada",
    lastName: "Lovelace",
    email,
    password,
    university: "University of Tunis",
    city: "Tunis"
  };
}

function cookieIsPresent(response) {
  return response.headers["set-cookie"]?.some((cookie) => cookie.startsWith("skillswap_token=") && /HttpOnly/i.test(cookie));
}

function assertNoPassword(value) {
  assert.equal(JSON.stringify(value).includes('"password"'), false);
  assert.equal(JSON.stringify(value).includes("$2b$"), false);
}

async function createAdmin(email = nextEmail("admin")) {
  return User.create({
    firstName: "Admin",
    lastName: "User",
    email,
    password: await bcrypt.hash(password, 12),
    role: "admin",
    status: "active"
  });
}

async function mobileRegister(email = nextEmail()) {
  const response = await request(app)
    .post("/api/auth/register")
    .set("X-Client-Platform", "mobile")
    .send(registration(email));
  assert.equal(response.status, 201);
  return response;
}

before(async () => {
  if (databaseAvailable) {
    await connectDB({ serverSelectionTimeoutMS: 2000 });
    await Promise.all([User.init(), Exchange.init(), Report.init()]);
  }
});

afterEach(async () => {
  if (databaseAvailable) await Promise.all([Report.deleteMany({}), Exchange.deleteMany({}), User.deleteMany({})]);
});

after(async () => {
  await mongoose.disconnect();
});

databaseTest("web registration sets an HttpOnly cookie and never returns a token", async () => {
  const response = await request(app).post("/api/auth/register").send(registration());

  assert.equal(response.status, 201);
  assert.ok(cookieIsPresent(response));
  assert.equal("token" in response.body, false);
  assert.equal(response.body.user.role, "student");
  assert.equal(response.body.user.status, "active");
  assert.equal(response.body.user.city, "Tunis");
  assertNoPassword(response.body);
});

databaseTest("mobile registration returns only a token transport", async () => {
  const response = await mobileRegister();

  assert.equal(typeof response.body.token, "string");
  assert.equal(response.headers["set-cookie"], undefined);
  assertNoPassword(response.body);
});

databaseTest("registration ignores client role and status and rejects duplicates case-insensitively", async () => {
  const email = nextEmail();
  const first = await request(app).post("/api/auth/register").send({
    ...registration(email),
    role: "admin",
    status: "suspended"
  });
  const duplicate = await request(app).post("/api/auth/register").send(registration(email.toUpperCase()));

  assert.equal(first.status, 201);
  assert.equal(first.body.user.role, "student");
  assert.equal(first.body.user.status, "active");
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.code, "EMAIL_TAKEN");
});

databaseTest("auth validation handles non-strings and password length boundaries", async () => {
  const invalidEmail = await request(app).post("/api/auth/register").send({ ...registration(), email: 123 });
  const invalidPassword = await request(app).post("/api/auth/register").send({ ...registration(), password: 123 });
  const shortPassword = await request(app).post("/api/auth/register").send({ ...registration(), password: "short" });
  const longPassword = await request(app).post("/api/auth/register").send({ ...registration(), password: "a".repeat(73) });

  for (const response of [invalidEmail, invalidPassword, shortPassword, longPassword]) {
    assert.equal(response.status, 400);
    assert.equal(response.body.code, "VALIDATION_ERROR");
    assert.ok(Array.isArray(response.body.errors));
  }
});

databaseTest("login gives identical invalid-credential responses and uses the correct transport", async () => {
  const email = nextEmail();
  await mobileRegister(email);
  const wrongPassword = await request(app).post("/api/auth/login").send({ email, password: "wrong password" });
  const unknownEmail = await request(app).post("/api/auth/login").send({ email: nextEmail(), password: "wrong password" });
  const webLogin = await request(app).post("/api/auth/login").send({ email, password });
  const mobileLogin = await request(app).post("/api/auth/login").set("X-Client-Platform", "MOBILE").send({ email, password });

  assert.deepEqual(wrongPassword.body, unknownEmail.body);
  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongPassword.body.code, "INVALID_CREDENTIALS");
  assert.equal(webLogin.status, 200);
  assert.ok(cookieIsPresent(webLogin));
  assert.equal("token" in webLogin.body, false);
  assert.equal(mobileLogin.status, 200);
  assert.equal(typeof mobileLogin.body.token, "string");
  assert.equal(mobileLogin.headers["set-cookie"], undefined);
  assertNoPassword(mobileLogin.body);
});

databaseTest("cookie and Bearer authentication have parity and Bearer wins when both are supplied", async () => {
  const agent = request.agent(app);
  const email = nextEmail();
  const webRegistration = await agent.post("/api/auth/register").send(registration(email));
  const mobileLogin = await request(app).post("/api/auth/login").set("X-Client-Platform", "mobile").send({ email, password });
  const other = await mobileRegister();
  const cookieMe = await agent.get("/api/auth/me");
  const bearerMe = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${mobileLogin.body.token}`);
  const bearerWins = await agent.get("/api/auth/me").set("Authorization", `Bearer ${other.body.token}`);

  assert.equal(webRegistration.status, 201);
  assert.equal(cookieMe.status, 200);
  assert.deepEqual(cookieMe.body.user, bearerMe.body.user);
  assert.equal(bearerWins.body.user.id, other.body.user.id);
});

databaseTest("tampered, expired, and deleted-user credentials are unauthenticated", async () => {
  const registered = await mobileRegister();
  const tampered = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${registered.body.token}tampered`);
  const expired = jwt.sign({ sub: registered.body.user.id }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "-1s" });
  const expiredResponse = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${expired}`);
  await User.findByIdAndDelete(registered.body.user.id);
  const deleted = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${registered.body.token}`);

  for (const response of [tampered, expiredResponse, deleted]) {
    assert.equal(response.status, 401);
    assert.equal(response.body.code, "UNAUTHENTICATED");
  }
});

databaseTest("logout clears the cookie and leaves the browser unauthenticated", async () => {
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send(registration());
  const logout = await agent.post("/api/auth/logout").set("Origin", "http://allowed.example");
  const me = await agent.get("/api/auth/me");

  assert.equal(logout.status, 204);
  assert.ok(logout.headers["set-cookie"]?.some((cookie) => cookie.startsWith("skillswap_token=;")));
  assert.equal(me.status, 401);
  assert.equal(me.body.code, "UNAUTHENTICATED");
});

databaseTest("suspension blocks login and existing credentials until reactivation", async () => {
  const registered = await mobileRegister();
  await User.findByIdAndUpdate(registered.body.user.id, { status: "suspended" });
  const validPassword = await request(app).post("/api/auth/login").send({ email: registered.body.user.email, password });
  const wrongPassword = await request(app).post("/api/auth/login").send({ email: registered.body.user.email, password: "wrong password" });
  const existingToken = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${registered.body.token}`);
  await User.findByIdAndUpdate(registered.body.user.id, { status: "active" });
  const reactivated = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${registered.body.token}`);

  assert.equal(validPassword.status, 403);
  assert.equal(validPassword.body.code, "ACCOUNT_SUSPENDED");
  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongPassword.body.code, "INVALID_CREDENTIALS");
  assert.equal(existingToken.status, 403);
  assert.equal(existingToken.body.code, "ACCOUNT_SUSPENDED");
  assert.equal(reactivated.status, 200);
});

databaseTest("origin protection applies to cookie credentials but exempts Bearer credentials", async () => {
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send(registration());
  const disallowed = await agent.post("/api/auth/logout").set("Origin", "http://not-allowed.example");
  const missing = await agent.post("/api/auth/logout");
  const allowed = await agent.post("/api/auth/logout").set("Origin", "http://allowed.example");
  const mobile = await mobileRegister();
  const bearer = await request(app).post("/api/auth/logout").set("Authorization", `Bearer ${mobile.body.token}`);

  for (const response of [disallowed, missing]) {
    assert.equal(response.status, 403);
    assert.equal(response.body.code, "ORIGIN_NOT_ALLOWED");
  }
  assert.equal(allowed.status, 204);
  assert.equal(bearer.status, 204);
});

databaseTest("CORS reflects allowed origins only and allows credentials", async () => {
  const allowed = await request(app).get("/api/health").set("Origin", "http://allowed.example");
  const disallowed = await request(app).get("/api/health").set("Origin", "http://not-allowed.example");

  assert.equal(allowed.headers["access-control-allow-origin"], "http://allowed.example");
  assert.equal(allowed.headers["access-control-allow-credentials"], "true");
  assert.equal(disallowed.headers["access-control-allow-origin"], undefined);
});

databaseTest("admin routes enforce roles, search, filters, pagination, and suspension rules", async () => {
  const admin = await createAdmin();
  const student = await mobileRegister(nextEmail("findable"));
  const adminToken = jwt.sign({ sub: admin._id.toString() }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
  const anonymous = await request(app).get("/api/admin/users");
  const forbidden = await request(app).get("/api/admin/users").set("Authorization", `Bearer ${student.body.token}`);
  const listed = await request(app)
    .get("/api/admin/users")
    .query({ q: "findable", status: "active", role: "student", page: 1, limit: 1 })
    .set("Authorization", `Bearer ${adminToken}`);
  const suspended = await request(app)
    .put(`/api/admin/users/${student.body.user.id}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "suspended", reason: "Repeated policy violations" });
  const reactivated = await request(app)
    .put(`/api/admin/users/${student.body.user.id}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "active", reason: "ignored" });
  const self = await request(app)
    .put(`/api/admin/users/${admin._id}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "suspended" });
  const otherAdmin = await createAdmin();
  const anotherAdmin = await request(app)
    .put(`/api/admin/users/${otherAdmin._id}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "suspended" });
  const unknown = await request(app)
    .put("/api/admin/users/507f1f77bcf86cd799439011")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "suspended" });
  const invalid = await request(app)
    .put("/api/admin/users/not-an-object-id")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "suspended" });

  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.body.code, "UNAUTHENTICATED");
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.code, "FORBIDDEN");
  assert.equal(listed.status, 200);
  assert.equal(listed.body.pagination.page, 1);
  assert.equal(listed.body.pagination.limit, 1);
  assert.equal(listed.body.pagination.total, 1);
  assert.equal(listed.body.users[0].id, student.body.user.id);
  assert.equal(suspended.status, 200);
  assert.equal(suspended.body.user.status, "suspended");
  assert.equal(suspended.body.user.suspensionReason, "Repeated policy violations");
  assert.ok(suspended.body.user.suspendedAt);
  assert.equal(reactivated.status, 200);
  assert.equal(reactivated.body.user.status, "active");
  assert.equal(reactivated.body.user.suspendedAt, null);
  assert.equal(reactivated.body.user.suspensionReason, "");
  assert.equal(self.status, 403);
  assert.equal(anotherAdmin.status, 403);
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.code, "NOT_FOUND");
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.code, "VALIDATION_ERROR");
  for (const response of [listed, suspended, reactivated]) assertNoPassword(response.body);
});

databaseTest("admin dashboard returns the statistics contract and protects access", async () => {
  const admin = await createAdmin();
  const student = await mobileRegister();
  const adminToken = jwt.sign({ sub: String(admin._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });

  const anonymous = await request(app).get("/api/admin/dashboard");
  const forbidden = await request(app)
    .get("/api/admin/dashboard")
    .set("Authorization", `Bearer ${student.body.token}`);
  const dashboard = await request(app)
    .get("/api/admin/dashboard")
    .set("Authorization", `Bearer ${adminToken}`);

  assert.equal(anonymous.status, 401);
  assert.equal(forbidden.status, 403);
  assert.equal(dashboard.status, 200);
  assert.deepEqual(dashboard.body.stats, {
    users: { total: 2, students: 1, suspended: 0, newLast7Days: 2 },
    skills: { total: 0, offered: 0, wanted: 0 },
    exchanges: { total: 0, pending: 0, accepted: 0, rejected: 0, cancelled: 0, completed: 0 },
    reports: { open: 0 },
    reviews: { total: 0 }
  });
});

databaseTest("admin exchanges lists and filters all exchanges", async () => {
  const admin = await createAdmin();
  const requester = await User.create({ firstName: "Requester", lastName: "User", email: nextEmail("requester"), password: await bcrypt.hash(password, 12) });
  const receiver = await User.create({ firstName: "Receiver", lastName: "User", email: nextEmail("receiver"), password: await bcrypt.hash(password, 12) });
  const adminToken = jwt.sign({ sub: String(admin._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
  await Exchange.create({
    requesterId: requester._id,
    receiverId: receiver._id,
    offeredSkill: new mongoose.Types.ObjectId(),
    targetSkill: new mongoose.Types.ObjectId(),
    offeredSnapshot: { name: "French", title: "French tutoring", category: "languages", level: "beginner", type: "offered" },
    targetSnapshot: { name: "Design", title: "Design tutoring", category: "art_design", level: "beginner", type: "wanted" },
    status: "accepted"
  });

  const listed = await request(app).get("/api/admin/exchanges").set("Authorization", `Bearer ${adminToken}`);
  const filtered = await request(app).get("/api/admin/exchanges").query({ status: "accepted" }).set("Authorization", `Bearer ${adminToken}`);

  assert.equal(listed.status, 200);
  assert.equal(listed.body.pagination.total, 1);
  assert.equal(listed.body.exchanges[0].requester.firstName, "Requester");
  assert.equal(listed.body.exchanges[0].receiver.firstName, "Receiver");
  assert.equal(filtered.status, 200);
  assert.equal(filtered.body.exchanges[0].status, "accepted");
});

databaseTest("students can report users and admins can process reports", async () => {
  const reporter = await mobileRegister(nextEmail("reporter"));
  const reported = await mobileRegister(nextEmail("reported"));
  const admin = await createAdmin();
  const adminToken = jwt.sign({ sub: String(admin._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
  const payload = { reportedUserId: reported.body.user.id, reason: "harassment", description: "Repeated unwanted messages" };

  const created = await request(app).post("/api/reports").set("Authorization", `Bearer ${reporter.body.token}`).send(payload);
  const duplicate = await request(app).post("/api/reports").set("Authorization", `Bearer ${reporter.body.token}`).send(payload);
  const listed = await request(app).get("/api/admin/reports").query({ status: "open" }).set("Authorization", `Bearer ${adminToken}`);
  const reportId = listed.body.reports[0].id;
  const resolved = await request(app)
    .put(`/api/admin/reports/${reportId}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "resolved", resolutionNote: "Reviewed and addressed" });
  const repeated = await request(app)
    .put(`/api/admin/reports/${reportId}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "resolved" });
  const resolvedList = await request(app).get("/api/admin/reports").query({ status: "resolved" }).set("Authorization", `Bearer ${adminToken}`);

  assert.equal(created.status, 201);
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.code, "DUPLICATE_REPORT");
  assert.equal(listed.status, 200);
  assert.equal(listed.body.reports[0].reporter.id, reporter.body.user.id);
  assert.equal(listed.body.reports[0].reported.id, reported.body.user.id);
  assert.equal(resolved.status, 200);
  assert.equal(resolved.body.report.status, "resolved");
  assert.equal(resolved.body.report.resolvedBy.id, String(admin._id));
  assert.equal(repeated.status, 409);
  assert.equal(repeated.body.code, "INVALID_TRANSITION");
  assert.equal(resolvedList.body.pagination.total, 1);
});

databaseTest("malformed JSON and missing routes return standard JSON errors", async () => {
  const malformed = await request(app)
    .post("/api/auth/login")
    .set("Content-Type", "application/json")
    .send('{"email":');
  const missing = await request(app).get("/api/not-a-route");

  assert.equal(malformed.status, 400);
  assert.equal(malformed.body.code, "VALIDATION_ERROR");
  assert.ok(Array.isArray(malformed.body.errors));
  assert.equal(missing.status, 404);
  assert.equal(missing.body.code, "NOT_FOUND");
});
