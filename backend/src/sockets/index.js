import { Server } from "socket.io";
import { resolveUserFromToken } from "../middleware/auth.middleware.js";
import { COOKIE_NAME } from "../utils/token.js";
import { setIO } from "./emitter.js";

function cookieValue(header, name) {
  if (!header) return null;
  for (const pair of header.split(";")) {
    const [key, ...value] = pair.trim().split("=");
    if (key === name) {
      try {
        return decodeURIComponent(value.join("="));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function socketError(code) {
  const error = new Error(code);
  error.data = { code };
  return error;
}

export function initSockets(httpServer, { allowedOrigins }) {
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
    serveClient: false,
    maxHttpBufferSize: 10000
  });

  io.use(async (socket, next) => {
    const bearerToken = socket.handshake.auth?.token;
    const token = typeof bearerToken === "string" && bearerToken ? bearerToken : cookieValue(socket.handshake.headers.cookie, COOKIE_NAME);
    const source = bearerToken ? "bearer" : "cookie";
    if (!token) return next(socketError("UNAUTHENTICATED"));
    if (source === "cookie" && !allowedOrigins.includes(socket.handshake.headers.origin)) return next(socketError("ORIGIN_NOT_ALLOWED"));

    try {
      const user = await resolveUserFromToken(token);
      if (user.role !== "student") return next(socketError("FORBIDDEN"));
      socket.data.userId = String(user._id);
      socket.join(`user:${socket.data.userId}`);
      return next();
    } catch (error) {
      return next(socketError(error.code === "ACCOUNT_SUSPENDED" ? "ACCOUNT_SUSPENDED" : "UNAUTHENTICATED"));
    }
  });

  setIO(io);
  return io;
}
