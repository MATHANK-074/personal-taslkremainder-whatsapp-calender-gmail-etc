const API_BASE = "http://localhost:5000";

function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export async function enablePushNotifications() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error("Push notifications are not supported in this browser.");
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
        throw new Error("Notification permission was denied.");
    }

    const registration = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;

    const keyRes = await fetch(`${API_BASE}/api/push/vapid-public-key`);
    if (!keyRes.ok) {
        throw new Error("Push notifications are not configured on the server.");
    }
    const { publicKey } = await keyRes.json();

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
        try {
            subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(publicKey),
            });
        } catch (err) {
            if (err.message?.toLowerCase().includes("push service error")) {
                throw new Error("Push service blocked by browser. In Brave, enable 'Use Google services for push messaging' in brave://settings/privacy (or use Chrome/Edge).");
            }
            throw err;
        }
    }

    const subRes = await fetch(`${API_BASE}/api/push/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ subscription }),
    });
    if (!subRes.ok) {
        throw new Error("Failed to save push subscription.");
    }

    await fetch(`${API_BASE}/api/push/test`, {
        method: "POST",
        credentials: "include",
    });

    return subscription;
}
