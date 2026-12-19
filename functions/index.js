const crypto = require("crypto");

const {initializeApp} = require("firebase-admin/app");
const {getAuth} = require("firebase-admin/auth");
const {FieldValue, getFirestore} = require("firebase-admin/firestore");
const {setGlobalOptions} = require("firebase-functions");
const {HttpsError, onCall} = require("firebase-functions/v2/https");
const {defineSecret} = require("firebase-functions/params");
const webpush = require("web-push");

initializeApp();
setGlobalOptions({maxInstances: 10});

// The public VAPID key is safe to share with the browser. Keep the private
// key in Firebase Secret Manager instead of putting it in the React bundle.
const VAPID_PUBLIC_KEY =
  "BPqZlkzIcKUM-w7RGSDehYrI5d72bhlTeNhEVbOQlVPT-3DejUec2wk3KlUSS5D75ABt" +
  "OBgYP3tvnggua5G7t8Y";
const VAPID_SUBJECT = "https://fitness-app-95cc1.web.app";
const VAPID_PRIVATE_KEY = defineSecret("VAPID_PRIVATE_KEY");
const db = getFirestore();

const requireUser = (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError(
        "unauthenticated",
        "You must be signed in to use notifications.",
    );
  }

  return request.auth.uid;
};

const getSubscriptionId = (endpoint) =>
  crypto.createHash("sha256").update(endpoint).digest("hex");

const getSubscriptionReference = (uid, endpoint) =>
  db
      .collection("users")
      .doc(uid)
      .collection("pushSubscriptions")
      .doc(getSubscriptionId(endpoint));

const validateSubscription = (subscription) => {
  if (
    !subscription ||
    typeof subscription.endpoint !== "string" ||
    !subscription.endpoint.startsWith("https://") ||
    typeof subscription.keys?.p256dh !== "string" ||
    typeof subscription.keys?.auth !== "string"
  ) {
    throw new HttpsError("invalid-argument", "Invalid push subscription.");
  }

  return {
    endpoint: subscription.endpoint,
    expirationTime: subscription.expirationTime ?? null,
    keys: {
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
  };
};

exports.savePushSubscription = onCall(
    {enforceAppCheck: true},
    async (request) => {
      const uid = requireUser(request);
      const subscription = validateSubscription(request.data?.subscription);

      await getSubscriptionReference(uid, subscription.endpoint).set(
          {
            subscription,
            updatedAt: FieldValue.serverTimestamp(),
          },
          {merge: true},
      );

      return {ok: true};
    },
);

exports.removePushSubscription = onCall(
    {enforceAppCheck: true},
    async (request) => {
      const uid = requireUser(request);
      const endpoint = request.data?.endpoint;

      if (typeof endpoint !== "string" || !endpoint.startsWith("https://")) {
        throw new HttpsError("invalid-argument", "Invalid push endpoint.");
      }

      await getSubscriptionReference(uid, endpoint).delete();
      return {ok: true};
    },
);

exports.sendPushTest = onCall(
    {secrets: [VAPID_PRIVATE_KEY], enforceAppCheck: true},
    async (request) => {
      const uid = requireUser(request);
      const title =
      typeof request.data?.title === "string" ?
        request.data.title.slice(0, 80) :
        "Test Notification";
      const body =
      typeof request.data?.body === "string" ?
        request.data.body.slice(0, 240) :
        "Your web notifications are working.";
      const url =
      typeof request.data?.url === "string" ? request.data.url : "/";

      webpush.setVapidDetails(
          VAPID_SUBJECT,
          VAPID_PUBLIC_KEY,
          VAPID_PRIVATE_KEY.value(),
      );

      const subscriptionsSnapshot = await db
          .collection("users")
          .doc(uid)
          .collection("pushSubscriptions")
          .get();

      if (subscriptionsSnapshot.empty) {
        throw new HttpsError(
            "failed-precondition",
            "No browser notification subscription was found.",
        );
      }

      const payload = JSON.stringify({
        title,
        body,
        url,
        tag: "web-push-test",
      });

      let sent = 0;
      let removed = 0;

      await Promise.all(
          subscriptionsSnapshot.docs.map(async (subscriptionDoc) => {
            const savedSubscription = subscriptionDoc.data().subscription;

            try {
              await webpush.sendNotification(savedSubscription, payload, {
                TTL: 60,
              });
              sent += 1;
            } catch (error) {
              // Push services use 404/410 when a subscription has expired.
              if (error.statusCode === 404 || error.statusCode === 410) {
                await subscriptionDoc.ref.delete();
                removed += 1;
                return;
              }

              throw error;
            }
          }),
      );

      return {ok: true, sent, removed};
    },
);

// Delete all Firestore data owned by the authenticated user, including
// subcollections, and then remove the matching Firebase Auth account.
// The client must re-authenticate before calling this sensitive operation.
exports.deleteMyAccount = onCall(
    {enforceAppCheck: true},
    async (request) => {
      const uid = requireUser(request);
      const userReference = db.collection("users").doc(uid);

      await db.recursiveDelete(userReference);
      await getAuth().deleteUser(uid);

      return {ok: true};
    },
);
