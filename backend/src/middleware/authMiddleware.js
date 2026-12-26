import { getAuth, clerkClient } from "@clerk/express";
import { prisma } from "../config/prisma.js";

export const requireAuth = async (req, res, next) => {
  try {
    const { userId, isAuthenticated } = getAuth(req);

    if (!isAuthenticated || !userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please sign in.",
      });
    }

    // Find the user already synchronized with PostgreSQL.
    let user = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    // Automatically synchronize a first-time user from Clerk.
    if (!user) {
      const clerkUser = await clerkClient.users.getUser(userId);

      const primaryEmail =
        clerkUser.emailAddresses.find(
          (item) => item.id === clerkUser.primaryEmailAddressId,
        )?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress;

      if (!primaryEmail) {
        return res.status(422).json({
          success: false,
          message: "Your Clerk account must have a verified email address.",
        });
      }

      user = await prisma.user.upsert({
        where: { clerkId: userId },
        update: {
          email: primaryEmail,
          firstName: clerkUser.firstName,
          lastName: clerkUser.lastName,
          imageUrl: clerkUser.imageUrl,
        },
        create: {
          clerkId: userId,
          email: primaryEmail,
          firstName: clerkUser.firstName,
          lastName: clerkUser.lastName,
          imageUrl: clerkUser.imageUrl,
          role: "CUSTOMER",
        },
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message:
          "Your account has been deactivated. Please contact the administrator.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message:
          "This email address is already associated with another account.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to authenticate your account.",
    });
  }
};

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};
