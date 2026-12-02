import { z } from "zod";

const requiredText = (label, max) => z.string({
  required_error: `${label} is required`,
  invalid_type_error: `${label} must be a string`
}).trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);

const email = z.string({
  required_error: "Email is required",
  invalid_type_error: "Email must be a string"
}).trim().toLowerCase().email("Email must be valid").max(254, "Email must be at most 254 characters");

const password = z.string({
  required_error: "Password is required",
  invalid_type_error: "Password must be a string"
}).min(8, "Password must be at least 8 characters").max(72, "Password must be at most 72 characters");

export const registerSchema = z.object({
  firstName: requiredText("First name", 60),
  lastName: requiredText("Last name", 60),
  email,
  password,
  university: z.string({ invalid_type_error: "University must be a string" }).trim().max(120, "University must be at most 120 characters").optional(),
  city: z.string({ invalid_type_error: "City must be a string" }).trim().max(80, "City must be at most 80 characters").optional()
});

export const loginSchema = z.object({ email, password });
