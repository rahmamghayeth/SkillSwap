import mongoose from "mongoose";

const snapshotSchema = new mongoose.Schema({
  name: { type: String, required: true },
  title: { type: String, required: true },
  category: { type: String, required: true },
  level: { type: String, required: true },
  type: { type: String, required: true }
}, { _id: false });

const exchangeSchema = new mongoose.Schema({
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  offeredSkill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill", required: true },
  targetSkill: { type: mongoose.Schema.Types.ObjectId, ref: "Skill", required: true },
  offeredSnapshot: { type: snapshotSchema, required: true },
  targetSnapshot: { type: snapshotSchema, required: true },
  message: { type: String, trim: true, maxlength: 500, default: "" },
  status: { type: String, enum: ["pending", "accepted", "rejected", "cancelled", "completed"], default: "pending" },
  respondedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  activeKey: { type: String },
}, { timestamps: true });

exchangeSchema.pre("validate", function maintainActiveKey() {
  this.activeKey = ["pending", "accepted"].includes(this.status)
    ? `${this.requesterId}:${this.offeredSkill}:${this.targetSkill}`
    : undefined;
});

exchangeSchema.index({ requesterId: 1, status: 1, createdAt: -1 });
exchangeSchema.index({ receiverId: 1, status: 1, createdAt: -1 });
exchangeSchema.index({ offeredSkill: 1, status: 1 });
exchangeSchema.index({ targetSkill: 1, status: 1 });
exchangeSchema.index({ activeKey: 1 }, { unique: true, sparse: true });

export default mongoose.model("Exchange", exchangeSchema);
