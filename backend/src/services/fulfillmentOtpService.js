import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

import { prisma } from "../config/prisma.js";

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

const TERMINAL_STATUSES = ["COMPLETED", "FAILED", "CANCELLED"];

const getOtpSecret = () => {
  const secret = process.env.OTP_HASH_SECRET;

  if (!secret || secret.length < 64) {
    throw new Error("OTP security configuration is missing or invalid.");
  }

  return secret;
};

const hashOtp = (fulfillmentId, code) => {
  return createHmac("sha256", getOtpSecret())
    .update(`${fulfillmentId}:${code}`)
    .digest("hex");
};

const safeHashCompare = (storedHash, submittedHash) => {
  const stored = Buffer.from(storedHash, "hex");
  const submitted = Buffer.from(submittedHash, "hex");

  if (stored.length !== 32 || submitted.length !== 32) {
    return false;
  }

  return timingSafeEqual(stored, submitted);
};

const generateOtp = () => {
  return randomInt(0, 1_000_000).toString().padStart(OTP_LENGTH, "0");
};

export const fulfillmentOtpService = {
  requestOtp: async (customerId, fulfillmentId) => {
    const fulfillment = await prisma.orderFulfillment.findFirst({
      where: {
        id: fulfillmentId,
        order: {
          customerId,
        },
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!fulfillment) {
      throw new Error("Fulfillment not found.");
    }

    if (TERMINAL_STATUSES.includes(fulfillment.status)) {
      throw new Error("OTP cannot be requested for a finalized fulfillment.");
    }

    const code = generateOtp();
    const codeHash = hashOtp(fulfillmentId, code);

    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.fulfillmentVerification.upsert({
      where: {
        fulfillmentId,
      },
      create: {
        fulfillmentId,
        codeHash,
        expiresAt,
        attemptCount: 0,
        maxAttempts: OTP_MAX_ATTEMPTS,
      },
      update: {
        codeHash,
        expiresAt,
        attemptCount: 0,
        maxAttempts: OTP_MAX_ATTEMPTS,
        verifiedAt: null,
        verifiedById: null,
      },
    });

    return {
      code,
      expiresAt,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
    };
  },

  verifyOtp: async (staff, fulfillmentId, submittedCode) => {
    const result = await prisma.$transaction(async (tx) => {
      const fulfillment = await tx.orderFulfillment.findUnique({
        where: {
          id: fulfillmentId,
        },
        select: {
          id: true,
          status: true,
          assignedStaffId: true,
        },
      });

      if (!fulfillment) {
        return { error: "Fulfillment not found." };
      }

      if (fulfillment.assignedStaffId !== staff.id) {
        return {
          error: "You can only verify your assigned tasks.",
        };
      }

      if (!["ASSIGNED", "IN_TRANSIT"].includes(fulfillment.status)) {
        return {
          error:
            "OTP verification is not available for this fulfillment status.",
        };
      }

      const verification = await tx.fulfillmentVerification.findUnique({
        where: {
          fulfillmentId,
        },
      });

      if (!verification) {
        return {
          error: "No OTP has been requested for this fulfillment.",
        };
      }

      if (verification.verifiedAt) {
        return {
          error: "This OTP has already been verified.",
        };
      }

      const now = new Date();

      if (verification.expiresAt <= now) {
        return {
          error: "OTP has expired. Ask the customer to request a new OTP.",
        };
      }

      if (verification.attemptCount >= verification.maxAttempts) {
        return {
          error:
            "Maximum OTP verification attempts exceeded. Ask the customer to request a new OTP.",
        };
      }

      const submittedHash = hashOtp(fulfillmentId, submittedCode);

      const isValid = safeHashCompare(verification.codeHash, submittedHash);

      // Atomic attempt update: concurrent requests cannot
      // increment the same attempt more than once.
      if (!isValid) {
        const failedAttempt = await tx.fulfillmentVerification.updateMany({
          where: {
            id: verification.id,
            codeHash: verification.codeHash,
            attemptCount: {
              equals: verification.attemptCount,
              lt: verification.maxAttempts,
            },
            verifiedAt: null,
            expiresAt: {
              gt: now,
            },
          },
          data: {
            attemptCount: {
              increment: 1,
            },
          },
        });

        if (failedAttempt.count !== 1) {
          return {
            error:
              "OTP changed or verification attempts are exhausted. Please request a new OTP if necessary.",
          };
        }

        return {
          error: "Invalid OTP.",
        };
      }

      // Compare the original hash and attempt count as well.
      // This prevents verification of an OTP rotated concurrently.
      const verified = await tx.fulfillmentVerification.updateMany({
        where: {
          id: verification.id,
          codeHash: verification.codeHash,
          attemptCount: verification.attemptCount,
          verifiedAt: null,
          expiresAt: {
            gt: now,
          },
          attemptCount: {
            lt: verification.maxAttempts,
          },
        },
        data: {
          verifiedAt: now,
          verifiedById: staff.id,
        },
      });

      if (verified.count !== 1) {
        return {
          error: "OTP changed or has already been verified. Please try again.",
        };
      }

      return {
        verified: true,
        verifiedAt: now,
      };
    });

    if (result.error) {
      throw new Error(result.error);
    }

    return result;
  },
};
