import { z } from "zod";

const emptyBody = z.object({});
const emptyParams = z.object({});

const addressIdParams = z.object({
  addressId: z.string().trim().min(1).max(100),
});

const requiredAddressString = z
  .string()
  .trim()
  .min(1, "This field is required.")
  .max(255, "This field cannot exceed 255 characters.");

const optionalAddressString = z
  .string()
  .max(1000, "This field cannot exceed 1000 characters.")
  .nullable()
  .optional();

const profileBody = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one profile field to update.",
  );

const addressFields = {
  label: requiredAddressString,
  recipientName: requiredAddressString,
  phone: requiredAddressString,
  addressLine1: requiredAddressString,
  city: requiredAddressString,
  addressLine2: optionalAddressString,
  state: optionalAddressString,
  postalCode: optionalAddressString,
  instructions: optionalAddressString,
  isDefault: z.boolean().optional(),
};

const createAddressBody = z
  .object({
    ...addressFields,
    label: requiredAddressString,
    recipientName: requiredAddressString,
    phone: requiredAddressString,
    addressLine1: requiredAddressString,
    city: requiredAddressString,
  })
  .strict();

const updateAddressBody = z
  .object({
    ...addressFields,
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one address field.",
  );

export const customerReadSchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({}),
});

export const updateCustomerProfileSchema = z.object({
  body: profileBody,
  params: emptyParams,
  query: z.object({}),
});

export const createCustomerAddressSchema = z.object({
  body: createAddressBody,
  params: emptyParams,
  query: z.object({}),
});

export const updateCustomerAddressSchema = z.object({
  body: updateAddressBody,
  params: addressIdParams,
  query: z.object({}),
});

export const customerAddressIdSchema = z.object({
  body: emptyBody,
  params: addressIdParams,
  query: z.object({}),
});

export const customerAddressActionSchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: z.object({}),
});
