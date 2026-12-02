import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  reportedUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  reason: {
    type: String,
    enum: ["spam", "harassment", "inappropriate_content", "fake_profile", "other"],
    required: true
  },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open" },
  resolutionNote: { type: String, trim: true, maxlength: 500, default: "" },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  resolvedAt: { type: Date, default: null }
}, { timestamps: true });

reportSchema.index({ reporterId: 1, reportedUserId: 1, status: 1 });
reportSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Report", reportSchema);
