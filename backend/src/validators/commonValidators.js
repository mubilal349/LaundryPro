import { z } from "zod";

export const idSchema = z
  .string()
  .trim()
  .min(1, "ID is required.")
  .max(100, "ID is too long.");

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const dateSchema = z.string().datetime({ offset: true });

export const nonEmptyStringSchema = z
  .string()
  .trim()
  .min(1, "This field cannot be empty.")
  .max(255);
