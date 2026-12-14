import { httpsCallable } from "firebase/functions";
import { auth, functions } from "./firebase";

const serviceWorkerPath = `${import.meta.env.BASE_URL || "/"}push-sw.js`;
const serviceWorkerScope = import.meta.env.BASE_URL || "/";

const isWebPushSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window &&
  window.isSecureContext;

const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);

  return Uint8Array.from([...rawData].map((character) => character.charCodeAt(0)));
};

const getServiceWorkerRegistration = async () => {
  if (!isWebPushSupported()) return null;

  return navigator.serviceWorker.register(serviceWorkerPath, {
    scope: serviceWorkerScope,
  });
};

const getSubscriptionPayload = (subscription) => {
  const payload = subscription?.toJSON?.() || subscription;

  if (!payload?.endpoint || !payload?.keys?.p256dh || !payload?.keys?.auth) {
    throw new Error("The browser returned an incomplete push subscription.");
  }

  return {
    endpoint: payload.endpoint,
    expirationTime: payload.expirationTime ?? null,
    keys: {
      p256dh: payload.keys.p256dh,
      auth: payload.keys.auth,
    },
  };
};

const callSubscriptionFunction = (name, data) => {
  if (!auth.currentUser) {
    throw new Error("You must be signed in to enable notifications.");
  }

  return httpsCallable(functions, name)(data);
};

export const requestWebPushPermission = async ({ prompt = true } = {}) => {
  if (!isWebPushSupported()) return false;

  if (Notification.permission === "granted") return true;
  if (!prompt || Notification.permission === "denied") return false;

  return (await Notification.requestPermission()) === "granted";
};

export const subscribeToWebPush = async () => {
  const publicKey = import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY;

  if (!publicKey || !isWebPushSupported()) return false;

  const permissionGranted = await requestWebPushPermission({ prompt: true });
  if (!permissionGranted) return false;

  const registration = await getServiceWorkerRegistration();
  if (!registration) return false;

  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  await callSubscriptionFunction("savePushSubscription", {
    subscription: getSubscriptionPayload(subscription),
  });

  return true;
};

export const unsubscribeFromWebPush = async () => {
  if (!isWebPushSupported()) return true;

  const registration = await getServiceWorkerRegistration();
  const subscription = await registration?.pushManager.getSubscription();

  if (!subscription) return true;

  if (auth.currentUser) {
    await callSubscriptionFunction("removePushSubscription", {
      endpoint: subscription.endpoint,
    });
  }

  await subscription.unsubscribe();
  return true;
};

export const sendWebPushTest = async () => {
  const subscribed = await subscribeToWebPush();
  if (!subscribed) return false;

  const sendTest = httpsCallable(functions, "sendPushTest");
  await sendTest({
    title: "Test Notification",
    body: "Your web notifications are working.",
    url: window.location.href,
  });

  return true;
};

export { isWebPushSupported };
