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

// Resolve absolute path to .env in project root
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../.env") });

// Prevent whatsapp-web.js page errors from crashing the main Node server
process.on('unhandledRejection', (reason, promise) => {
    console.log('⚠️ [Unhandled Rejection] (likely WhatsApp Web UI):', reason);
});
process.on('uncaughtException', (err) => {
    console.log('⚠️ [Uncaught Exception]:', err.message);
});

// Connect to MongoDB
connectDB();

// Configure Passport AFTER dotenv loads
const passport = configurePassport();

const app = express();

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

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

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
});