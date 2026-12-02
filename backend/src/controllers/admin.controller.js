import User from "../models/User.js";
import Skill from "../models/Skill.js";
import Exchange from "../models/Exchange.js";
import Report from "../models/Report.js";
import ApiError from "../utils/ApiError.js";
import { toAdminUser, toExchange, toReport } from "../utils/serializers.js";
import { disconnectUser } from "../sockets/emitter.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getDashboard(req, res) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [
    totalUsers,
    students,
    suspendedUsers,
    newUsers,
    totalSkills,
    offeredSkills,
    wantedSkills,
    exchangeCounts,
    openReports
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "student" }),
    User.countDocuments({ status: "suspended" }),
    User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    Skill.countDocuments(),
    Skill.countDocuments({ type: "offered" }),
    Skill.countDocuments({ type: "wanted" }),
    Exchange.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]),
    Report.countDocuments({ status: "open" })
  ]);

  const exchanges = {
    total: 0,
    pending: 0,
    accepted: 0,
    rejected: 0,
    cancelled: 0,
    completed: 0
  };
  for (const { _id: status, count } of exchangeCounts) {
    if (Object.hasOwn(exchanges, status)) exchanges[status] = count;
    exchanges.total += count;
  }

  res.json({
    stats: {
      users: {
        total: totalUsers,
        students,
        suspended: suspendedUsers,
        newLast7Days: newUsers
      },
      skills: {
        total: totalSkills,
        offered: offeredSkills,
        wanted: wantedSkills
      },
      exchanges,
      reports: { open: openReports },
      reviews: { total: 0 }
    }
  });
}

export async function listUsers(req, res) {
  const { q, status, role, page, limit } = req.validated.query;
  const filters = {};

  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filters.$or = [{ firstName: pattern }, { lastName: pattern }, { email: pattern }];
  }
  if (status) filters.status = status;
  if (role) filters.role = role;

  const [users, total] = await Promise.all([
    User.find(filters).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filters)
  ]);

  res.json({
    users: users.map(toAdminUser),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
}

export async function listExchanges(req, res) {
  const { status, page, limit } = req.validated.query;
  const filters = status ? { status } : {};
  const userFields = "firstName lastName profilePicture university city";

  const [exchanges, total] = await Promise.all([
    Exchange.find(filters)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate([
        { path: "requesterId", select: userFields },
        { path: "receiverId", select: userFields }
      ]),
    Exchange.countDocuments(filters)
  ]);

  res.json({
    exchanges: exchanges.map((exchange) => toExchange(exchange, null)),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
}

export async function listReports(req, res) {
  const { status, page, limit } = req.validated.query;
  const filters = status ? { status } : {};
  const userFields = "firstName lastName profilePicture university city status";

  const [reports, total] = await Promise.all([
    Report.find(filters)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate([
        { path: "reporterId", select: userFields },
        { path: "reportedUserId", select: userFields },
        { path: "resolvedBy", select: userFields }
      ]),
    Report.countDocuments(filters)
  ]);

  res.json({
    reports: reports.map(toReport),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}

export async function updateReport(req, res) {
  const { id } = req.validated.params;
  const { status, resolutionNote } = req.validated.body;
  const report = await Report.findOneAndUpdate(
    { _id: id, status: "open" },
    { $set: { status, resolutionNote: resolutionNote || "", resolvedBy: req.user._id, resolvedAt: new Date() } },
    { new: true }
  );

  if (!report) {
    if (await Report.exists({ _id: id })) throw new ApiError(409, "INVALID_TRANSITION", "Report has already been processed");
    throw new ApiError(404, "NOT_FOUND", "Report not found");
  }

  await report.populate([
    { path: "reporterId", select: "firstName lastName profilePicture university city status" },
    { path: "reportedUserId", select: "firstName lastName profilePicture university city status" },
    { path: "resolvedBy", select: "firstName lastName profilePicture university city status" }
  ]);
  res.json({ report: toReport(report) });
}

export async function updateUser(req, res) {
  const { id } = req.validated.params;
  const { status, reason } = req.validated.body;
  const user = await User.findById(id);

  if (!user) {
    throw new ApiError(404, "NOT_FOUND", "User not found");
  }

  if (user._id.equals(req.user._id) || user.role === "admin") {
    throw new ApiError(403, "FORBIDDEN", "Forbidden");
  }

  if (status === "suspended") {
    user.status = "suspended";
    user.suspendedAt = new Date();
    user.suspensionReason = reason || "";
  } else {
    user.status = "active";
    user.suspendedAt = null;
    user.suspensionReason = "";
  }

  await user.save();
  if (status === "suspended") disconnectUser(user._id);
  res.json({ user: toAdminUser(user) });
}
