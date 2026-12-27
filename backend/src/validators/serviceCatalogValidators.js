import { z } from "zod";

const emptyBody = z.object({});
const emptyParams = z.object({});
const emptyQuery = z.object({});

const categoryIdParams = z.object({
  categoryId: z.string().trim().min(1).max(100),
});

const serviceIdParams = z.object({
  serviceId: z.string().trim().min(1).max(100),
});

const requiredText = (maxLength) => z.string().trim().min(1).max(maxLength);

const optionalText = (maxLength) =>
  z.string().max(maxLength).nullable().optional();

const imageUrlSchema = optionalText(2048);

const categoryFields = {
  name: requiredText(100),
  description: optionalText(1000),
  imageUrl: imageUrlSchema,
  isActive: z.boolean().optional(),
};

const createCategoryBody = z
  .object(categoryFields)
  .strict()
  .required({ name: true });

const updateCategoryBody = z
  .object({
    ...categoryFields,
    name: categoryFields.name.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one category field to update.",
  );

const priceSchema = z
  .union([z.number().finite(), z.string().trim().min(1)])
  .refine((value) => {
    const price = Number(value);
    return Number.isFinite(price) && price > 0 && price <= 99999999;
  }, "Price must be a positive valid number.");

const serviceFields = {
  categoryId: requiredText(100),
  name: requiredText(150),
  description: optionalText(1000),
  imageUrl: imageUrlSchema,
  pricePerUnit: priceSchema,
  unit: z.enum(["PER_KG", "PER_ITEM", "PER_LOAD"]),
  estimatedHours: z.number().int().min(1).max(8760),
  isActive: z.boolean(),
};

const createServiceBody = z
  .object({
    ...serviceFields,
    description: serviceFields.description,
    imageUrl: serviceFields.imageUrl,
    isActive: serviceFields.isActive.optional(),
  })
  .strict();

const updateServiceBody = z
  .object({
    ...serviceFields,
    categoryId: serviceFields.categoryId.optional(),
    name: serviceFields.name.optional(),
    pricePerUnit: serviceFields.pricePerUnit.optional(),
    unit: serviceFields.unit.optional(),
    estimatedHours: serviceFields.estimatedHours.optional(),
    description: serviceFields.description,
    imageUrl: serviceFields.imageUrl,
    isActive: serviceFields.isActive.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one service field to update.",
  );

const serviceQuery = z.object({
  categoryId: z.string().trim().min(1).max(100).optional(),
  search: z.string().max(100).optional(),
});

export const serviceCatalogReadSchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: emptyQuery,
});

export const categoryIdSchema = z.object({
  body: emptyBody,
  params: categoryIdParams,
  query: emptyQuery,
});

export const createCategorySchema = z.object({
  body: createCategoryBody,
  params: emptyParams,
  query: emptyQuery,
});

export const updateCategorySchema = z.object({
  body: updateCategoryBody,
  params: categoryIdParams,
  query: emptyQuery,
});

export const serviceIdSchema = z.object({
  body: emptyBody,
  params: serviceIdParams,
  query: emptyQuery,
});

export const createServiceSchema = z.object({
  body: createServiceBody,
  params: emptyParams,
  query: emptyQuery,
});

export const updateServiceSchema = z.object({
  body: updateServiceBody,
  params: serviceIdParams,
  query: emptyQuery,
});

export const serviceListSchema = z.object({
  body: emptyBody,
  params: emptyParams,
  query: serviceQuery,
});
