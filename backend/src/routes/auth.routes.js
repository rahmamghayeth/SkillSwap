import { Router } from "express";
import rateLimit from "express-rate-limit";
import { login, register, logout, me } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";
import ApiError from "../utils/ApiError.js";

const router = Router();
const configuredLimit = Number.parseInt(process.env.AUTH_RATE_LIMIT_MAX || "10", 10);

function authRateLimit() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number.isInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 10,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new ApiError(429, "RATE_LIMITED", "Too many requests"))
  });
}

router.post("/register", authRateLimit(), validate({ body: registerSchema }), register);
router.post("/login", authRateLimit(), validate({ body: loginSchema }), login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

export default router;
