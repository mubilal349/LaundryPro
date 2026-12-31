import { z } from "zod";

const fulfillmentTypes = ["PICKUP", "DELIVERY"];

const fulfillmentStatuses = [
  "SCHEDULED",
  "ASSIGNED",
  "IN_TRANSIT",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
];

const emptyParams = z.object({});
const emptyBody = z.object({});
const emptyQuery = z.object({});

const fulfillmentIdParams = z.object({
  fulfillmentId: z.string().trim().min(1).max(100),
});

const futureDateSchema = z
  .string()
  .datetime({ offset: true })
  .refine(
    (value) => new Date(value).getTime() > Date.now(),
    "Schedule must be in the future.",
  );

const notesSchema = z.string().max(1000).optional();

const assignmentReasonSchema = z.string().trim().max(1000).optional();

export const createFulfillmentSchema = z.object({
  body: z
    .object({
      orderId: z.string().trim().min(1).max(100),
      addressId: z.string().trim().min(1).max(100).nullable().optional(),
      type: z.enum(fulfillmentTypes),
      scheduledAt: futureDateSchema,
      notes: notesSchema,
    })
    .superRefine((data, ctx) => {
      if (data.type === "DELIVERY" && !data.addressId) {
        ctx.addIssue({
          code: "custom",
          path: ["addressId"],
          message: "A delivery address is required.",
        });
      }
    }),
  params: emptyParams,
  query: emptyQuery,
});

export const fulfillmentIdSchema = z.object({
  body: emptyBody,
  params: fulfillmentIdParams,
  query: emptyQuery,
});

export const adminFulfillmentsQuerySchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({
    status: z.enum(fulfillmentStatuses).optional(),
    type: z.enum(fulfillmentTypes).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }),
});

export const assignStaffSchema = z.object({
  body: z.object({
    staffId: z.string().trim().min(1).max(100),
    reason: assignmentReasonSchema,
  }),
  params: fulfillmentIdParams,
  query: emptyQuery,
});

export const updateFulfillmentScheduleSchema = z.object({
  body: z.object({
    scheduledAt: futureDateSchema,
    notes: notesSchema,
  }),
  params: fulfillmentIdParams,
  query: emptyQuery,
});

export const updateFulfillmentStatusSchema = z.object({
  body: z.object({
    status: z.enum(fulfillmentStatuses),
    notes: notesSchema,
  }),
  params: fulfillmentIdParams,
  query: emptyQuery,
});

// Customer requests or regenerates their fulfillment OTP.
export const requestFulfillmentOtpSchema = z.object({
  body: emptyBody,
  params: fulfillmentIdParams,
  query: emptyQuery,
});

// Assigned staff submits the six-digit OTP.
export const verifyFulfillmentOtpSchema = z.object({
  body: z.object({
    code: z.string().regex(/^\d{6}$/, "OTP must contain exactly six digits."),
  }),
  params: fulfillmentIdParams,
  query: emptyQuery,
});
