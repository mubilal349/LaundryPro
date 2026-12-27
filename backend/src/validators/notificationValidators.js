import { z } from "zod";

const emptyBody = z.object({});
const emptyParams = z.object({});

const notificationIdParams = z.object({
  notificationId: z.string().trim().min(1).max(100),
});

export const notificationListSchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    unreadOnly: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
  }),
});

export const notificationIdSchema = z.object({
  body: emptyBody,
  params: notificationIdParams,
  query: z.object({}),
});

export const notificationActionSchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({}),
});
