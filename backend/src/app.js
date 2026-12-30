import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { clerkMiddleware } from "@clerk/express";

import authRoutes from "./routes/authRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import serviceCatalogRoutes from "./routes/serviceCatalogRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import fulfillmentRoutes from "./routes/fulfillmentRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";

import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { apiLimiter } from "./middleware/rateLimitMiddleware.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  }),
);

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Public health endpoint — no Clerk authentication required.
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LaundryPro API is running successfully!",
    project: "LaundryPro",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// Apply rate limiting before Clerk processes API requests.
app.use("/api/v1", apiLimiter);

// Populate Clerk authentication context for protected routes.
app.use(clerkMiddleware());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/customers", customerRoutes);
app.use("/api/v1/services", serviceCatalogRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/fulfillments", fulfillmentRoutes);
app.use("/api/v1/analytics", analyticsRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/staff", staffRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
