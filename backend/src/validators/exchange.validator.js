import { z } from "zod";

const objectId = (field) => z.string({ required_error: `${field} is required`, invalid_type_error: `${field} must be a valid ObjectId` })
  .regex(/^[a-f\d]{24}$/i, `${field} must be a valid ObjectId`);
const positiveInteger = (label, fallback, max) => z.coerce.number({ invalid_type_error: `${label} must be a number` })
  .int(`${label} must be an integer`).min(1, `${label} must be between 1 and ${max}`).max(max, `${label} must be between 1 and ${max}`)
  .optional().default(fallback);

export const createExchangeSchema = z.object({
  targetSkillId: objectId("targetSkillId"),
  offeredSkillId: objectId("offeredSkillId"),
  message: z.string({ invalid_type_error: "message must be a string" }).trim().max(500, "message must be at most 500 characters").optional()
});

export const listExchangesSchema = z.object({
  status: z.enum(["pending", "accepted", "rejected", "cancelled", "completed"], { invalid_type_error: "status is invalid" }).optional(),
  direction: z.enum(["sent", "received"], { invalid_type_error: "direction is invalid" }).optional().transform((value) => value ?? "both"),
  page: positiveInteger("page", 1, 2147483647),
  limit: positiveInteger("limit", 20, 50)
});

export const exchangeIdParamsSchema = z.object({ id: objectId("id") });
export const completeExchangeParamsSchema = exchangeIdParamsSchema;
export const updateExchangeSchema = z.object({ status: z.enum(["accepted", "rejected", "cancelled"], { invalid_type_error: "status is invalid" }) });
