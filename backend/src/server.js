import "dotenv/config";
import app from "./app.js";

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log("--------------------------------------");
  console.log("       LAUNDRYPRO BACKEND");
  console.log("--------------------------------------");
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log(`Health: http://localhost:${PORT}/api/v1/health`);
  console.log("--------------------------------------");
});

process.on("SIGINT", () => {
  console.log("\nShutting down LaundryPro server...");
  server.close(() => process.exit(0));
});
