import mongoose from "mongoose";

const lastMessageSchema = new mongoose.Schema({
  content: { type: String, required: true, maxlength: 200 },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, required: true }
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  participants: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    required: true,
    validate: {
      validator: (participants) => Array.isArray(participants) && participants.length === 2,
      message: "A conversation must have exactly two participants"
    }
  },
  participantsKey: { type: String, required: true },
  lastMessage: { type: lastMessageSchema, default: null }
}, { timestamps: true });

conversationSchema.pre("validate", function normalizeParticipants() {
  if (Array.isArray(this.participants) && this.participants.length === 2) {
    this.participants = [...this.participants].sort((a, b) => String(a).localeCompare(String(b)));
    this.participantsKey = this.participants.map(String).join(":");
  }
});

conversationSchema.index({ participantsKey: 1 }, { unique: true });
conversationSchema.index({ participants: 1, updatedAt: -1 });

export default mongoose.model("Conversation", conversationSchema);
