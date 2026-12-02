import jwt from "jsonwebtoken";

export const COOKIE_NAME = "skillswap_token";

function getCookieOptions(token) {
  const sameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
  if (!["lax", "strict", "none"].includes(sameSite)) {
    throw new Error("COOKIE_SAMESITE must be lax, strict, or none");
  }

  const decoded = jwt.decode(token);
  const expiresAt = decoded && typeof decoded !== "string" ? decoded.exp : undefined;
  const maxAge = expiresAt ? Math.max(0, expiresAt * 1000 - Date.now()) : 0;

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: "/",
    maxAge
  };
}

export function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
}

export function extractToken(req) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (match) {
    return { token: match[1], source: "bearer" };
  }

  const token = req.cookies?.[COOKIE_NAME];
  return token ? { token, source: "cookie" } : null;
}

export function isMobileClient(req) {
  return (req.get("X-Client-Platform") || "").toLowerCase() === "mobile";
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, getCookieOptions(token));
}

export function clearAuthCookie(res) {
  const sameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
  if (!["lax", "strict", "none"].includes(sameSite)) {
    throw new Error("COOKIE_SAMESITE must be lax, strict, or none");
  }

  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: "/"
  });
}
