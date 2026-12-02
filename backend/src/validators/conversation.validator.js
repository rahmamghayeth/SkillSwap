import { z } from "zod";

const objectId = (field) => z.string({ required_error: `${field} is required`, invalid_type_error: `${field} must be a valid ObjectId` })
  .regex(/^[a-f\d]{24}$/i, `${field} must be a valid ObjectId`);
const positiveInteger = (label, fallback, max) => z.coerce.number({ invalid_type_error: `${label} must be a number` })
  .int(`${label} must be an integer`).min(1, `${label} must be between 1 and ${max}`).max(max, `${label} must be between 1 and ${max}`)
  .optional().default(fallback);

export const createConversationSchema = z.object({ participantId: objectId("participantId") });
export const conversationIdParamsSchema = z.object({ id: objectId("id") });
export const listConversationsSchema = z.object({ page: positiveInteger("page", 1, 2147483647), limit: positiveInteger("limit", 20, 50) });
