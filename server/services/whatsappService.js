import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
} from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode";
import { extractTaskFromEmail } from "./groqService.js";
import Task from "../models/Task.js";

let sock = null;
let qrCodeBase64 = null;
let isReady = false;
let connectionState = "restoring"; // restoring | connected | disconnected | expired
const incomingMessages = [];

/**
 * Initialize WhatsApp Client using Baileys (WebSocket, no browser/Puppeteer needed)
 */
export const initWhatsApp = async () => {
    if (sock) return;

    try {
        console.log("📱 Initializing WhatsApp Client (Baileys)...");
        const { state, saveCreds } = await useMultiFileAuthState("./.baileys_auth");
        const { version } = await fetchLatestBaileysVersion();

        sock = makeWASocket({
            version,
            auth: state,
            logger: pino({ level: "silent" }),
            printQRInTerminal: false,
        });

        sock.ev.on("creds.update", saveCreds);

        sock.ev.on("connection.update", async (update) => {
            const { connection, lastDisconnect, qr } = update;

            if (qr) {
                console.log("🎫 WhatsApp QR Code generated (Baileys).");
                try {
                    qrCodeBase64 = await qrcode.toDataURL(qr);
                } catch (err) {
                    console.error("QR generation error:", err.message);
                }
            }

            if (connection === "open") {
                console.log("✅ WhatsApp Client is ready (Baileys)!");
                isReady = true;
                connectionState = "connected";
                qrCodeBase64 = null;
            }

            if (connection === "close") {
                isReady = false;
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
                connectionState = shouldReconnect ? "restoring" : "expired";
                console.log(`⚠️ WhatsApp connection closed (code: ${statusCode}). Reconnecting: ${shouldReconnect}`);
                sock = null;
                if (shouldReconnect) {
                    setTimeout(() => initWhatsApp(), 3000);
                }
            }
        });

        sock.ev.on("messages.upsert", ({ messages, type }) => {
            if (type !== "notify") return;
            for (const msg of messages) {
                if (msg.key.fromMe) continue;
                const text =
                    msg.message?.conversation ||
                    msg.message?.extendedTextMessage?.text ||
                    "";
                if (!text || text.length < 5) continue;

                incomingMessages.push({
                    id: msg.key.id,
                    from: msg.pushName || msg.key.remoteJid || "WhatsApp Contact",
                    text,
                });
            }
        });
    } catch (error) {
        console.error("❌ Failed to initialize Baileys WhatsApp Client:", error.message);
        sock = null;
    }
};

/**
 * Get current connection status and QR code
 */
export const getWhatsAppStatus = () => {
    return {
        isReady,
        connectionState,
        qrCode: qrCodeBase64,
    };
};

/**
 * Sync buffered WhatsApp messages into Tasks
 */
export const syncWhatsApp = async (userId) => {
    if (!isReady || !sock) {
        throw new Error("WHATSAPP_NOT_READY");
    }

    console.log(`💬 Sync Start: Processing ${incomingMessages.length} WhatsApp messages for ${userId}`);
    const tasksCreated = [];

    while (incomingMessages.length > 0) {
        const msg = incomingMessages.shift();
        const existing = await Task.findOne({ userId, sourceId: msg.id });
        if (existing) continue;

        const aiResult = await extractTaskFromEmail({
            subject: `WhatsApp from ${msg.from}`,
            from: msg.from,
            snippet: msg.text,
        });

        if (aiResult && aiResult.isActionable) {
            const newTask = await Task.create({
                userId,
                title: aiResult.title,
                description: aiResult.description,
                priority: aiResult.priority || "medium",
                dueDate: aiResult.dueDate ? new Date(aiResult.dueDate) : null,
                source: "whatsapp",
                sourceId: msg.id,
            });
            tasksCreated.push(newTask);
        }
    }

    return tasksCreated;
};

/**
 * Request a WhatsApp pairing code for phone-number login (no QR needed).
 * @param {string} phoneNumber - Phone number with country code (e.g. "919876543210")
 */
export const requestWhatsAppPairingCode = async (phoneNumber) => {
    if (!sock) {
        await initWhatsApp();
    }
    if (isReady) {
        throw new Error("WhatsApp is already connected.");
    }
    const cleanNumber = String(phoneNumber || "").replace(/\D/g, "");
    if (cleanNumber.length < 10) {
        throw new Error("Enter a valid phone number with country code (e.g. 919876543210).");
    }
    const code = await sock.requestPairingCode(cleanNumber);
    return code;
};

export const syncWhatsAppTasks = syncWhatsApp;
