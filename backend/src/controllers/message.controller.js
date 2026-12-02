import Message from "../models/Message.js";
import ApiError from "../utils/ApiError.js";
import { createMessage, getVisibleConversation } from "../services/message.service.js";
import { toMessage } from "../utils/serializers.js";
import { emitToUser } from "../sockets/emitter.js";

function requireStudent(user) {
  if (user.role !== "student") throw new ApiError(403, "FORBIDDEN", "Forbidden");
}

export async function history(req, res) {
  requireStudent(req.user);
  const { conversation } = await getVisibleConversation(req.user._id, req.validated.params.conversationId);
  const { before, limit } = req.validated.query;
  const filter = { conversationId: conversation._id };
  if (before) filter._id = { $lt: before };
  const messages = await Message.find(filter).sort({ _id: -1 }).limit(limit + 1).lean();
  const hasMore = messages.length > limit;
  res.json({ messages: messages.slice(0, limit).reverse().map(toMessage), hasMore });
}

export async function create(req, res) {
  requireStudent(req.user);
  const { conversationId, content } = req.validated.body;
  const { conversation } = await getVisibleConversation(req.user._id, conversationId);
  const { message, recipientId } = await createMessage(conversation, req.user._id, content);
  const serializedMessage = toMessage(message);
  const payload = { message: serializedMessage, conversationId: serializedMessage.conversationId };
  emitToUser(recipientId, "message:new", payload);
  emitToUser(req.user._id, "message:new", payload);
  res.status(201).json({ message: serializedMessage });
}
