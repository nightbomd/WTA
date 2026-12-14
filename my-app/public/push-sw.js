/*
 * Browser push service worker.
 * It is intentionally kept in public/ so Vite copies it without bundling it.
 */
self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "Workout reminder";
  const options = {
    body: data.body || "Your workout reminder is ready.",
    icon: data.icon || "./app-logo.png",
    badge: data.badge || "./favicon.svg",
    tag: data.tag || "workout-reminder",
    data: {
      url: data.url || "./",
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || "./",
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      (clientList) => {
        const matchingClient = clientList.find(
          (client) => client.url === targetUrl && "focus" in client
        );

        if (matchingClient) return matchingClient.focus();
        if (clients.openWindow) return clients.openWindow(targetUrl);
        return undefined;
      }
    )
  );
});
