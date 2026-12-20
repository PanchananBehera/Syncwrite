import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import documentsRouter from "./routes/documents";
import aiRouter from "./routes/ai";

const app = express();

// Allow configured frontend origin(s) via CLIENT_URL (comma-separated, trailing slashes ignored)
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", service: "SyncWrite API" })
);

app.use("/api/auth", authRouter);
app.use("/api/documents", documentsRouter);
app.use("/api/ai", aiRouter);

// Global JSON error handler so the frontend always receives structured errors
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled API error:", err);
  return res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 4000;

app.listen(PORT, () =>
  console.log(`🚀 SyncWrite API running on port ${PORT}`)
);