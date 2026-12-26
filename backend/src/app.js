import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { clerkMiddleware } from "@clerk/express";

import authRoutes from "./routes/authRoutes.js";

const app = express();

// Clerk must be initialized before other middleware.
app.use(clerkMiddleware());

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Public health check.
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "LaundryPro API is running successfully!",
    project: "LaundryPro",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes.
app.use("/api/v1/auth", authRoutes);

export default app;
