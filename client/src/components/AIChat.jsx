import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { Send, Sparkles, X, CheckCircle2, AlertCircle, Copy, Check } from "lucide-react";
import { API_BASE } from "../utils/api";

const QUICK_ACTIONS = [
    "Plan my day",
    "Show urgent tasks",
    "Summarise important emails",
    "Review upcoming meetings",
];

export default function AIChat({ isOpen, onClose, onTaskCreated }) {
    const [messages, setMessages] = useState([
        {
            role: "assistant",
            text: "Good morning, Mathan. Let's make today productive.\n\nI'm **Aevora**, your personal productivity assistant. Ask me about your tasks, emails, reminders, or calendar events in English or Tanglish.",
        },
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [width, setWidth] = useState(360);
    const [copiedIdx, setCopiedIdx] = useState(null);
    const [actionFeedback, setActionFeedback] = useState(null);
    const messagesEndRef = useRef(null);
    const resizingRef = useRef(false);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, loading]);

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!resizingRef.current) return;
            const nextWidth = Math.min(540, Math.max(280, window.innerWidth - e.clientX));
            setWidth(nextWidth);
        };
        const handleMouseUp = () => {
            resizingRef.current = false;
        };
        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseup", handleMouseUp);
        };
    }, []);

    const executeTaskCommand = async (rawText) => {
        const match = rawText.match(/\[COMMAND:CREATE_TASK:(\{.*?\})\]/s);
        if (!match) return { cleanText: rawText };

        const cleanText = rawText.replace(match[0], "").trim();
        try {
            const payload = JSON.parse(match[1]);
            const res = await fetch(`${API_BASE}/api/tasks`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    title: payload.title || "JARVIS Task",
                    description: payload.description || "",
                    priority: payload.priority || "medium",
                    dueDate: payload.dueDate || null,
                    source: "ai",
                }),
            });
            if (!res.ok) {
                throw new Error("Backend failed to save task.");
            }
            const created = await res.json();
            setActionFeedback({ type: "success", text: `Saved: "${created.title}"` });
            onTaskCreated?.();
        } catch (err) {
            setActionFeedback({ type: "error", text: err.message || "Could not create task." });
        }
        return { cleanText };
    };

    const sendMessage = async (textToSend) => {
        const trimmed = (textToSend ?? input).trim();
        if (!trimmed || loading) return;

        setActionFeedback(null);
        setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
        if (textToSend === undefined) setInput("");
        setLoading(true);

        try {
            const res = await fetch(`${API_BASE}/api/ai/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ message: trimmed }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "AI request failed");

            const { cleanText } = await executeTaskCommand(data.text || "");
            setMessages((prev) => [...prev, { role: "assistant", text: cleanText || "Done." }]);
        } catch (err) {
            setMessages((prev) => [
                ...prev,
                { role: "assistant", text: `Error: ${err.message || "Could not reach JARVIS."}` },
            ]);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <aside className="jarvis-panel" style={{ width: `${width}px` }} aria-label="Aevora AI Assistant">
            <div
                className="jarvis-resizer"
                onMouseDown={() => {
                    resizingRef.current = true;
                }}
                title="Drag to resize"
            />
            <div className="sidebar-header">
                <div className="brand">
                    <img src="/aevora-logo.svg" alt="Aevora Logo" style={{ width: 20, height: 20 }} />
                    <span>Aevora Intelligence</span>
                </div>
                <button className="btn-icon" onClick={onClose} aria-label="Close Aevora AI panel">
                    <X size={16} />
                </button>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: "14px", display: "flex", flexDirection: "column", gap: "12px" }}>
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        style={{
                            alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                            maxWidth: "88%",
                            padding: "10px 12px",
                            borderRadius: "10px",
                            fontSize: "13px",
                            background: msg.role === "user" ? "#2563EB" : "#F5F7FA",
                            color: msg.role === "user" ? "#FFFFFF" : "#172033",
                            border: msg.role === "user" ? "none" : "1px solid #E2E8F0",
                            position: "relative",
                        }}
                    >
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                        {msg.role === "assistant" && (
                            <button
                                type="button"
                                className="btn-icon"
                                style={{ padding: "2px 4px", marginTop: "4px", fontSize: "11px" }}
                                onClick={() => {
                                    navigator.clipboard?.writeText(msg.text);
                                    setCopiedIdx(idx);
                                    setTimeout(() => setCopiedIdx(null), 1500);
                                }}
                                aria-label="Copy response"
                            >
                                {copiedIdx === idx ? <Check size={12} color="#16A34A" /> : <Copy size={12} />}
                            </button>
                        )}
                    </div>
                ))}

                {loading && (
                    <div style={{ alignSelf: "flex-start", padding: "8px 12px", borderRadius: "10px", background: "#F7F8FA", border: "1px solid #E5E7EB", fontSize: "12px", color: "#64748B" }}>
                        Aevora is thinking...
                    </div>
                )}

                {actionFeedback && (
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "12px",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            background: actionFeedback.type === "success" ? "rgba(22,163,74,0.1)" : "rgba(220,38,38,0.1)",
                            color: actionFeedback.type === "success" ? "#16A34A" : "#DC2626",
                        }}
                    >
                        {actionFeedback.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                        <span>{actionFeedback.text}</span>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div style={{ padding: "8px 12px", borderTop: "1px solid #E5E7EB", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {QUICK_ACTIONS.map((qa) => (
                    <button
                        key={qa}
                        type="button"
                        className="btn"
                        style={{ fontSize: "11px", padding: "4px 8px" }}
                        onClick={() => sendMessage(qa)}
                    >
                        <Sparkles size={11} color="#2563EB" />
                        {qa}
                    </button>
                ))}
            </div>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage();
                }}
                style={{ padding: "10px 12px", borderTop: "1px solid #E5E7EB", display: "flex", gap: "8px" }}
            >
                <input
                    className="form-input"
                    type="text"
                    placeholder="Ask Aevora anything..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()} aria-label="Send message">
                    <Send size={14} />
                </button>
            </form>
        </aside>
    );
}
