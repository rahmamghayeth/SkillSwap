import bcrypt from "bcryptjs";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { isMobileClient, setAuthCookie, clearAuthCookie, signToken } from "../utils/token.js";
import { toUser } from "../utils/serializers.js";

const DUMMY_PASSWORD_HASH = "$2b$12$wax3//zMOVIyq5xv8p6GTOORle2vQ7pR/VGCdbC6HZ.//GpoPU6Sm";

function sendAuthenticatedResponse(req, res, status, user) {
  const token = signToken(user._id);
  if (isMobileClient(req)) {
    return res.status(status).json({ user: toUser(user), token });
  }

  setAuthCookie(res, token);
  return res.status(status).json({ user: toUser(user) });
}

export async function register(req, res) {
  const { firstName, lastName, email, password, university, city } = req.validated.body;
  const hashedPassword = await bcrypt.hash(password, 12);

  try {
    const user = await User.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      university,
      city,
      role: "student",
      status: "active"
    });
    return sendAuthenticatedResponse(req, res, 201, user);
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, "EMAIL_TAKEN", "Email is already registered");
    }
    throw error;
  }
}

export async function login(req, res) {
  const { email, password } = req.validated.body;
  const user = await User.findOne({ email }).select("+password");
  const passwordHash = user?.password || DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(password, passwordHash);

  if (!user || !passwordMatches) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  if (user.status === "suspended") {
    throw new ApiError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
  }

  return sendAuthenticatedResponse(req, res, 200, user);
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

export function me(req, res) {
  res.json({ user: toUser(req.user) });
}
