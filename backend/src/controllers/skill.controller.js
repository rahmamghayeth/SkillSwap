import mongoose from "mongoose";
import Skill from "../models/Skill.js";
import Exchange from "../models/Exchange.js";
import ApiError from "../utils/ApiError.js";
import { toSkill } from "../utils/serializers.js";
import { skillCategories } from "../validators/skill.validator.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function notFound() {
  return new ApiError(404, "NOT_FOUND", "Skill not found");
}

export function listCategories(_req, res) {
  res.json({ categories: skillCategories });
}

export async function createSkill(req, res) {
  const skill = new Skill({ userId: req.user._id, ...req.validated.body });
  await skill.save();
  res.status(201).json({ skill: toSkill(skill) });
}

export async function listSkills(req, res) {
  const { q, category, type, level, userId, mine, page, limit } = req.validated.query;
  const match = {};

  if (mine) {
    match.userId = req.user._id;
  } else if (userId) {
    match.userId = new mongoose.Types.ObjectId(userId);
  } else {
    match.userId = { $ne: req.user._id };
  }
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    match.$or = [{ name: pattern }, { title: pattern }, { description: pattern }];
  }
  if (category) match.category = category;
  if (type) match.type = type;
  if (level) match.level = level;

  const [result] = await Skill.aggregate([
    { $match: match },
    { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "owner" } },
    { $unwind: "$owner" },
    { $match: { $or: [{ "owner.status": "active" }, { "owner._id": req.user._id }] } },
    { $sort: { createdAt: -1 } },
    {
      $facet: {
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        total: [{ $count: "count" }]
      }
    }
  ]);
  const total = result?.total[0]?.count ?? 0;

  res.json({
    skills: (result?.items ?? []).map((skill) => toSkill(skill, skill.owner)),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}

export async function getSkill(req, res) {
  const skill = await Skill.findById(req.validated.params.id).populate("userId");
  const owner = skill?.userId;
  const callerOwnsSkill = owner?._id?.equals(req.user._id);

  if (!skill || !owner || (owner.status === "suspended" && req.user.role !== "admin" && !callerOwnsSkill)) {
    throw notFound();
  }

  res.json({ skill: toSkill(skill, owner) });
}

export async function updateSkill(req, res) {
  const skill = await Skill.findOne({ _id: req.validated.params.id, userId: req.user._id });
  if (!skill) throw notFound();

  skill.set(req.validated.body);
  await skill.save();
  res.json({ skill: toSkill(skill) });
}

export async function deleteSkill(req, res) {
  const skill = await Skill.findOne({ _id: req.validated.params.id, userId: req.user._id });
  if (!skill) throw notFound();

  const inUse = await Exchange.exists({
    status: { $in: ["pending", "accepted"] },
    $or: [{ offeredSkill: skill._id }, { targetSkill: skill._id }]
  });
  if (inUse) throw new ApiError(409, "SKILL_IN_USE", "Skill is used by an active exchange");

  await skill.deleteOne();

  res.status(204).end();
}
