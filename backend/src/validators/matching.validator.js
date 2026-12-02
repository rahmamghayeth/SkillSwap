import { z } from "zod";

const positiveInteger = (label, fallback, max) => z.coerce.number({ invalid_type_error: `${label} must be a number` })
  .int(`${label} must be an integer`)
  .min(1, `${label} must be between 1 and ${max}`)
  .max(max, `${label} must be between 1 and ${max}`)
  .optional()
  .default(fallback);

export const matchingQuerySchema = z.object({
  mutualOnly: z.enum(["true", "false"], { invalid_type_error: "mutualOnly must be true or false" })
    .optional()
    .default("false")
    .transform((value) => value === "true"),
  page: positiveInteger("page", 1, 2147483647),
  limit: positiveInteger("limit", 20, 50)
});
