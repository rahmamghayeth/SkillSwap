import { ZodError } from "zod";
import ApiError from "../utils/ApiError.js";

function zodErrors(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join(".") || "request",
    message: issue.message
  }));
}

export default function errorHandler(error, _req, res, _next) {
  let normalized = error;

  if (error instanceof ZodError) {
    normalized = new ApiError(400, "VALIDATION_ERROR", "Validation failed", zodErrors(error));
  } else if (error?.name === "ValidationError") {
    const errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
    normalized = new ApiError(400, "VALIDATION_ERROR", "Validation failed", errors);
  } else if (error?.name === "CastError") {
    normalized = new ApiError(400, "VALIDATION_ERROR", "Validation failed", [{
      field: error.path || "request",
      message: "Invalid value"
    }]);
  } else if (error?.code === 11000) {
    const isEmail = Boolean(error.keyPattern?.email || error.keyValue?.email);
    const isDuplicateSkill = Boolean(error.keyPattern?.nameKey || error.keyValue?.nameKey);
    const isDuplicateExchange = Boolean(error.keyPattern?.activeKey || error.keyValue?.activeKey);
    normalized = new ApiError(
      409,
      isEmail ? "EMAIL_TAKEN" : isDuplicateSkill ? "DUPLICATE_SKILL" : isDuplicateExchange ? "DUPLICATE_EXCHANGE" : "CONFLICT",
      isEmail ? "Email is already registered" : isDuplicateSkill ? "A skill with this name and type already exists" : isDuplicateExchange ? "An active exchange already exists" : "Conflict"
    );
  } else if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    normalized = new ApiError(400, "VALIDATION_ERROR", "Validation failed", [{
      field: "body",
      message: "Malformed JSON"
    }]);
  }

  if (!(normalized instanceof ApiError)) {
    console.error("Unhandled error:", error?.message || "Unknown error");
    normalized = new ApiError(500, "INTERNAL_ERROR", "Internal server error");
  }

  const response = { message: normalized.message, code: normalized.code };
  if (normalized.errors?.length) {
    response.errors = normalized.errors;
  }
  res.status(normalized.status).json(response);
}
