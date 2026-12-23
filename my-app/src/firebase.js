import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  getToken
} from "firebase/app-check";



const firebaseConfig = {
  apiKey: "AIzaSyDAfE8p5uaFEUJiK00ek5-HsiLmCuuNK7M",
  authDomain: "fitness-app-95cc1.firebaseapp.com",
  projectId: "fitness-app-95cc1",
  storageBucket: "fitness-app-95cc1.firebasestorage.app",
  messagingSenderId: "782207220140",
  appId: "1:782207220140:web:643fa923a1906a1446e209"
};

const app = initializeApp(firebaseConfig);
if (import.meta.env.DEV) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider(
    "6Ld8f0kuAAAAAK7r7C9L9sUF7du8Y9BL6RoTxlFK"
  ),
  isTokenAutoRefreshEnabled: true
});

getToken(appCheck, true)
  .then(() => {
    console.log("App Check is working!");
  })
  .catch((error) => {
    console.error("App Check failed:", error);
  });

const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app);

export { auth, db, functions };
