import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import Exchange from "../models/Exchange.js";
import Message from "../models/Message.js";
import Skill from "../models/Skill.js";
import ApiError from "../utils/ApiError.js";
import { toExchange, toPublicUser, toUser } from "../utils/serializers.js";

const userSummaryFields = "firstName lastName profilePicture university city";

export function getCurrentUser(req, res) {
  res.json({ user: toUser(req.user) });
}

export async function getStudentDashboard(req, res) {
  if (req.user.role !== "student") throw new ApiError(403, "FORBIDDEN", "Forbidden");

  const userId = req.user._id;
  const participantFilter = { $or: [{ requesterId: userId }, { receiverId: userId }] };
  const [activeSkills, conversationRows, completedExchanges, pendingReceived, recentRequests] = await Promise.all([
    Skill.countDocuments({ userId }),
    Conversation.find({ participants: userId }).select("_id").lean(),
    Exchange.countDocuments({ ...participantFilter, status: "completed" }),
    Exchange.countDocuments({ receiverId: userId, status: "pending" }),
    Exchange.find(participantFilter)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("requesterId", userSummaryFields)
      .populate("receiverId", userSummaryFields)
      .lean()
  ]);
  const conversationIds = conversationRows.map((conversation) => conversation._id);
  const unreadMessages = conversationIds.length
    ? await Message.countDocuments({
      conversationId: { $in: conversationIds },
      senderId: { $ne: userId },
      readAt: null
    })
    : 0;

  res.json({
    stats: {
      activeSkills,
      conversations: conversationRows.length,
      unreadMessages,
      completedExchanges,
      pendingReceived
    },
    recentRequests: recentRequests.map((exchange) => toExchange(exchange, userId))
  });
}

export async function updateCurrentUser(req, res) {
  req.user.set(req.validated.body);
  await req.user.save();
  res.json({ user: toUser(req.user) });
}

export async function getUser(req, res) {
  const user = await User.findById(req.validated.params.id);

  if (!user || (user.status === "suspended" && req.user.role !== "admin")) {
    throw new ApiError(404, "NOT_FOUND", "User not found");
  }

  res.json({ user: toPublicUser(user, { average: 0, count: 0 }) });
}
