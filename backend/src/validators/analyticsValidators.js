import { z } from "zod";

const emptyBody = z.object({}).default({});
const emptyParams = z.object({}).default({});
const emptyQuery = z.object({}).default({});

export const analyticsQuerySchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: emptyQuery,
});

export const revenueReportSchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({
    period: z.enum(["week", "month", "year"]).default("month"),
  }).default({}),
});
