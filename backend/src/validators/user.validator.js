import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "id must be a valid ObjectId");

const optionalName = (label) => z.string({ invalid_type_error: `${label} must be a string` })
  .trim()
  .min(1, `${label} is required`)
  .max(60, `${label} must be at most 60 characters`)
  .optional();

const profilePicture = z.string({ invalid_type_error: "Profile picture must be a string" })
  .trim()
  .max(1400000, "Profile picture must be at most 1 MB")
  .refine(
    (value) => value === "" || /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(value) || /^https:\/\//i.test(value),
    "Profile picture must be a PNG, JPEG, or WebP image"
  )
  .optional();

export const currentUserUpdateSchema = z.object({
  firstName: optionalName("First name"),
  lastName: optionalName("Last name"),
  bio: z.string({ invalid_type_error: "Bio must be a string" }).trim().max(500, "Bio must be at most 500 characters").optional(),
  university: z.string({ invalid_type_error: "University must be a string" }).trim().max(120, "University must be at most 120 characters").optional(),
  city: z.string({ invalid_type_error: "City must be a string" }).trim().max(80, "City must be at most 80 characters").optional(),
  profilePicture
});

export const userIdParamsSchema = z.object({ id: objectId });
