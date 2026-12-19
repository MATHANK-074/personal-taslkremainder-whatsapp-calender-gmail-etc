import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Task from "../models/Task.js";

let groq;
let aiQuotaCooldownUntil = 0;

const isQuotaError = (error) => {
    const text = `${error?.message || ""} ${error?.code || ""}`.toLowerCase();
    return error?.status === 429 || text.includes("quota") || text.includes("rate limit") || text.includes("too many requests");
};

const getGroqClient = () => {
    if (!groq) {
        if (!process.env.GROQ_API_KEY) {
            throw new Error("GROQ_API_KEY_MISSING");
        }
        groq = new OpenAI({
            apiKey: process.env.GROQ_API_KEY,
            baseURL: "https://api.groq.com/openai/v1",
        });
    }
    return groq;
};

/**
 * Handle natural language chat with JARVIS
 * Supports English, Tamil, and Tanglish
 */
export const processChat = async (userId, message) => {
    try {
        const now = new Date();
        const dateContext = `Current Date and Time: ${now.toString()} (ISO: ${now.toISOString()})`;
        const userTasks = await Task.find({ userId, status: "pending" }).sort({ dueDate: 1 });
        const tasksContext = userTasks.length > 0 
            ? userTasks.map(t => `- [${t.title}] Due: ${t.dueDate ? t.dueDate.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : 'No due date'}, Priority: ${t.priority}`).join('\n')
            : "No pending tasks currently.";

        const systemPrompt = `You are Aevora, an intelligent personal productivity assistant.
You help your user manage tasks, emails, reminders, and calendar events.
${dateContext}

User's Current Pending Tasks:
${tasksContext}

Capabilities:
- Speak naturally in English or Tanglish (Tamil written in English letters).
- Maintain a friendly, concise, professional tone (do not address the user as "sir").
- If the user asks to set an alarm, reminder, or create a task, include a [COMMAND:CREATE_TASK:{...}] tag at the end of your response.
- Format dates cleanly (e.g., "Today at 5:00 PM").

COMMAND FORMAT:
[COMMAND:CREATE_TASK:{"title":"...","description":"...","priority":"urgent","dueDate":"YYYY-MM-DDTHH:MM:SS.SSSZ"}]`;

        if (process.env.GEMINI_API_KEY && Date.now() >= aiQuotaCooldownUntil) {
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-3.8-flash" });
            const result = await model.generateContent(`${systemPrompt}\n\nUser: ${message}`);
            return { text: result.response.text() };
        }

        const client = getGroqClient();

        if (Date.now() < aiQuotaCooldownUntil) return await processLocalChat(userId, message);

        const response = await client.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: `You are JARVIS, a highly advanced AI Assistant.
                    
                    CONTEXT:
                    Current Local Time (IST): ${now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour: '2-digit', minute: '2-digit', hour12: true })}
                    ABSOLUTE_UTC_REFERENCE: ${now.toISOString()}
                    
                    USER'S CURRENT PENDING TASKS:
                    ${tasksContext}
                    
                    STRICT TIME RULES:
                    1. For relative commands (e.g., "in 1 minute", "next 5 mins"):
                       - MATH: Result = ABSOLUTE_UTC_REFERENCE + (minutes requested).
                       - If ABSOLUTE_UTC_REFERENCE is T17:00:00.000Z and user says "next 1 minute", [COMMAND] dueDate MUST be exactly T17:01:00.000Z.
                    2. NEVER use the numbers from IST time (e.g., 10:30 PM) to formulate the ISO string UTC hours.
                    3. Format for Chat: Confirme using 12-hour IST (e.g., "10:31 PM-kku set pannittaen").
                    4. Format for [COMMAND]: Always ISO 8601 with 'Z' suffix.
                    
                    COMMUNICATION:
                    - Address as 'brother'.
                    - CONCISE Tanglish.
                    - STOP showing raw dates like 2026-03... to the user.
                    
                    COMMAND FORMAT:
                    [COMMAND:CREATE_TASK:{"title":"...","description":"...","priority":"urgent","dueDate":"YYYY-MM-DDTHH:MM:SS.SSSZ"}]
                    
                    Example response: "Sure brother, tomorrow 5 AM-ku alarm set pannitaen. [COMMAND:CREATE_TASK:{...}]"`,
                },
                {
                    role: "user",
                    content: message,
                },
            ],
        });

        let aiResponse = response.choices[0].message.content;
        
        // Handle command extraction if needed (regex or simple check)
        // For now, return the full AI text. The frontend or controller will parse commands.
        return {
            text: aiResponse,
        };
    } catch (error) {
        if (isQuotaError(error)) aiQuotaCooldownUntil = Date.now() + 15 * 60 * 1000;
        console.error("AI Chat Service Error (using local fallback):", error.message);
        return await processLocalChat(userId, message);
    }
};

/**
 * Local rule-based fallback for JARVIS chat when GROQ_API_KEY is not configured.
 */
async function processLocalChat(userId, message) {
    const lower = (message || "").toLowerCase();
    const tasks = await Task.find({ userId, status: "pending" }).sort({ dueDate: 1 });

    if (tasks.length === 0) {
        return { text: "You have no pending tasks right now! 🎉" };
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);

    let filtered = tasks;
    let heading = `Here are your ${tasks.length} pending tasks:`;

    if (lower.includes("today")) {
        const todayTasks = tasks.filter(
            (t) => t.dueDate && new Date(t.dueDate) >= startOfToday && new Date(t.dueDate) < endOfToday
        );
        if (todayTasks.length > 0) {
            filtered = todayTasks;
            heading = `You have ${todayTasks.length} task(s) due today:`;
        } else {
            heading = `No tasks are specifically due today, but here are your top pending tasks:`;
            filtered = tasks.slice(0, 5);
        }
    } else if (lower.includes("urgent") || lower.includes("high")) {
        filtered = tasks.filter((t) => t.priority === "urgent");
        heading = filtered.length
            ? `You have ${filtered.length} urgent task(s):`
            : "You have no urgent tasks right now!";
    } else {
        filtered = tasks.slice(0, 6);
    }

    if (filtered.length === 0) {
        return { text: heading };
    }

    const lines = filtered.map((t, i) => {
        const due = t.dueDate
            ? ` (Due: ${new Date(t.dueDate).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })})`
            : "";
        return `${i + 1}. [${t.priority.toUpperCase()}] ${t.title}${due}`;
    });

    return { text: `${heading}\n${lines.join("\n")}` };
}
