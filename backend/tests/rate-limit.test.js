import assert from "node:assert/strict";
import { after, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-thirty-two-characters-long";
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST || "mongodb://127.0.0.1:27017/skillswap_test";
process.env.CLIENT_ORIGINS = "http://allowed.example";
process.env.AUTH_RATE_LIMIT_MAX = "3";

const [{ default: request }, { default: mongoose }, { default: app }, { default: connectDB }] = await Promise.all([
  import("supertest"),
  import("mongoose"),
  import("../src/app.js"),
  import("../src/config/db.js")
]);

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

before(async () => {
  if (databaseAvailable) await connectDB({ serverSelectionTimeoutMS: 2000 });
});

after(async () => {
  await mongoose.disconnect();
});

databaseTest("the fourth failed login is rate limited", async () => {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "missing@example.com", password: "valid-password" });
    assert.equal(response.status, 401);
    assert.equal(response.body.code, "INVALID_CREDENTIALS");
  }

  const limited = await request(app)
    .post("/api/auth/login")
    .send({ email: "missing@example.com", password: "valid-password" });
  assert.equal(limited.status, 429);
  assert.equal(limited.body.code, "RATE_LIMITED");
});
