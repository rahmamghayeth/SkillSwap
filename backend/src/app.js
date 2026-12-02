import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import userRoutes from "./routes/user.routes.js";
import skillRoutes from "./routes/skill.routes.js";
import matchingRoutes from "./routes/matching.routes.js";
import exchangeRoutes from "./routes/exchange.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import messageRoutes from "./routes/message.routes.js";
import reportRoutes from "./routes/report.routes.js";
import originCheck from "./middleware/origin.middleware.js";
import errorHandler from "./middleware/error.middleware.js";
import ApiError from "./utils/ApiError.js";

const app = express();
function trustProxyValue(value) {
  if (value === "true") return true;
  if (value === "false" || value === undefined || value === "") return false;
  const count = Number.parseInt(value, 10);
  return Number.isInteger(count) && count >= 0 ? count : false;
}
app.set("trust proxy", trustProxyValue(process.env.TRUST_PROXY));
export const clientOrigins = (process.env.CLIENT_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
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
const generalLimit = Number.parseInt(process.env.GENERAL_RATE_LIMIT_MAX || "300", 10);

app.use(helmet());
app.use(cookieParser());
app.use(cors({
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin));
  },
  credentials: true
}));
app.use(express.json({ limit: "1mb" }));
if (process.env.NODE_ENV !== "test") {
  app.use((req, res, next) => {
    const started = performance.now();
    res.on("finish", () => console.log(`${req.method} ${req.path} ${res.statusCode} ${Math.round(performance.now() - started)}ms`));
    next();
  });
}
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number.isInteger(generalLimit) && generalLimit > 0 ? generalLimit : 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new ApiError(429, "RATE_LIMITED", "Too many requests"))
}));
app.use(originCheck(clientOrigins));
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "skillswap-api" }));
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/users", userRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/exchanges", exchangeRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/reports", reportRoutes);

app.use((_req, _res, next) => next(new ApiError(404, "NOT_FOUND", "Route not found")));

app.use(errorHandler);

export default app;
