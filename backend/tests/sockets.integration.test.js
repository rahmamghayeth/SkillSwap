import assert from "node:assert/strict";
import http from "node:http";
import { after, afterEach, before, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-thirty-two-characters-long";
process.env.JWT_EXPIRES_IN = "7d";
process.env.MONGODB_URI = process.env.MONGODB_URI_SOCKETS_TEST || "mongodb://127.0.0.1:27017/skillswap_sockets_test";
process.env.CLIENT_ORIGINS = "http://allowed.example";
process.env.COOKIE_SAMESITE = "lax";

const [{ default: request }, { io: client }, { default: bcrypt }, { default: jwt }, { default: mongoose }, { default: app }, { default: connectDB }, { initSockets }, { default: User }, { default: Conversation }, { default: Message }] = await Promise.all([
  import("supertest"),
  import("socket.io-client"),
  import("bcryptjs"),
  import("jsonwebtoken"),
  import("mongoose"),
  import("../src/app.js"),
  import("../src/config/db.js"),
  import("../src/sockets/index.js"),
  import("../src/models/User.js"),
  import("../src/models/Conversation.js"),
  import("../src/models/Message.js")
]);

const password = "correct horse battery staple";
let sequence = 0;
let databaseAvailable = false;
let server;
let io;
let baseUrl;
const sockets = new Set();

try {
  await connectDB({ serverSelectionTimeoutMS: 2000 });
  databaseAvailable = true;
  await mongoose.disconnect();
} catch {
  await mongoose.disconnect();
}

const databaseTest = (name, callback) => test(name, {
  skip: databaseAvailable ? false : "MongoDB is not reachable at MONGODB_URI_SOCKETS_TEST"
}, callback);

function nextEmail(prefix = "student") {
  sequence += 1;
  return `${prefix}-${sequence}@example.com`;
}

function registration(email = nextEmail()) {
  return { firstName: "Ada", lastName: "Lovelace", email, password, university: "University of Tunis", city: "Tunis" };
}

async function mobileRegister(email = nextEmail()) {
  const response = await request(server).post("/api/auth/register").set("X-Client-Platform", "mobile").send(registration(email));
  assert.equal(response.status, 201);
  return response.body;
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

function connectSocket(options = {}) {
  return new Promise((resolve, reject) => {
    const socket = client(baseUrl, { transports: ["websocket"], reconnection: false, forceNew: true, ...options });
    const timeout = setTimeout(() => {
      socket.disconnect();
      reject(new Error("Socket connection timed out"));
    }, 3000);
    socket.once("connect", () => {
      clearTimeout(timeout);
      sockets.add(socket);
      resolve(socket);
    });
    socket.once("connect_error", (error) => {
      clearTimeout(timeout);
      socket.disconnect();
      reject(error);
    });
  });
}

function awaitEvent(socket, event) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for ${event}`));
    }, 3000);
    function handler(payload) {
      clearTimeout(timeout);
      resolve(payload);
    }
    socket.once(event, handler);
  });
}

async function expectConnectionError(options, code) {
  await assert.rejects(() => connectSocket(options), (error) => error?.data?.code === code);
}

async function expectNoEvent(socket, event) {
  let received = false;
  const handler = () => { received = true; };
  socket.on(event, handler);
  await new Promise((resolve) => setTimeout(resolve, 300));
  socket.off(event, handler);
  assert.equal(received, false);
}

before(async () => {
  if (!databaseAvailable) return;
  await connectDB({ serverSelectionTimeoutMS: 2000 });
  server = http.createServer(app);
  io = initSockets(server, { allowedOrigins: ["http://allowed.example"] });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  for (const socket of sockets) socket.disconnect();
  sockets.clear();
  if (databaseAvailable) {
    await Message.deleteMany({});
    await Conversation.deleteMany({});
    await User.deleteMany({});
  }
});

after(async () => {
  if (io) await io.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

databaseTest("Bearer and allowed cookie handshakes connect", async () => {
  const mobile = await mobileRegister();
  const bearer = await connectSocket({ auth: { token: mobile.token } });
  assert.ok(bearer.id);

  const web = await request(server).post("/api/auth/register").send(registration());
  const cookie = web.headers["set-cookie"][0].split(";")[0];
  const cookieSocket = await connectSocket({ extraHeaders: { cookie, origin: "http://allowed.example" } });
  assert.ok(cookieSocket.id);
});

databaseTest("socket handshakes reject disallowed, missing, invalid, suspended, and admin credentials", async () => {
  const web = await request(server).post("/api/auth/register").send(registration());
  const cookie = web.headers["set-cookie"][0].split(";")[0];
  await expectConnectionError({ extraHeaders: { cookie, origin: "http://not-allowed.example" } }, "ORIGIN_NOT_ALLOWED");
  await expectConnectionError({}, "UNAUTHENTICATED");
  await expectConnectionError({ auth: { token: "tampered" } }, "UNAUTHENTICATED");

  const student = await mobileRegister();
  await User.findByIdAndUpdate(student.user.id, { $set: { status: "suspended" } }, { returnDocument: "after" });
  await expectConnectionError({ auth: { token: student.token } }, "ACCOUNT_SUSPENDED");

  const admin = await createAdmin();
  const adminToken = jwt.sign({ sub: String(admin._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
  await expectConnectionError({ auth: { token: adminToken } }, "FORBIDDEN");
});

databaseTest("REST sends message:new only to both conversation participants", async () => {
  const sender = await mobileRegister();
  const recipient = await mobileRegister();
  const outsider = await mobileRegister();
  const conversationResponse = await request(server)
    .post("/api/conversations")
    .set("Authorization", `Bearer ${sender.token}`)
    .send({ participantId: recipient.user.id });
  assert.equal(conversationResponse.status, 201);
  const conversationId = conversationResponse.body.conversation.id;

  await connectSocket({ auth: { token: sender.token } });
  const senderSocket = await connectSocket({ auth: { token: sender.token } });
  const recipientSocket = await connectSocket({ auth: { token: recipient.token } });
  const outsiderSocket = await connectSocket({ auth: { token: outsider.token } });
  const senderEvent = awaitEvent(senderSocket, "message:new");
  const recipientEvent = awaitEvent(recipientSocket, "message:new");
  const response = await request(server)
    .post("/api/messages")
    .set("Authorization", `Bearer ${sender.token}`)
    .send({ conversationId, content: "Bonjour" });
  assert.equal(response.status, 201);
  const [fromSender, fromRecipient] = await Promise.all([senderEvent, recipientEvent]);
  assert.deepEqual(fromSender, fromRecipient);
  assert.equal(fromSender.conversationId, conversationId);
  assert.equal(fromSender.message.content, "Bonjour");
  assert.equal(fromSender.message.senderId, sender.user.id);
  assert.equal(JSON.stringify(fromSender).includes("email"), false);
  assert.equal(JSON.stringify(fromSender).includes("password"), false);
  await expectNoEvent(outsiderSocket, "message:new");
});

databaseTest("REST read notifications go only to the other participant", async () => {
  const sender = await mobileRegister();
  const reader = await mobileRegister();
  const conversationResponse = await request(server).post("/api/conversations").set("Authorization", `Bearer ${sender.token}`).send({ participantId: reader.user.id });
  const conversationId = conversationResponse.body.conversation.id;
  const message = await request(server).post("/api/messages").set("Authorization", `Bearer ${sender.token}`).send({ conversationId, content: "À lire" });
  assert.equal(message.status, 201);
  const senderSocket = await connectSocket({ auth: { token: sender.token } });
  const readerSocket = await connectSocket({ auth: { token: reader.token } });
  const readEvent = awaitEvent(senderSocket, "message:read");
  const response = await request(server).put(`/api/conversations/${conversationId}/read`).set("Authorization", `Bearer ${reader.token}`);
  assert.equal(response.status, 204);
  const payload = await readEvent;
  assert.equal(payload.conversationId, conversationId);
  assert.equal(payload.readerId, reader.user.id);
  assert.ok(payload.readAt);
  await expectNoEvent(readerSocket, "message:read");
});

databaseTest("suspending a connected user notifies then disconnects that room", async () => {
  const student = await mobileRegister();
  const admin = await createAdmin();
  const adminToken = jwt.sign({ sub: String(admin._id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "7d" });
  const socket = await connectSocket({ auth: { token: student.token } });
  const suspended = awaitEvent(socket, "account:suspended");
  const disconnected = awaitEvent(socket, "disconnect");
  const response = await request(server)
    .put(`/api/admin/users/${student.user.id}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "suspended", reason: "Policy violation" });
  assert.equal(response.status, 200);
  assert.deepEqual(await suspended, {});
  await disconnected;
});
