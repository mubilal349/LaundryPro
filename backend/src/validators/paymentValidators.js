import { z } from "zod";

const paymentMethods = ["CASH", "CARD", "BANK_TRANSFER", "ONLINE"];

const paymentStatuses = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_PAID",
];

const emptyParams = z.object({});
const emptyBody = z.object({});
const emptyQuery = z.object({});

const paymentIdParams = z.object({
  paymentId: z.string().trim().min(1).max(100),
});

export const createPaymentSchema = z.object({
  body: z.object({
    orderId: z.string().trim().min(1).max(100),
    amount: z.coerce.number().finite().positive(),
    method: z.enum(paymentMethods),
    reference: z.string().max(255).optional(),
    notes: z.string().max(1000).optional(),
  }),
  params: emptyParams,
  query: emptyQuery,
});

export const paymentIdSchema = z.object({
  body: emptyBody,
  params: paymentIdParams,
  query: emptyQuery,
});

export const adminPaymentsQuerySchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({
    status: z.enum(paymentStatuses).optional(),
    method: z.enum(paymentMethods).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }),
});

export const updatePaymentStatusSchema = z.object({
  body: z.object({
    status: z.enum(paymentStatuses),
    transactionId: z.string().max(255).optional(),
    reference: z.string().max(255).optional(),
    notes: z.string().max(1000).optional(),
  }),
  params: paymentIdParams,
  query: emptyQuery,
});
