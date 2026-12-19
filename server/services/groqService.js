import OpenAI from "openai";
import { analyzeEmailRuleBased } from "./ruleBasedEmailAnalyzer.js";

let groq;
let quotaCooldownUntil = 0;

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
 * Extract task details from email content using Groq (Llama 3)
 */
export const extractTaskFromEmail = async (emailContent) => {
    const ruleResult = analyzeEmailRuleBased(emailContent);
    if (process.env.EMAIL_AI_ANALYSIS !== "true" || !ruleResult.isActionable) {
        return ruleResult;
    }
    if (Date.now() < quotaCooldownUntil) return ruleResult;

    try {
        const client = getGroqClient();
        const response = await client.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: `You are an AI Smart Assistant. Analyze the following email and extract actionable tasks.
                    If the email contains a task, request, appointment, or deadline, return a JSON object.
                    
                    JSON Format:
                    {
                        "isActionable": true,
                        "title": "Short title",
                        "description": "Short summary",
                        "priority": "urgent" | "medium" | "low",
                        "dueDate": "YYYY-MM-DD" | null
                    }
                    If no task is found, return {"isActionable": false}.
                    Only return JSON.`,
                },
                {
                    role: "user",
                    content: `Subject: ${emailContent.subject}\nFrom: ${emailContent.from}\nContent: ${emailContent.snippet}`,
                },
            ],
            response_format: { type: "json_object" },
        });

        return JSON.parse(response.choices[0].message.content);
    } catch (error) {
        if (error.message === "GROQ_API_KEY_MISSING") {
            return ruleResult;
        }
        if (isQuotaError(error)) quotaCooldownUntil = Date.now() + 15 * 60 * 1000;
        console.error("Groq Service Error (falling back to rule-based):", error.message);
        return ruleResult;
    }
};
