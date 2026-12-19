import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import connectDB from "./config/db.js";
import configurePassport from "./config/googleOAuth.js";
import authRoutes from "./routes/authRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import pushRoutes from "./routes/pushRoutes.js";
import { initWhatsApp } from "./services/whatsappService.js";
import { startBackgroundSync } from "./services/syncManager.js";
import { createRateLimiter, securityHeaders } from "./middleware/requestGuards.js";

// Resolve absolute path to .env in project root
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../.env") });

// Prevent whatsapp-web.js page errors from crashing the main Node server
process.on('unhandledRejection', () => {
    console.error('⚠️ [Unhandled Rejection]');
});
process.on('uncaughtException', (err) => {
    console.error('⚠️ [Uncaught Exception]');
});

// Wait for MongoDB before starting integrations or background workers.
// This prevents startup races on hosted platforms where the database may take
// longer to become reachable than the application process.
await connectDB();

// Configure Passport AFTER dotenv loads
const passport = configurePassport();

const app = express();

// Middleware
const allowedOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error("CORS_ORIGIN_NOT_ALLOWED"));
    },
    credentials: true,
}));
app.use(securityHeaders);
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());
app.use("/api", createRateLimiter({ name: "api", max: 300 }));
app.use("/api/auth", createRateLimiter({ name: "auth", max: 20 }));
app.use("/api/ai", createRateLimiter({ name: "ai", max: 30 }));
app.use("/api/tasks/whatsapp", createRateLimiter({ name: "whatsapp", max: 20 }));

// Initialize Services
initWhatsApp();
startBackgroundSync();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/push", pushRoutes);

// Health check
app.get("/", (req, res) => {
    res.send("AI Smart Assistant Backend Running 🚀");
});

app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ Server listening on port ${PORT}`);
});
