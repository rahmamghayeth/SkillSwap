import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { toConversation } from "../utils/serializers.js";
import { getVisibleConversation } from "../services/message.service.js";
import { emitToUser } from "../sockets/emitter.js";

const userSummaryFields = "firstName lastName profilePicture university city";

function requireStudent(user) {
  if (user.role !== "student") throw new ApiError(403, "FORBIDDEN", "Forbidden");
}

function validationError(field, message) {
  return new ApiError(400, "VALIDATION_ERROR", "Validation failed", [{ field, message }]);
}

export async function create(req, res) {
  requireStudent(req.user);
  const { participantId } = req.validated.body;
  if (String(req.user._id) === participantId) throw validationError("participantId", "participantId must not be the current user");

  const otherUser = await User.findOne({ _id: participantId, role: "student", status: "active" }).select(userSummaryFields);
  if (!otherUser) throw new ApiError(404, "NOT_FOUND", "User not found");
  const participantIds = [String(req.user._id), participantId].sort();
  const participantsKey = participantIds.join(":");
  let conversation = await Conversation.findOne({ participantsKey });
  let created = false;
  if (!conversation) {
    try {
      conversation = await Conversation.create({ participants: participantIds, participantsKey });
      created = true;
    } catch (error) {
      if (error?.code !== 11000) throw error;
      conversation = await Conversation.findOne({ participantsKey });
      if (!conversation) throw error;
    }
  }
  const unreadCount = created ? 0 : await Message.countDocuments({ conversationId: conversation._id, senderId: { $ne: req.user._id }, readAt: null });
  res.status(created ? 201 : 200).json({ conversation: toConversation(conversation, otherUser, unreadCount) });
}

export async function list(req, res) {
  requireStudent(req.user);
  const { page, limit } = req.validated.query;
  const userId = new mongoose.Types.ObjectId(req.user._id);
  const [{ metadata, conversations }] = await Conversation.aggregate([
    { $match: { participants: userId } },
    { $set: { otherUserId: { $arrayElemAt: [{ $filter: { input: "$participants", as: "participant", cond: { $ne: ["$$participant", userId] } } }, 0] } } },
    {
      $lookup: {
        from: "users",
        let: { otherUserId: "$otherUserId" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$_id", "$$otherUserId"] },
                  { $eq: ["$role", "student"] },
                  { $eq: ["$status", "active"] }
                ]
              }
            }
          }
        ],
        as: "visibleOtherUser"
      }
    },
    { $match: { "visibleOtherUser.0": { $exists: true } } },
    { $sort: { updatedAt: -1 } },
    { $facet: { metadata: [{ $count: "total" }], conversations: [{ $skip: (page - 1) * limit }, { $limit: limit }, { $project: { visibleOtherUser: 0 } }] } }
  ]);
  const total = metadata[0]?.total ?? 0;
  const conversationIds = conversations.map((conversation) => conversation._id);
  const otherUserIds = conversations.map((conversation) => conversation.otherUserId);
  const [users, unreadCounts] = await Promise.all([
    User.find({ _id: { $in: otherUserIds }, role: "student", status: "active" }).select(userSummaryFields).lean(),
    conversationIds.length
      ? Message.aggregate([{ $match: { conversationId: { $in: conversationIds }, senderId: { $ne: userId }, readAt: null } }, { $group: { _id: "$conversationId", unreadCount: { $sum: 1 } } }])
      : []
  ]);
  const usersById = new Map(users.map((user) => [String(user._id), user]));
  const unreadByConversationId = new Map(unreadCounts.map((entry) => [String(entry._id), entry.unreadCount]));
  res.json({
    conversations: conversations.map((conversation) => toConversation(conversation, usersById.get(String(conversation.otherUserId)), unreadByConversationId.get(String(conversation._id)) ?? 0)),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}

export async function markRead(req, res) {
  requireStudent(req.user);
  const { conversation } = await getVisibleConversation(req.user._id, req.validated.params.id);
  const readAt = new Date();
  const result = await Message.updateMany({ conversationId: conversation._id, senderId: { $ne: req.user._id }, readAt: null }, { $set: { readAt } });
  if (result.modifiedCount > 0) {
    const otherParticipantId = conversation.participants.find((id) => String(id) !== String(req.user._id));
    emitToUser(otherParticipantId, "message:read", { conversationId: String(conversation._id), readerId: String(req.user._id), readAt });
  }
  res.status(204).end();
}
