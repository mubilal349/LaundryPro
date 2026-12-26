export const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (error, req, res, next) => {
  console.error("API Error:", error);

  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || "Internal server error.";

  // Prisma errors
  if (error.code === "P2002") {
    statusCode = 409;
    message = "A record with this information already exists.";
  } else if (error.code === "P2025") {
    statusCode = 404;
    message = "The requested record was not found.";
  } else if (error.code === "P2003") {
    statusCode = 400;
    message = "The operation references an invalid related record.";
  }

  // Do not expose internal errors in production.
  if (statusCode >= 500 && process.env.NODE_ENV === "production") {
    message = "Internal server error.";
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" ? { stack: error.stack } : {}),
  });
};
