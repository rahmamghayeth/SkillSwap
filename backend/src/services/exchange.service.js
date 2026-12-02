import Exchange from "../models/Exchange.js";
import Skill from "../models/Skill.js";
import ApiError from "../utils/ApiError.js";

const userFields = "firstName lastName profilePicture university city";
const skillFields = "userId name nameKey title category level type";
const activeStatuses = ["pending", "accepted"];

function notFound() {
  return new ApiError(404, "NOT_FOUND", "Exchange not found");
}

function snapshot(skill) {
  return { name: skill.name, title: skill.title, category: skill.category, level: skill.level, type: skill.type };
}

function activeKey(requesterId, offeredSkill, targetSkill) {
  return `${requesterId}:${offeredSkill}:${targetSkill}`;
}

export async function populateExchange(exchange) {
  return exchange.populate([
    { path: "requesterId", select: userFields },
    { path: "receiverId", select: userFields }
  ]);
}

export async function createExchange(user, body) {
  if (user.role !== "student") throw new ApiError(403, "FORBIDDEN", "Forbidden");

  const target = await Skill.findById(body.targetSkillId)
    .select(skillFields)
    .populate({ path: "userId", select: "role status" });
  if (!target || !target.userId || target.userId.role !== "student" || target.userId.status !== "active") {
    throw new ApiError(404, "NOT_FOUND", "Target skill not found");
  }
  if (target.userId._id.equals(user._id)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Validation failed", [{
      field: "targetSkillId", message: "Vous ne pouvez pas répondre à votre propre annonce."
    }]);
  }

  const offered = await Skill.findOne({ _id: body.offeredSkillId, userId: user._id }).select(skillFields);
  if (!offered) throw new ApiError(404, "NOT_FOUND", "Offered skill not found");
  if (offered.type !== "offered") {
    throw new ApiError(400, "VALIDATION_ERROR", "Validation failed", [{
      field: "offeredSkillId", message: "Offered skill must have type offered"
    }]);
  }
  if (target.type === "wanted" && target.nameKey !== offered.nameKey && target.category !== offered.category) {
    throw new ApiError(409, "SKILL_MISMATCH", "Offered skill does not match the target skill");
  }

  const key = activeKey(user._id, offered._id, target._id);
  if (await Exchange.exists({ activeKey: key })) {
    throw new ApiError(409, "DUPLICATE_EXCHANGE", "An active exchange already exists");
  }

  const exchange = await Exchange.create({
    requesterId: user._id,
    receiverId: target.userId._id,
    offeredSkill: offered._id,
    targetSkill: target._id,
    offeredSnapshot: snapshot(offered),
    targetSnapshot: snapshot(target),
    message: body.message
  });
  return populateExchange(exchange);
}

export async function listExchanges(userId, { status, direction, page, limit }) {
  const participantFilter = direction === "sent"
    ? { requesterId: userId }
    : direction === "received"
      ? { receiverId: userId }
      : { $or: [{ requesterId: userId }, { receiverId: userId }] };
  if (status) participantFilter.status = status;

  const [exchanges, total] = await Promise.all([
    Exchange.find(participantFilter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate([{ path: "requesterId", select: userFields }, { path: "receiverId", select: userFields }]),
    Exchange.countDocuments(participantFilter)
  ]);
  return { exchanges, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function transitionExchange(userId, id, status) {
  const exchange = await Exchange.findById(id);
  if (!exchange || (!exchange.requesterId.equals(userId) && !exchange.receiverId.equals(userId))) throw notFound();

  const receiverAction = status === "accepted" || status === "rejected";
  if ((receiverAction && !exchange.receiverId.equals(userId)) || (status === "cancelled" && !exchange.requesterId.equals(userId))) {
    throw new ApiError(403, "FORBIDDEN", "Forbidden");
  }
  const update = { $set: { status } };
  if (receiverAction) update.$set.respondedAt = new Date();
  if (!activeStatuses.includes(status)) update.$unset = { activeKey: 1 };
  const updated = await Exchange.findOneAndUpdate({ _id: id, status: "pending" }, update, { new: true });
  if (!updated) throw new ApiError(409, "INVALID_TRANSITION", "Invalid exchange transition");
  return populateExchange(updated);
}

export async function completeExchange(userId, id) {
  const exchange = await Exchange.findById(id);
  if (!exchange || (!exchange.requesterId.equals(userId) && !exchange.receiverId.equals(userId))) throw notFound();

  const updated = await Exchange.findOneAndUpdate(
    { _id: id, status: "accepted" },
    { $set: { status: "completed", completedAt: new Date() }, $unset: { activeKey: 1 } },
    { new: true }
  );
  if (!updated) throw new ApiError(409, "INVALID_TRANSITION", "Invalid exchange transition");
  return populateExchange(updated);
}
