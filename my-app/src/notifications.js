import { LocalNotifications } from "@capacitor/local-notifications";

// Capacitor uses Sunday = 1 through Saturday = 7. The schedule component
// stores these IDs in lowercase, so the keys must match those IDs exactly.
const weekdayNums = {
    sunday: 1,
    monday: 2,
    tuesday: 3,
    wednesday: 4,
    thursday: 5,
    friday: 6,
    saturday: 7,
};

export async function scheduleWorkoutReminders(schedule, hour = 18, minute = 0) {
    try {
        let permission = await LocalNotifications.checkPermissions();

        if (permission.display !== "granted") {
            permission = await LocalNotifications.requestPermissions();
        }

        if (permission.display !== "granted") {
            return false;
        }

        await LocalNotifications.cancelAll();

        const notifications = schedule
            .filter((day) => weekdayNums[day.id])
            .map((day) => ({
                id: 1000 + weekdayNums[day.id],
                title: "Workout reminder",
                body: `${day.name} is scheduled as a workout day.`,
                schedule: {
                    on: {
                        weekday: weekdayNums[day.id],
                        hour,
                        minute,
                    },
                },
                // Inexact reminders avoid requiring Android exact-alarm access.
                isExactNotification: false,
            }));

        if (notifications.length > 0) {
            await LocalNotifications.schedule({ notifications });
        }

        return true;
    } catch (error) {
        console.error("Failed to schedule workout reminders:", error);
        return false;
    }
}
export async function disableNotifications() {
    try {
        await LocalNotifications.cancelAll();
        return true;
    } catch (error) {
        console.error("Failed to disable notifications:", error);
        return false;
    }
}

export async function requestNotificationPermission() {
    try {
        let permission = await LocalNotifications.checkPermissions();

        if (permission.display !== "granted") {
            permission = await LocalNotifications.requestPermissions();
        }

        return permission.display === "granted";
    } catch (error) {
        console.error("Failed to request notification permission:", error);
        return false;
    }
}
export async function testNotification() {
  try {
    const granted = await requestNotificationPermission();

    if (!granted) return false;

    const result = await LocalNotifications.schedule({
      notifications: [
        {
          id: 9999,
          title: "Test Notification",
          body: "Your notifications are working.",
          schedule: {
            at: new Date(Date.now() + 5000),
          },
          isExactNotification: false,
          foreground: true,
        },
      ],
    });

    const pending = await LocalNotifications.getPending();
    console.log("Notification result:", result);
    console.log("Pending notifications:", pending.notifications);

    return pending.notifications.some(
      (notification) => notification.id === 9999
    );
  } catch (error) {
    console.error("Test notification failed:", error);
    return false;
  }
}
