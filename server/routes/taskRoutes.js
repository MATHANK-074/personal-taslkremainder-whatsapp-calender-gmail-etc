import express from "express";
import jwt from "jsonwebtoken";
import Task from "../models/Task.js";
import User from "../models/User.js";
import { syncGmail, syncCalendar, syncWhatsApp } from "../services/syncService.js";
import { assertWhatsAppOwner, getWhatsAppStatus, requestWhatsAppPairingCode } from "../services/whatsappService.js";
import { decryptSecret } from "../utils/secretStore.js";
import { validateTaskFields } from "../middleware/requestGuards.js";

const router = express.Router();

// Middleware to protect routes
const auth = (req, res, next) => {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (error) {
        res.status(401).json({ message: "Invalid token" });
    }
};

// @route   GET /api/tasks
// @desc    Get all tasks for logged in user
router.get("/", auth, async (req, res) => {
    try {
        const now = new Date();
        
        // Auto-update expired tasks to 'missed'
        await Task.updateMany(
            { 
                userId: req.userId, 
                status: "pending", 
                dueDate: { $lt: now } 
            },
            { $set: { status: "missed" } }
        );

        const tasks = await Task.find({ 
            userId: req.userId, 
            status: { $in: ["pending", "missed"] } 
        }).sort({ createdAt: -1 });
        
        res.json(tasks);
    } catch (error) {
        console.error("Fetch Tasks Error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

// @route   GET /api/tasks/sync-gmail
// @desc    Sync tasks from Gmail using AI
router.get("/sync-gmail", auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user || !user.accessToken) {
            return res.status(400).json({ message: "Google account not connected" });
        }

        const newTasks = await syncGmail(req.userId, decryptSecret(user.accessToken), user.syncState?.gmailSince);
        res.json({ message: `Sync complete. Found ${newTasks.length} new tasks.`, tasks: newTasks });

    } catch (error) {
        if (error.message === "GROQ_API_KEY_MISSING") {
            return res.status(500).json({ message: "Groq API Key missing" });
        }
        res.status(500).json({ message: "Gmail sync failed" });
    }
});

// @route   GET /api/tasks/sync-calendar
// @desc    Sync tasks from Google Calendar
router.get("/sync-calendar", auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user || !user.accessToken) {
            return res.status(400).json({ message: "Google account not connected" });
        }

        const newTasks = await syncCalendar(req.userId, decryptSecret(user.accessToken), user.syncState?.calendarSince);
        res.json({ message: `Sync complete. Found ${newTasks.length} new tasks.`, tasks: newTasks });
    } catch (error) {
        res.status(500).json({ message: "Calendar sync failed" });
    }
});

// @route   POST /api/tasks
// @desc    Create a new task
router.post("/", auth, async (req, res) => {
    try {
        const validationError = validateTaskFields(req.body, { partial: false });
        if (validationError) return res.status(400).json({ message: validationError });
        const { title, description, priority, dueDate, source } = req.body;
        const newTask = await Task.create({
            userId: req.userId,
            title,
            description,
            priority,
            dueDate,
            source,
        });
        res.status(201).json(newTask);
    } catch (error) {
        res.status(400).json({ message: "Error creating task" });
    }
});

// @route   PATCH /api/tasks/:id
// @desc    Update a task
router.patch("/:id", auth, async (req, res) => {
    try {
        const validationError = validateTaskFields(req.body);
        if (validationError) return res.status(400).json({ message: validationError });
        const updatedTask = await Task.findOneAndUpdate(
            { _id: req.params.id, userId: req.userId },
            { $set: req.body },
            { new: true }
        );
        if (!updatedTask) return res.status(404).json({ message: "Task not found" });
        res.json(updatedTask);
    } catch (error) {
        res.status(400).json({ message: "Error updating task" });
    }
});

// @route   DELETE /api/tasks/:id
// @desc    Delete a task
router.delete("/:id", auth, async (req, res) => {
    try {
        const deletedTask = await Task.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId,
        });
        if (!deletedTask) return res.status(404).json({ message: "Task not found" });
        res.json({ message: "Task removed" });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

// @route   GET /api/tasks/whatsapp-status
// @desc    Get WhatsApp connection status and QR code
router.get("/whatsapp-status", auth, async (req, res) => {
    try {
        await assertWhatsAppOwner(req.userId);
        res.json(getWhatsAppStatus());
    } catch (error) {
        res.status(403).json({ message: error.message });
    }
});

// @route   GET /api/tasks/sync-whatsapp
// @desc    Sync tasks from WhatsApp unread messages
router.get("/sync-whatsapp", auth, async (req, res) => {
    try {
        console.log("💬 Sync Start: Fetching WhatsApp unread for", req.userId);
        const newTasks = await syncWhatsApp(req.userId);
        res.json({ message: `Sync complete. Found ${newTasks.length} new tasks.`, tasks: newTasks });
    } catch (error) {
        if (error.message === "WHATSAPP_NOT_READY") {
            return res.status(400).json({ message: "WhatsApp is not connected. Please scan the QR code first." });
        }
        console.error("WhatsApp Sync Error:", error);
        res.status(500).json({ message: "WhatsApp synchronization failed" });
    }
});

// @route   PUT /api/tasks/:id
// @desc    Update task (status, title, description, priority, dueDate)
router.put("/:id", auth, async (req, res) => {
    try {
        const validationError = validateTaskFields(req.body);
        if (validationError) return res.status(400).json({ message: validationError });
        const updates = { ...req.body };
        if (updates.status === "completed") {
            updates.completedAt = new Date();
        } else if (updates.status === "pending") {
            updates.completedAt = null;
        }
        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, userId: req.userId },
            { $set: updates },
            { new: true }
        );
        if (!task) return res.status(404).json({ message: "Task not found" });
        res.json(task);
    } catch (error) {
        console.error("Update Task Error:", error);
        res.status(500).json({ message: "Failed to update task" });
    }
});

// @route   POST /api/tasks/whatsapp/pair
// @desc    Request a WhatsApp pairing code for phone-number login
router.post("/whatsapp/pair", auth, async (req, res) => {
    try {
        const { phoneNumber } = req.body;
        const pairingCode = await requestWhatsAppPairingCode(phoneNumber, req.userId);
        res.json({ pairingCode });
    } catch (error) {
        console.error("WhatsApp Pairing Error:", error.message);
        res.status(400).json({ message: error.message || "Failed to generate pairing code" });
    }
});

export default router;
