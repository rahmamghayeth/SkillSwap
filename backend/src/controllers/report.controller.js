import Report from "../models/Report.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

export async function create(req, res) {
  if (req.user.role !== "student") throw new ApiError(403, "FORBIDDEN", "Forbidden");

  const { reportedUserId, reason, description } = req.validated.body;
  if (req.user._id.equals(reportedUserId)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Validation failed", [{
      field: "reportedUserId",
      message: "You cannot report yourself"
    }]);
  }

  const reportedUser = await User.findOne({ _id: reportedUserId, role: "student", status: "active" }).select("_id");
  if (!reportedUser) throw new ApiError(404, "NOT_FOUND", "User not found");

  const existing = await Report.exists({
    reporterId: req.user._id,
    reportedUserId,
    status: "open"
  });
  if (existing) throw new ApiError(409, "DUPLICATE_REPORT", "An open report already exists");

  const report = await Report.create({
    reporterId: req.user._id,
    reportedUserId,
    reason,
    description: description || ""
  });
  res.status(201).json({ report: { id: String(report._id), status: report.status } });
}
