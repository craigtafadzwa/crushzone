import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

export const projectId = "meta-d884c";
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const appId = import.meta.env.VITE_FIREBASE_APP_ID;
const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;

export const firebaseConfigured = Boolean(apiKey && appId);

const app = firebaseConfigured
  ? getApps().length
    ? getApp()
    : initializeApp({
        apiKey,
        appId,
        authDomain:
          import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
          `${projectId}.firebaseapp.com`,
        projectId,
        storageBucket:
          import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
          `${projectId}.firebasestorage.app`,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      })
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const storage = app && storageBucket ? getStorage(app) : null;
