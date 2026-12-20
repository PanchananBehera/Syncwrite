import "dotenv/config";
import express from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import documentsRouter from "./routes/documents";
import aiRouter from "./routes/ai";

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", service: "SyncWrite API" })
);

app.use("/api/auth", authRouter);
app.use("/api/documents", documentsRouter);
app.use("/api/ai", aiRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () =>
  console.log(`🚀 SyncWrite API running on http://localhost:${PORT}`)
);
