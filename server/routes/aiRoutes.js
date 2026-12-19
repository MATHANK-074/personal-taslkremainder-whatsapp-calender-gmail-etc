import express from "express";
import jwt from "jsonwebtoken";
import { processChat } from "../services/aiService.js";
import Task from "../models/Task.js";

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

// @route   POST /api/ai/chat
// @desc    Chat with JARVIS (Natural Language)
router.post("/chat", auth, async (req, res) => {
    console.log("➡️ Received POST /api/ai/chat request");
    console.log("User ID:", req.userId);
    const { message } = req.body;
    
    if (!message) {
        return res.status(400).json({ message: "Message is required" });
    }

    try {
        const result = await processChat(req.userId, message);
        
        // Check for CREATE_TASK command in AI response (handle multi-line and all instances)
        const commandRegex = /\[COMMAND:CREATE_TASK:([\s\S]*?)\]/g;
        const matches = [...result.text.matchAll(commandRegex)];
        
        let createdTask = null;
        if (matches.length > 0) {
            try {
                // Use the last command found if multiple (usually only one)
                const taskData = JSON.parse(matches[matches.length - 1][1]);
                const allowedTaskData = {
                    title: taskData.title,
                    description: taskData.description,
                    priority: taskData.priority,
                    dueDate: taskData.dueDate,
                };
                createdTask = await Task.create({
                    userId: req.userId,
                    ...allowedTaskData,
                    source: "jarvis-chat"
                });
                
                // Remove all command tags and any potential debug leaks from the final text
                result.text = result.text.split('[COMMAND:')[0].trim();
            } catch (pErr) {
                console.error("Error parsing AI task command:", pErr);
            }
        }

        res.json({
            reply: result.text,
            task: createdTask
        });
    } catch (error) {
        console.error("AI Route Error:", error);
        res.status(500).json({ message: "AI Assistant processing failed" });
    }
});

export default router;
