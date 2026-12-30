import Icon from "./icon";
import Button from "./btn";
import { useEffect, useState } from "react";
import {
    EmailAuthProvider,
    GoogleAuthProvider,
    reauthenticateWithCredential,
    reauthenticateWithPopup,
} from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { auth, functions } from "../firebase";
import { disableNotifications } from "../notifications";
import { useAppContext } from "../context/AppContext";


export default function Settings() {
    const {
        user,
        setShowSettings,
        setActiveNavItem,
        handleSignOut: onSignOut,
        handleAccountDeleted: onAccountDeleted,
        notificationsEnabled = true,
        notificationTime = "18:00",
        handleNotificationToggle: onNotificationToggle,
        handleNotificationTimeChange: onNotificationTimeChange,
        handleTestNotification: onTestNotification,
    } = useAppContext();
    const [isDeleting, setIsDeleting] = useState(false);
    const [localNotificationsEnabled, setLocalNotificationsEnabled] = useState(
        Boolean(notificationsEnabled)
    );
    const [localNotificationTime, setLocalNotificationTime] = useState(
        notificationTime || "18:00"
    );

    useEffect(() => {
        setLocalNotificationsEnabled(Boolean(notificationsEnabled));
    }, [notificationsEnabled]);

    useEffect(() => {
        setLocalNotificationTime(notificationTime || "18:00");
    }, [notificationTime]);

    const handleNotificationToggle = async (event) => {
        const enabled = event.target.checked;
        setLocalNotificationsEnabled(enabled);

        if (onNotificationToggle) {
            await onNotificationToggle(enabled);
        } else if (!enabled) {
            // Fallback for when Settings is rendered without a parent handler.
            await disableNotifications();
        }
    };

    const handleNotificationTimeChange = (event) => {
        const time = event.target.value;
        setLocalNotificationTime(time);
        onNotificationTimeChange?.(time);
    };

    const reauthenticateAccount = async (currentUser) => {
        const providerIds = currentUser.providerData.map(({ providerId }) => providerId);

        if (providerIds.includes("google.com")) {
            await reauthenticateWithPopup(currentUser, new GoogleAuthProvider());
            return;
        }

        if (providerIds.includes("password")) {
            const password = window.prompt(
                "Enter your password to confirm account deletion."
            );

            if (!password) {
                throw new Error("Account deletion cancelled.");
            }

            const credential = EmailAuthProvider.credential(
                currentUser.email,
                password
            );
            await reauthenticateWithCredential(currentUser, credential);
        }
    };

    const handleDeleteAccount = async () => {
        const currentUser = auth.currentUser;

        if (!currentUser || isDeleting) return;

        const confirmed = window.confirm(
            "Are you sure you want to permanently delete your account?"
        );

        if (!confirmed) return;

        try {
            setIsDeleting(true);

            // Re-authenticate before touching Firestore. Firebase requires a
            // recent sign-in for sensitive actions such as account deletion.
            await reauthenticateAccount(currentUser);

            // The callable function recursively deletes the user's Firestore
            // document/subcollections and then deletes the Auth account.
            const deleteMyAccount = httpsCallable(functions, "deleteMyAccount");
            await deleteMyAccount();

            localStorage.removeItem("inquiryData");
            localStorage.removeItem("guestInquiryData");
            onAccountDeleted?.();
        } catch (error) {
            console.error("Account deletion failed:", error);

            if (error.message === "Account deletion cancelled.") {
                return;
            }

            if (error.code === "auth/requires-recent-login") {
                alert("Please sign out, sign back in, and try again before deleting your account.");
            } else if (error.code === "auth/wrong-password" || error.code === "auth/invalid-credential") {
                alert("That password was not correct. Your account was not deleted.");
            } else {
                alert("Account deletion failed. Please try again.");
            }
        } finally {
            setIsDeleting(false);
        }
    };
    return (
        <main className="profile-page">
            <button
                type="button"
                className="profile-back-button"
                onClick={() => {
                    setShowSettings(false);
                    setActiveNavItem("Home");
                }}
            >
                <Icon name="arrow-left" size={18} />
                Back
            </button>
            <header className="profile-header">
                <p className="card-eyebrow">Your account</p>
                <h1>Settings</h1>

            </header>

            <section
                className="profile-data-card settings-card"
                aria-label="Account settings"
            >
                <div className="settings-section">
                    <div className="settings-section__copy">
                        <h2>Account</h2>
                        <p>Signed in as {user?.email || "Guest"}</p>
                    </div>
                    {user && (
                        <Button
                            onClick={onSignOut}
                            className="settings-action"
                            text="Sign Out"
                        />
                    )}
                </div>

                <div className="settings-section">
                    <div className="settings-section__copy">
                        <h2>Notifications</h2>
                        <p>Choose whether workout reminders are enabled and when they appear.</p>
                    </div>
                    <div className="settings-notification-controls">
                        <label htmlFor="notification-time">Reminder time</label>
                        <input
                            id="notification-time"
                            type="time"
                            value={localNotificationTime}
                            onChange={handleNotificationTimeChange}
                            disabled={!localNotificationsEnabled}
                        />
                        <label htmlFor="notifications-enabled">
                            <input
                                id="notifications-enabled"
                                type="checkbox"
                                checked={localNotificationsEnabled}
                                onChange={handleNotificationToggle}
                            />
                            Enable reminders
                        </label>
                        <Button
                            text="Send Test Notification"
                            onClick={onTestNotification}
                            isDisabled={!localNotificationsEnabled}
                            className="settings-notification-test"
                        />
                    </div>
                </div>

            <div className="settings-section settings-section--danger">
                <div className="settings-section__copy">
                    <h2>Danger zone</h2>
                    <p>Delete your account and its saved workout data.</p>
                </div>
                <Button
                    onClick={handleDeleteAccount}
                    text={isDeleting ? "Deleting..." : "Delete Account"}
                    bg="#1c1c1c"
                    color="#ef4444"
                    border="1px solid #4a2626"
                    className="settings-action"
                    isDisabled={isDeleting}
                />
            </div>
        </section>
        </main >
    );
}
