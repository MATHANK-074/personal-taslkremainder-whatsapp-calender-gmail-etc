import * as webpush from "web-push";
import User from "../models/User.js";

let vapidConfigured = false;

/**
 * Lazily configure web-push VAPID details after dotenv has loaded.
 */
function ensureVapidConfigured() {
    if (vapidConfigured) return true;
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const email = process.env.VAPID_EMAIL || "mailto:admin@example.com";

    if (!publicKey || !privateKey) {
        return false;
    }

    webpush.setVapidDetails(email, publicKey, privateKey);
    vapidConfigured = true;
    return true;
}

/**
 * Send a Web Push notification to all subscribed devices of a user.
 * Automatically removes expired/invalid subscriptions (404/410).
 */
export async function sendPushToUser(userId, payload) {
    if (!ensureVapidConfigured()) {
        console.warn("⚠️ [PushService] VAPID keys not configured; skipping push.");
        return { sent: 0, failed: 0 };
    }

    const user = await User.findById(userId);
    if (!user || !user.pushSubscriptions?.length) {
        return { sent: 0, failed: 0 };
    }

    const message = JSON.stringify(payload);
    const expiredEndpoints = [];
    let sent = 0;
    let failed = 0;

    await Promise.all(
        user.pushSubscriptions.map(async (sub) => {
            try {
                await webpush.sendNotification(
                    {
                        endpoint: sub.endpoint,
                        keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
                    },
                    message
                );
                sent += 1;
            } catch (err) {
                failed += 1;
                if (err.statusCode === 404 || err.statusCode === 410) {
                    expiredEndpoints.push(sub.endpoint);
                } else {
                    console.error("❌ [PushService] Send error:", err.message);
                }
            }
        })
    );

    if (expiredEndpoints.length > 0) {
        await User.findByIdAndUpdate(userId, {
            $pull: { pushSubscriptions: { endpoint: { $in: expiredEndpoints } } },
        });
    }

    return { sent, failed };
}
