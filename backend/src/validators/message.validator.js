import { z } from "zod";

const objectId = (field) => z.string({ required_error: `${field} is required`, invalid_type_error: `${field} must be a valid ObjectId` })
  .regex(/^[a-f\d]{24}$/i, `${field} must be a valid ObjectId`);
const positiveInteger = (label, fallback, max) => z.coerce.number({ invalid_type_error: `${label} must be a number` })
  .int(`${label} must be an integer`).min(1, `${label} must be between 1 and ${max}`).max(max, `${label} must be between 1 and ${max}`)
  .optional().default(fallback);

export const createMessageSchema = z.object({
  conversationId: objectId("conversationId"),
  content: z.string({ required_error: "content is required", invalid_type_error: "content must be a string" }).trim().min(1, "content must not be empty").max(2000, "content must be at most 2000 characters")
});
export const messageHistoryParamsSchema = z.object({ conversationId: objectId("conversationId") });
export const messageHistoryQuerySchema = z.object({ before: objectId("before").optional(), limit: positiveInteger("limit", 30, 100) });
