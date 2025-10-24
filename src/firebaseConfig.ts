import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Your project's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAMj4Sh2IGb7cXv1Cz-vgaia9tm3Jdc5CY",
  authDomain: "music-12afa.firebaseapp.com",
  projectId: "music-12afa",
  storageBucket: "music-12afa.firebasestorage.app",
  messagingSenderId: "1058328453361",
  appId: "1:1058328453361:web:0600264bd70404a61b8950",
  measurementId: "G-7CC19DW6H8"
};

// Initialize Firebase App
const app: FirebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Export the services you need
export const auth = getAuth(app);
export default app;