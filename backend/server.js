import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";
import app from "./src/app.js";
import connectDB from "./src/config/db.js";
import { clientOrigins } from "./src/app.js";
import { initSockets } from "./src/sockets/index.js";

const PORT = process.env.PORT || 5000;
let server;
let io;

function productionGuards() {
  if (process.env.NODE_ENV !== "production") return;
  if (clientOrigins.length === 0) throw new Error("CLIENT_ORIGINS is required in production");
  if (clientOrigins.some((origin) => /localhost|127\.0\.0\.1/i.test(origin))) console.warn("Warning: CLIENT_ORIGINS contains a localhost origin in production");
  if (!["lax", "strict", "none"].includes((process.env.COOKIE_SAMESITE || "lax").toLowerCase())) throw new Error("COOKIE_SAMESITE must be lax, strict, or none in production");
}

async function shutdown(signal) {
  console.log(`Received ${signal}; shutting down`);
  await new Promise((resolve) => io ? io.close(resolve) : resolve());
  await new Promise((resolve) => server ? server.close(resolve) : resolve());
  await mongoose.connection.close();
  process.exit(0);
}

try {
  productionGuards();
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET is required and must be at least 32 characters");
  }

  await connectDB();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  server = http.createServer(app);
  io = initSockets(server, { allowedOrigins: clientOrigins });
  server.listen(PORT, () => {
    console.log(`SkillSwap API running on port ${PORT}`);
  });
} catch (error) {
  console.error("Failed to start SkillSwap API:", error.message);
  process.exit(1);
}

process.on("SIGINT", () => { void shutdown("SIGINT"); });
process.on("SIGTERM", () => { void shutdown("SIGTERM"); });
