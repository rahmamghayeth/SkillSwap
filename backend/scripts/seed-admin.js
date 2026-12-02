import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../src/config/db.js";
import User from "../src/models/User.js";

function configurationError(message) {
  console.error(`Admin seed configuration error: ${message}`);
  process.exitCode = 1;
}

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const firstName = process.env.ADMIN_FIRST_NAME?.trim() || "Admin";
const lastName = process.env.ADMIN_LAST_NAME?.trim() || "SkillSwap";

if (!process.env.MONGODB_URI) {
  configurationError("MONGODB_URI is required");
} else if (!email) {
  configurationError("ADMIN_EMAIL is required");
} else if (!password || password.length < 12) {
  configurationError("ADMIN_PASSWORD is required and must be at least 12 characters");
} else {
  try {
    await connectDB();
    await User.init();
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      console.log("An account already exists for ADMIN_EMAIL; no role was changed.");
    } else {
      await User.create({
        firstName,
        lastName,
        email,
        password: await bcrypt.hash(password, 12),
        role: "admin",
        status: "active"
      });
      console.log("Admin account created.");
    }
  } catch (error) {
    console.error("Failed to seed admin:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
