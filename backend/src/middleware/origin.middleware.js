import ApiError from "../utils/ApiError.js";
import { COOKIE_NAME } from "../utils/token.js";

const stateChangingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isAllowedBrowserOrigin(origin, clientOrigins) {
  if (!origin) return false;
  if (clientOrigins.includes(origin)) return true;
  if (process.env.NODE_ENV === "production") return false;

  try {
    const url = new URL(origin);
    return url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  } catch {
    return false;
  }
}

export default function originCheck(clientOrigins) {
  return (req, _res, next) => {
    const hasCookie = Boolean(req.cookies?.[COOKIE_NAME]);
    const hasAuthorization = Boolean(req.get("authorization"));

    if (!stateChangingMethods.has(req.method) || !hasCookie || hasAuthorization) {
      next();
      return;
    }

    const origin = req.get("origin");
    if (!isAllowedBrowserOrigin(origin, clientOrigins)) {
      next(new ApiError(403, "ORIGIN_NOT_ALLOWED", "Origin is not allowed"));
      return;
    }

    next();
  };
}
