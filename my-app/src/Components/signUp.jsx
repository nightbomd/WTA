import { useState } from "react";
import { auth } from "../firebase.js";
import { GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { useAppContext } from "../context/AppContext";

export default function SignUp() {
    const {
        setOpenSignUp,
        setUser,
        handleContinueWithoutAccount: onContinueWithoutAccount,
        handleSignedIn: onSignedIn,
    } = useAppContext();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const handleGoogleSignUp = async () => {
        const provider = new GoogleAuthProvider();
        setErrorMessage("");

        try {
            const result = await signInWithPopup(auth, provider);
            onSignedIn?.();
            setUser(result.user); // Update user state
            setOpenSignUp(false); // Close the signup modal
        } catch (error) {
            console.error(error);

            switch (error.code) {
                case "auth/popup-closed-by-user":
                    setErrorMessage("Google sign-in was cancelled.");
                    break;
                case "auth/popup-blocked":
                    setErrorMessage("Your browser blocked the Google sign-in window. Allow pop-ups and try again.");
                    break;
                case "auth/account-exists-with-different-credential":
                    setErrorMessage("An account already exists with this email. Sign in using its original method.");
                    break;
                case "auth/unauthorized-domain":
                    setErrorMessage("Google sign-in is not enabled for this website yet.");
                    break;
                case "auth/network-request-failed":
                    setErrorMessage("Network error. Check your connection and try again.");
                    break;
                default:
                    setErrorMessage("Google sign-in failed. Please try again.");
            }
        }
    };
    const signUpEmailAndPassword = async () => {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            onSignedIn?.();
            setUser(userCredential.user); // Update user state
            setOpenSignUp(false); // Close the signup modal
        } catch (error) {
            console.error(error);
            setErrorMessage("Failed to sign up. Please check your credentials.");
        }
    };
    const logInWithEmailAndPassword = async () => {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
            onSignedIn?.();
            setUser(userCredential.user); // Update user state
            setOpenSignUp(false); // Close the signup modal
        } catch (error) {
            console.error(error.code);
            switch (error.code) {
                case "auth/invalid-email":
                    setErrorMessage("Invalid email format.");
                    break;

                case "auth/invalid-credential":
                case "auth/user-not-found":
                case "auth/wrong-password":
                    setErrorMessage(
                        "Incorrect email or password. If you registered with Google, use the Google sign-in button."
                    );
                    break;

                default:
                    setErrorMessage("Failed to log in. Please check your credentials.");
            }
        }
    }

    return (
        <main className="signup-page d-flex justify-content-center align-items-center">
            <div className="signup-card text-center">

                <img
                    src={`${import.meta.env.BASE_URL}app-logo-transparent.png`}
                    alt="Logo"
                    className="signup-logo"
                />

                <form
                    className="signup-form d-flex flex-column gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        logInWithEmailAndPassword();
                    }}
                >

                    <input
                        className="form-control"
                        type="email"
                        placeholder="Email"
                        aria-label="Email address"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <input
                        className="form-control"
                        type="password"
                        placeholder="Password"
                        aria-label="Password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    <button
                        type="button"
                        className="btn btn-outline-light d-flex align-items-center justify-content-center gap-2 w-100"
                        onClick={handleGoogleSignUp}
                    >
                        <img src={`${import.meta.env.BASE_URL}google.png`} style={{ height: "22px", width: "auto" }} className="img-fluid" alt="Google Logo" /> Sign Up with Google
                    </button>

                    <button
                        type="button"
                        className="btn btn-outline-light d-flex align-items-center justify-content-center gap-2 w-100"
                        disabled
                        title="Apple sign-in is coming soon"
                    >
                        <img src={`${import.meta.env.BASE_URL}apple-logo.png`} style={{ height: "30px", width: "auto" }} className="img-fluid" alt="" /> Apple Sign-In Coming Soon
                    </button>

                    <div className="signup-divider" aria-hidden="true"><span>or</span></div>

                    <div className="d-flex gap-2">

                        <button
                            type="button"
                            className="btn btn-outline-light flex-fill"
                            onClick={logInWithEmailAndPassword}
                        >
                            Log In
                        </button>

                        <button
                            type="button"
                            className="btn btn-light flex-fill"
                            onClick={signUpEmailAndPassword}
                        >
                            Sign Up
                        </button>

                    </div>
                    <button
                        type="button"
                        className="btn btn-outline-light w-100"
                        onClick={() => {
                            onContinueWithoutAccount?.();
                            setOpenSignUp(false);
                        }}
                    >
                        Continue Without an Account
                    </button>
                    {errorMessage && <p className="text-danger mb-0" role="alert">{errorMessage}</p>}

                </form>

            </div>
        </main>
    );
}
