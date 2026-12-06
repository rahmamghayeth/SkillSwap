import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true, maxlength: 60 },
  lastName: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  profilePicture: { type: String, maxlength: 1400000, default: "" },
  bio: { type: String, default: "", maxlength: 500 },
  university: { type: String, default: "" },
  city: { type: String, trim: true, maxlength: 80, default: "" },
  role: { type: String, enum: ["student", "admin"], default: "student" },
  status: { type: String, enum: ["active", "suspended"], default: "active" },
  suspendedAt: { type: Date, default: null },
  suspensionReason: { type: String, maxlength: 300, default: "" }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
