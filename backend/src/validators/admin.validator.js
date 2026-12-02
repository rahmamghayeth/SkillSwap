import { z } from "zod";

const positiveInteger = (label, fallback, max) => z.string({ invalid_type_error: `${label} must be a number` })
  .regex(/^\d+$/, `${label} must be a positive integer`)
  .transform(Number)
  .refine((value) => value >= 1 && value <= max, `${label} must be between 1 and ${max}`)
  .optional()
  .default(fallback);

export const listUsersSchema = z.object({
  q: z.string({ invalid_type_error: "q must be a string" }).trim().max(100, "q must be at most 100 characters").optional(),
  status: z.enum(["active", "suspended"], { invalid_type_error: "status must be active or suspended" }).optional(),
  role: z.enum(["student", "admin"], { invalid_type_error: "role must be student or admin" }).optional(),
  page: positiveInteger("page", "1", 2147483647),
  limit: positiveInteger("limit", "20", 50)
});

export const userIdParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "id must be a valid ObjectId")
});

export const updateUserSchema = z.object({
  status: z.enum(["active", "suspended"], { invalid_type_error: "status must be active or suspended" }),
  reason: z.string({ invalid_type_error: "reason must be a string" }).trim().max(300, "reason must be at most 300 characters").optional()
});

export const listAdminExchangesSchema = z.object({
  status: z.enum(["pending", "accepted", "rejected", "cancelled", "completed"], { invalid_type_error: "status is invalid" }).optional(),
  page: positiveInteger("page", "1", 2147483647),
  limit: positiveInteger("limit", "20", 50)
});

export const listReportsSchema = z.object({
  status: z.enum(["open", "resolved", "dismissed"], { invalid_type_error: "status is invalid" }).optional(),
  page: positiveInteger("page", "1", 2147483647),
  limit: positiveInteger("limit", "20", 50)
});

export const reportIdParamsSchema = userIdParamsSchema;

export const updateReportSchema = z.object({
  status: z.enum(["resolved", "dismissed"], { invalid_type_error: "status is invalid" }),
  resolutionNote: z.string({ invalid_type_error: "resolutionNote must be a string" }).trim().max(500, "resolutionNote must be at most 500 characters").optional()
});
