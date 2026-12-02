import { z } from "zod";

export const skillCategories = ["technology", "music", "languages", "art_design", "sports", "cooking", "sciences", "literature", "other"];
const skillTypes = ["offered", "wanted"];
const skillLevels = ["beginner", "intermediate", "advanced", "expert"];
const availabilityDays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const timeSlots = ["morning", "afternoon", "evening", "flexible"];

const requiredText = (label, max) => z.string({
  required_error: `${label} is required`,
  invalid_type_error: `${label} must be a string`
}).trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);

const optionalText = (label, max) => z.string({ invalid_type_error: `${label} must be a string` })
  .trim()
  .max(max, `${label} must be at most ${max} characters`)
  .optional();

const availabilitySchema = z.object({
  days: z.array(z.enum(availabilityDays, { invalid_type_error: "Availability day is invalid" }))
    .refine((value) => new Set(value).size === value.length, "Availability days must be unique")
    .optional()
    .default([]),
  timeSlot: z.enum(timeSlots, { invalid_type_error: "Availability time slot is invalid" }).optional().default("flexible")
});

const category = z.enum(skillCategories, { invalid_type_error: "Category is invalid" });
const type = z.enum(skillTypes, { invalid_type_error: "Type is invalid" });
const level = z.enum(skillLevels, { invalid_type_error: "Level is invalid" });

export const createSkillSchema = z.object({
  name: requiredText("Name", 100),
  title: requiredText("Title", 120),
  description: optionalText("Description", 1000),
  category,
  type,
  level: level.optional(),
  exchangeInReturn: optionalText("Exchange in return", 300),
  availability: availabilitySchema.optional()
});

export const updateSkillSchema = z.object({
  name: requiredText("Name", 100).optional(),
  title: requiredText("Title", 120).optional(),
  description: optionalText("Description", 1000),
  category: category.optional(),
  level: level.optional(),
  exchangeInReturn: optionalText("Exchange in return", 300),
  availability: availabilitySchema.optional()
});

const positiveInteger = (label, fallback, max) => z.string({ invalid_type_error: `${label} must be a number` })
  .regex(/^\d+$/, `${label} must be a positive integer`)
  .transform(Number)
  .refine((value) => value >= 1 && value <= max, `${label} must be between 1 and ${max}`)
  .optional()
  .default(fallback);

export const listSkillsSchema = z.object({
  q: z.string({ invalid_type_error: "q must be a string" }).trim().max(100, "q must be at most 100 characters").optional(),
  category: category.optional(),
  type: type.optional(),
  level: level.optional(),
  userId: z.string().regex(/^[a-f\d]{24}$/i, "userId must be a valid ObjectId").optional(),
  mine: z.enum(["true", "false"], { invalid_type_error: "mine must be true or false" }).optional().default("false").transform((value) => value === "true"),
  page: positiveInteger("page", "1", 2147483647),
  limit: positiveInteger("limit", "20", 50)
});

export const skillIdParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "id must be a valid ObjectId")
});
