import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "id must be a valid ObjectId");

const optionalName = (label) => z.string({ invalid_type_error: `${label} must be a string` })
  .trim()
  .min(1, `${label} is required`)
  .max(60, `${label} must be at most 60 characters`)
  .optional();

export const currentUserUpdateSchema = z.object({
  firstName: optionalName("First name"),
  lastName: optionalName("Last name"),
  bio: z.string({ invalid_type_error: "Bio must be a string" }).trim().max(500, "Bio must be at most 500 characters").optional(),
  university: z.string({ invalid_type_error: "University must be a string" }).trim().max(120, "University must be at most 120 characters").optional(),
  city: z.string({ invalid_type_error: "City must be a string" }).trim().max(80, "City must be at most 80 characters").optional(),
  profilePicture: z.string({ invalid_type_error: "Profile picture must be a string" })
    .trim()
    .max(500, "Profile picture must be at most 500 characters")
    .refine((value) => value === "" || /^https:\/\//i.test(value), "Profile picture must be an HTTPS URL or empty")
    .optional()
});

export const userIdParamsSchema = z.object({ id: objectId });
