import { z } from "zod";

export const MAX_REQUESTS = 10;

export const skillRequestSchema = z.object({
  skill: z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(2, "Type the skill you want to learn").max(60, "Keep it under 60 characters"))
    .refine((s) => /\p{L}/u.test(s) && !/https?:|www\.|@/i.test(s), "Type just the name of a skill, such as video editing"),
});
