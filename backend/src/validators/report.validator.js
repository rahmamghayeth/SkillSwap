import { z } from "zod";

const objectId = (field) => z.string({ required_error: `${field} is required`, invalid_type_error: `${field} must be a valid ObjectId` })
  .regex(/^[a-f\d]{24}$/i, `${field} must be a valid ObjectId`);

export const createReportSchema = z.object({
  reportedUserId: objectId("reportedUserId"),
  reason: z.enum(["spam", "harassment", "inappropriate_content", "fake_profile", "other"], { invalid_type_error: "reason is invalid" }),
  description: z.string({ invalid_type_error: "description must be a string" }).trim().max(1000, "description must be at most 1000 characters").optional()
});
