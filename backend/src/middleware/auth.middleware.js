import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { extractToken, verifyToken } from "../utils/token.js";

export async function resolveUserFromToken(token) {
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, "UNAUTHENTICATED", "Authentication required");
  }

  if (!payload?.sub || !/^[a-f\d]{24}$/i.test(payload.sub)) {
    throw new ApiError(401, "UNAUTHENTICATED", "Authentication required");
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Authentication required");
  if (user.status === "suspended") throw new ApiError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
  return user;
}

export async function requireAuth(req, _res, next) {
  const credential = extractToken(req);
  if (!credential) {
    next(new ApiError(401, "UNAUTHENTICATED", "Authentication required"));
    return;
  }

  try {
    req.user = await resolveUserFromToken(credential.token);
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new ApiError(403, "FORBIDDEN", "Forbidden"));
      return;
    }
    next();
  };
}
