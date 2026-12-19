import User from "../models/User.js";
import Task from "../models/Task.js";
import { syncGmail, syncCalendar, syncWhatsApp } from "./syncService.js";
import { getWhatsAppOwnerId, getWhatsAppStatus } from "./whatsappService.js";
import { sendPushToUser } from "./pushService.js";
import { decryptSecret } from "../utils/secretStore.js";

const notifiedTaskIds = new Set();

const SYNC_INTERVAL = Number(process.env.SYNC_INTERVAL_MS || 5 * 60 * 1000);
const REMINDER_INTERVAL = Number(process.env.REMINDER_INTERVAL_MS || 2 * 60 * 1000);
let isSyncing = false;
let isReminding = false;
let workerStarted = false;
let syncTimer = null;
let reminderTimer = null;

/**
 * Sync all users who have active integration tokens
 */
export const syncAllUsersData = async () => {
    if (isSyncing) {
        console.log("⏳ [SyncManager] Sync already in progress, skipping...");
        return;
    }

    isSyncing = true;
    console.log("🔄 [SyncManager] Starting background sync for all users...");

    try {
        const users = await User.find({ accessToken: { $exists: true } });
        console.log(`👥 [SyncManager] Found ${users.length} users to sync.`);

        for (const user of users) {
            try {
                const accessToken = decryptSecret(user.accessToken);
                // 1. WhatsApp Sync (single configured owner)
                const waStatus = getWhatsAppStatus();
                const whatsappOwnerId = await getWhatsAppOwnerId();
                if (waStatus.isReady && whatsappOwnerId && String(whatsappOwnerId) === String(user._id)) {
                    await syncWhatsApp(user._id);
                }

                // 2. Gmail Sync
                await syncGmail(user._id, accessToken, user.syncState?.gmailSince);

                // 3. Calendar Sync
                await syncCalendar(user._id, accessToken, user.syncState?.calendarSince);

                await User.updateOne({ _id: user._id }, {
                    $set: {
                        "syncState.gmailSince": new Date(),
                        "syncState.calendarSince": new Date(),
                        "syncState.lastIntegrationSyncAt": new Date(),
                    },
                });

                // 4. Priority Auto-Escalation
                await autoEscalateTasks(user._id);

                // 5. Upcoming Deadline Push Notifications
                await sendDeadlineReminders(user._id);

            } catch (userErr) {
                console.error(`❌ [SyncManager] Error syncing data for user ${user.email}:`, userErr.message);
            }
        }
    } catch (error) {
        console.error("❌ [SyncManager] Global Sync Error:", error);
    } finally {
        isSyncing = false;
        console.log("✅ [SyncManager] Background sync cycle completed.");
    }
};

/**
 * Escalate priorities based on impending due dates
 */
const autoEscalateTasks = async (userId) => {
    try {
        const tasks = await Task.find({ userId, status: "pending", dueDate: { $exists: true, $ne: null } });
        const now = new Date();

        let updatedCount = 0;
        for (const task of tasks) {
            // Check if task is currently snoozed
            if (task.snoozedUntil) {
                if (new Date(task.snoozedUntil) > now) {
                    continue; // Skip this task, it's snoozed
                } else {
                    // Snooze period expired, clear it
                    task.snoozedUntil = null;
                }
            }

            const hoursDiff = (new Date(task.dueDate) - now) / (1000 * 60 * 60);

            let newPriority = task.priority;
            if (hoursDiff < 24 && task.priority !== "urgent") {
                newPriority = "urgent";
            } else if (hoursDiff < 72 && task.priority === "low") {
                newPriority = "medium";
            }

            if (newPriority !== task.priority || task.snoozedUntil === null) {
                task.priority = newPriority;
                await task.save();
                updatedCount++;
            }
        }
        if (updatedCount > 0) {
            console.log(`📈 [SyncManager] Escalated priority of ${updatedCount} tasks for User ${userId}`);
        }
    } catch (error) {
        console.error(`❌ [SyncManager] Auto-Escalation Error for User ${userId}:`, error.message);
    }
};

/**
 * Initialize the background sync scheduler
 */
export const startBackgroundSync = () => {
    if (workerStarted) return;
    workerStarted = true;
    console.log(`⏰ [SyncManager] Background sync scheduled every ${SYNC_INTERVAL / 1000 / 60} minutes.`);

    // Run once on startup after a short delay
    const initialSync = setTimeout(syncAllUsersData, 10000);
    initialSync.unref?.();

    // Schedule periodic runs
    syncTimer = setInterval(syncAllUsersData, SYNC_INTERVAL);
    syncTimer.unref?.();
    reminderTimer = setInterval(async () => {
        if (isReminding) return;
        isReminding = true;
        try {
            const users = await User.find({}).select("_id");
            for (const user of users) await sendDeadlineReminders(user._id);
        } finally {
            isReminding = false;
        }
    }, REMINDER_INTERVAL);
    reminderTimer.unref?.();
};

export const stopBackgroundSync = () => {
    if (syncTimer) clearInterval(syncTimer);
    if (reminderTimer) clearInterval(reminderTimer);
    syncTimer = null;
    reminderTimer = null;
    workerStarted = false;
};

/**
 * Send Web Push notifications for pending tasks due within the next 60 minutes.
 */
const sendDeadlineReminders = async (userId) => {
    try {
        const now = new Date();
        const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

        const upcomingTasks = await Task.find({
            userId,
            status: "pending",
            dueDate: { $gte: now, $lte: oneHourFromNow },
        });

        for (const task of upcomingTasks) {
            const key = String(task._id);
            if (notifiedTaskIds.has(key)) continue;

            const minutesLeft = Math.max(1, Math.round((new Date(task.dueDate) - now) / 60000));
            await sendPushToUser(userId, {
                title: `Upcoming Deadline (${minutesLeft}m left)`,
                body: task.title,
                url: "/dashboard",
            });
            notifiedTaskIds.add(key);
        }
    } catch (error) {
        console.error("❌ [SyncManager] Deadline reminder error:", error.message);
    }
};
