import { clerkClient } from "@clerk/express";
import { prisma } from "../config/prisma.js";

const profileSelect = {
  id: true,
  clerkId: true,
  email: true,
  firstName: true,
  lastName: true,
  imageUrl: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

const addressFields = [
  "label",
  "recipientName",
  "phone",
  "addressLine1",
  "addressLine2",
  "city",
  "state",
  "postalCode",
  "instructions",
];

const normalizeAddress = (data) => {
  const result = {};

  for (const field of addressFields) {
    if (Object.hasOwn(data, field)) {
      result[field] =
        typeof data[field] === "string" ? data[field].trim() : data[field];
    }
  }

  return result;
};

export const customerService = {
  // Get customer profile
  getProfile: async (userId) => {
    return prisma.user.findUnique({
      where: { id: userId },
      select: profileSelect,
    });
  },

  // Update customer profile and synchronize Clerk
  updateProfile: async (user, data) => {
    const clerkData = {};

    if (Object.hasOwn(data, "firstName")) {
      clerkData.firstName = data.firstName;
    }

    if (Object.hasOwn(data, "lastName")) {
      clerkData.lastName = data.lastName;
    }

    if (Object.keys(clerkData).length > 0) {
      await clerkClient.users.updateUser(user.clerkId, clerkData);
    }

    return prisma.user.update({
      where: { id: user.id },
      data: clerkData,
      select: profileSelect,
    });
  },

  // Get customer addresses
  getAddresses: async (userId) => {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
  },

  // Add customer address
  createAddress: async (userId, data) => {
    const addressData = normalizeAddress(data);

    return prisma.$transaction(async (tx) => {
      const addressCount = await tx.address.count({
        where: { userId },
      });

      const shouldBeDefault = data.isDefault === true || addressCount === 0;

      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          ...addressData,
          userId,
          isDefault: shouldBeDefault,
        },
      });
    });
  },

  // Update customer address
  updateAddress: async (userId, addressId, data) => {
    return prisma.$transaction(async (tx) => {
      const existingAddress = await tx.address.findFirst({
        where: {
          id: addressId,
          userId,
        },
      });

      if (!existingAddress) {
        return null;
      }

      const addressData = normalizeAddress(data);

      if (data.isDefault === true) {
        await tx.address.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id: addressId },
        data: {
          ...addressData,
          ...(typeof data.isDefault === "boolean"
            ? { isDefault: data.isDefault }
            : {}),
        },
      });
    });
  },

  // Delete customer address
  deleteAddress: async (userId, addressId) => {
    return prisma.$transaction(async (tx) => {
      const existingAddress = await tx.address.findFirst({
        where: {
          id: addressId,
          userId,
        },
      });

      if (!existingAddress) {
        return null;
      }

      await tx.address.delete({
        where: { id: addressId },
      });

      if (existingAddress.isDefault) {
        const nextAddress = await tx.address.findFirst({
          where: { userId },
          orderBy: { createdAt: "desc" },
        });

        if (nextAddress) {
          await tx.address.update({
            where: { id: nextAddress.id },
            data: { isDefault: true },
          });
        }
      }

      return existingAddress;
    });
  },

  // Set default address
  setDefaultAddress: async (userId, addressId) => {
    return prisma.$transaction(async (tx) => {
      const address = await tx.address.findFirst({
        where: {
          id: addressId,
          userId,
        },
      });

      if (!address) {
        return null;
      }

      await tx.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });

      return tx.address.update({
        where: { id: addressId },
        data: { isDefault: true },
      });
    });
  },
};
