self.addEventListener("push", (event) => {
    let data = { title: "Personal Task Manager", body: "You have an upcoming deadline.", url: "/dashboard" };
    if (event.data) {
        try {
            data = { ...data, ...event.data.json() };
        } catch {
            data.body = event.data.text();
        }
    }

    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: "/vite.svg",
            data: { url: data.url || "/dashboard" },
        })
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const targetUrl = event.notification.data?.url || "/dashboard";
    event.waitUntil(self.clients.openWindow(targetUrl));
});
