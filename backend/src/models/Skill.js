import mongoose from "mongoose";

const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const availabilitySchema = new mongoose.Schema({
  days: {
    type: [{ type: String, enum: days }],
    default: [],
    validate: {
      validator: (value) => new Set(value).size === value.length,
      message: "Availability days must be unique"
    }
  },
  timeSlot: {
    type: String,
    enum: ["morning", "afternoon", "evening", "flexible"],
    default: "flexible"
  }
}, { _id: false });

const skillSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  nameKey: { type: String, required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: "", maxlength: 1000 },
  category: {
    type: String,
    enum: ["technology", "music", "languages", "art_design", "sports", "cooking", "sciences", "literature", "other"],
    required: true
  },
  type: { type: String, enum: ["offered", "wanted"], required: true },
  level: { type: String, enum: ["beginner", "intermediate", "advanced", "expert"], default: "beginner" },
  exchangeInReturn: { type: String, default: "", maxlength: 300 },
  availability: { type: availabilitySchema, default: () => ({}) }
}, { timestamps: true });

skillSchema.pre("validate", function normalizeNameKey() {
  if (this.isModified("name")) {
    this.nameKey = this.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }
});

skillSchema.index({ userId: 1, type: 1, nameKey: 1 }, { unique: true });
skillSchema.index({ type: 1, category: 1, createdAt: -1 });
skillSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("Skill", skillSchema);
