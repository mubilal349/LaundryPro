import { prisma } from "../config/prisma.js";

const categorySelect = {
  id: true,
  name: true,
  description: true,
  imageUrl: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

const serviceInclude = {
  category: {
    select: {
      id: true,
      name: true,
      imageUrl: true,
      isActive: true,
    },
  },
};

const formatService = (service) => ({
  ...service,
  pricePerUnit: Number(service.pricePerUnit),
});

export const serviceCatalogService = {
  // ==========================================
  // CATEGORIES
  // ==========================================

  getCategories: async (includeInactive = false) => {
    return prisma.serviceCategory.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { name: "asc" },
      select: {
        ...categorySelect,
        _count: {
          select: {
            services: {
              where: includeInactive ? {} : { isActive: true },
            },
          },
        },
      },
    });
  },

  getCategoryById: async (categoryId, includeInactive = false) => {
    return prisma.serviceCategory.findFirst({
      where: {
        id: categoryId,
        ...(includeInactive ? {} : { isActive: true }),
      },
      select: {
        ...categorySelect,
        services: {
          where: includeInactive ? {} : { isActive: true },
          orderBy: { name: "asc" },
        },
      },
    });
  },

  createCategory: async (data) => {
    return prisma.serviceCategory.create({
      data,
      select: categorySelect,
    });
  },

  updateCategory: async (categoryId, data) => {
    const existing = await prisma.serviceCategory.findUnique({
      where: { id: categoryId },
    });

    if (!existing) return null;

    return prisma.serviceCategory.update({
      where: { id: categoryId },
      data,
      select: categorySelect,
    });
  },

  deleteCategory: async (categoryId) => {
    const category = await prisma.serviceCategory.findUnique({
      where: { id: categoryId },
      include: {
        _count: {
          select: { services: true },
        },
      },
    });

    if (!category) return null;

    if (category._count.services > 0) {
      return { conflict: true };
    }

    await prisma.serviceCategory.delete({
      where: { id: categoryId },
    });

    return { deleted: true };
  },

  // ==========================================
  // SERVICES
  // ==========================================

  getServices: async ({ categoryId, search, includeInactive = false }) => {
    const where = {
      ...(includeInactive ? {} : { isActive: true }),

      ...(categoryId ? { categoryId } : {}),

      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                description: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),

      category: includeInactive ? {} : { isActive: true },
    };

    const services = await prisma.service.findMany({
      where,
      include: serviceInclude,
      orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    });

    return services.map(formatService);
  },

  getServiceById: async (serviceId, includeInactive = false) => {
    const service = await prisma.service.findFirst({
      where: {
        id: serviceId,
        ...(includeInactive ? {} : { isActive: true }),
        category: includeInactive ? {} : { isActive: true },
      },
      include: serviceInclude,
    });

    return service ? formatService(service) : null;
  },

  createService: async (data) => {
    const category = await prisma.serviceCategory.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      return { categoryNotFound: true };
    }

    if (!category.isActive) {
      return { categoryInactive: true };
    }

    const service = await prisma.service.create({
      data,
      include: serviceInclude,
    });

    return formatService(service);
  },

  updateService: async (serviceId, data) => {
    const existing = await prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!existing) return null;

    if (data.categoryId) {
      const category = await prisma.serviceCategory.findUnique({
        where: { id: data.categoryId },
      });

      if (!category) return { categoryNotFound: true };
      if (!category.isActive) return { categoryInactive: true };
    }

    const service = await prisma.service.update({
      where: { id: serviceId },
      data,
      include: serviceInclude,
    });

    return formatService(service);
  },

  deactivateService: async (serviceId) => {
    const existing = await prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!existing) return null;

    const service = await prisma.service.update({
      where: { id: serviceId },
      data: { isActive: false },
      include: serviceInclude,
    });

    return formatService(service);
  },
};
