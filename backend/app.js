import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import authRoutes from "./routes/authRoutes.js";
import complaintRoutes from "./routes/complaintRoutes.js";
import departmentRoutes from "./routes/departmentRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import errorHandler from "./middleware/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS
app.use(cors());

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use("/uploads", express.static(join(__dirname, "uploads")));

// Root & health check endpoints
app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "JanSuno API is running" });
});

app.get("/api/health", async (req, res) => {
  let dbStatus = "disconnected";
  try {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.admin().ping();
      dbStatus = "connected";
    }
  } catch {
    dbStatus = "error";
  }

  res.status(200).json({
    success: true,
    status: "ok",
    database: dbStatus,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Mount routes
app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/department", departmentRoutes);
app.use("/api/ai", aiRoutes);

// Global error handler (must be last)
app.use(errorHandler);

export default app;
