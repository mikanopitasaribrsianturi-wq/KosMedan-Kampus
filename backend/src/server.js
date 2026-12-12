
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import adminRoutes from "./routes/admin.js";
import chatRoutes from "./routes/chat.js";
import reviewRoutes from "./routes/reviews.js";

const app = express();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ===============================
// CORS CONFIGURATION
// ===============================
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://kosmedan-kampus-mika.vercel.app"
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Akses dari domain ini tidak diizinkan."));
    }
  },
  credentials: true
}));

// ===============================
// SECURITY
// ===============================
app.use(helmet({
  crossOriginResourcePolicy: {
    policy: "cross-origin"
  }
}));

app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

// ===============================
// UPLOADS
// ===============================
app.use(
  "/uploads",
  express.static(path.join(__dirname, "../uploads"))
);

// ===============================
// RATE LIMIT
// ===============================
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300
  })
);

// ===============================
// HEALTH CHECK
// ===============================
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "KosMedan Kampus API"
  });
});

// ===============================
// API ROUTES
// ===============================
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/reviews", reviewRoutes);

// ===============================
// ERROR HANDLER
// ===============================
app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    message: err.message || "Terjadi kesalahan server."
  });
});

// ===============================
// START SERVER
// ===============================
const port = process.env.PORT || 4000;

app.listen(port, () => {
  console.log(`KosMedan Kampus API berjalan pada port ${port}`);
});
