import { z } from "zod";

const orderStatuses = [
  "DRAFT",
  "PENDING",
  "CONFIRMED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "PROCESSING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const paymentStatuses = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_PAID",
];

const orderIdParams = z.object({
  orderId: z.string().trim().min(1).max(100),
});

const emptyParams = z.object({});
const emptyBody = z.object({});
const emptyQuery = z.object({});

const paginationQuery = z
  .object({
    search: z.string().trim().max(100).optional(),
    status: z.enum(orderStatuses).optional(),
    paymentStatus: z.enum(paymentStatuses).optional(),
    dateFrom: z
      .string()
      .trim()
      .optional()
      .refine(
        (value) =>
          value === undefined ||
          (Number.isFinite(Date.parse(value)) &&
            /^\d{4}-\d{2}-\d{2}$/.test(value)),
        "Start date must be a valid date in YYYY-MM-DD format.",
      ),
    dateTo: z
      .string()
      .trim()
      .optional()
      .refine(
        (value) =>
          value === undefined ||
          (Number.isFinite(Date.parse(value)) &&
            /^\d{4}-\d{2}-\d{2}$/.test(value)),
        "End date must be a valid date in YYYY-MM-DD format.",
      ),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .superRefine((query, ctx) => {
    if (
      query.dateFrom &&
      query.dateTo &&
      new Date(query.dateFrom) > new Date(query.dateTo)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dateTo"],
        message: "End date must be on or after the start date.",
      });
    }
  });

const orderItemSchema = z.object({
  serviceId: z.string().trim().min(1).max(100),
  quantity: z.coerce.number().finite().positive(),
  notes: z.string().max(500).optional(),
});

export const createOrderSchema = z.object({
  body: z.object({
    addressId: z.string().trim().min(1).max(100),

    items: z
      .array(orderItemSchema)
      .min(1, "At least one order item is required.")
      .max(50)
      .superRefine((items, ctx) => {
        const serviceIds = items.map((item) => item.serviceId);

        if (new Set(serviceIds).size !== serviceIds.length) {
          ctx.addIssue({
            code: "custom",
            message: "Each service can only appear once in an order.",
          });
        }
      }),

    scheduledPickupAt: z
      .string()
      .optional()
      .refine(
        (value) =>
          value === undefined ||
          (Number.isFinite(Date.parse(value)) && new Date(value) > new Date()),
        "Scheduled pickup must be a valid future date and time.",
      ),

    customerNotes: z.string().max(1000).optional(),
  }),
  params: emptyParams,
  query: emptyQuery,
});

export const orderIdSchema = z.object({
  body: emptyBody,
  params: orderIdParams,
  query: emptyQuery,
});

export const adminOrdersQuerySchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: paginationQuery,
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    status: z.enum(orderStatuses),
    note: z.string().max(1000).optional(),
  }),
  params: orderIdParams,
  query: emptyQuery,
});
