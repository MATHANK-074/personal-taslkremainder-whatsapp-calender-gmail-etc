import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendPushToUser } from "../services/pushService.js";

const router = express.Router();

const auth = (req, res, next) => {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch {
        res.status(401).json({ message: "Invalid token" });
    }
};

// @route   GET /api/push/vapid-public-key
// @desc    Return the VAPID public key for browser push subscription
router.get("/vapid-public-key", (req, res) => {
    if (!process.env.VAPID_PUBLIC_KEY) {
        return res.status(503).json({ message: "Push notifications not configured" });
    }
    res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

// @route   POST /api/push/subscribe
// @desc    Save a browser push subscription for the logged-in user
router.post("/subscribe", auth, async (req, res) => {
    try {
        const { subscription } = req.body;
        if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
            return res.status(400).json({ message: "Invalid push subscription" });
        }

        await User.findByIdAndUpdate(req.userId, {
            $pull: { pushSubscriptions: { endpoint: subscription.endpoint } },
        });
        await User.findByIdAndUpdate(req.userId, {
            $push: {
                pushSubscriptions: {
                    endpoint: subscription.endpoint,
                    keys: {
                        p256dh: subscription.keys.p256dh,
                        auth: subscription.keys.auth,
                    },
                },
            },
        });

        res.json({ message: "Subscribed to push notifications" });
    } catch (error) {
        console.error("❌ [PushRoutes] Subscribe error:", error);
        res.status(500).json({ message: "Failed to save subscription" });
    }
});

// @route   POST /api/push/unsubscribe
// @desc    Remove a browser push subscription for the logged-in user
router.post("/unsubscribe", auth, async (req, res) => {
    try {
        const { endpoint } = req.body;
        if (!endpoint) {
            return res.status(400).json({ message: "Endpoint is required" });
        }
        await User.findByIdAndUpdate(req.userId, {
            $pull: { pushSubscriptions: { endpoint } },
        });
        res.json({ message: "Unsubscribed from push notifications" });
    } catch (error) {
        console.error("❌ [PushRoutes] Unsubscribe error:", error);
        res.status(500).json({ message: "Failed to unsubscribe" });
    }
});

// @route   POST /api/push/test
// @desc    Send a test push notification to the logged-in user
router.post("/test", auth, async (req, res) => {
    try {
        const result = await sendPushToUser(req.userId, {
            title: "Aevora Pulse",
            body: "Push notifications are active! You'll be alerted for upcoming deadlines.",
            url: "/dashboard",
        });
        res.json({ message: "Test notification sent", ...result });
    } catch (error) {
        console.error("❌ [PushRoutes] Test error:", error);
        res.status(500).json({ message: "Failed to send test notification" });
    }
});

export default router;
