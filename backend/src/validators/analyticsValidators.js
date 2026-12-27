import { z } from "zod";

const emptyBody = z.object({});
const emptyParams = z.object({});

export const analyticsQuerySchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({}),
});

export const revenueReportSchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({
    period: z.enum(["week", "month", "year"]).default("month"),
  }),
});
