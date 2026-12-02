import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

function notFound() {
  return new ApiError(404, "NOT_FOUND", "Conversation not found");
}

export async function getVisibleConversation(userId, conversationId) {
  const conversation = await Conversation.findOne({ _id: conversationId, participants: userId });
  if (!conversation) throw notFound();

  const otherUserId = conversation.participants.find((id) => String(id) !== String(userId));
  const otherUser = await User.findOne({ _id: otherUserId, role: "student", status: "active" }).select("_id");
  if (!otherUser) throw notFound();
  return { conversation, recipientId: otherUser._id };
}

export async function createMessage(conversation, senderId, content) {
  const message = await Message.create({ conversationId: conversation._id, senderId, content });
  const updatedConversation = await Conversation.findByIdAndUpdate(
    conversation._id,
    { $set: { lastMessage: { content: message.content.slice(0, 200), senderId, createdAt: message.createdAt } } },
    { returnDocument: "after" }
  );
  return { message, conversation: updatedConversation, recipientId: conversation.participants.find((id) => String(id) !== String(senderId)) };
}
