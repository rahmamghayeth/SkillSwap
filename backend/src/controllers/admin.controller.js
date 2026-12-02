import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { toAdminUser } from "../utils/serializers.js";
import { disconnectUser } from "../sockets/emitter.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
