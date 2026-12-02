import { Router } from "express";
import rateLimit from "express-rate-limit";
import { create, history } from "../controllers/message.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { createMessageSchema, messageHistoryParamsSchema, messageHistoryQuerySchema } from "../validators/message.validator.js";
import ApiError from "../utils/ApiError.js";

const router = Router();
const configuredLimit = Number.parseInt(process.env.MESSAGE_RATE_LIMIT_MAX || "30", 10);
const messageRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: Number.isInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 30,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new ApiError(429, "RATE_LIMITED", "Too many requests"))
});

router.use(requireAuth);
router.get("/:conversationId", validate({ params: messageHistoryParamsSchema, query: messageHistoryQuerySchema }), history);
router.post("/", messageRateLimit, validate({ body: createMessageSchema }), create);

export default router;
