/* ============================================
   firebase-config.js — Firebase Init + Entry Point
   Home Pillars | أعمدة البيت
   ============================================ */

import { initializeApp }      from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth }            from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore }       from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage }         from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// ──────────────────────────────────────────────
//  🔥 FIREBASE CONFIGURATION
//  Replace with your own config if needed
// ──────────────────────────────────────────────
export const firebaseConfig = {
  apiKey:            "AIzaSyCq6pXAg2CIFXCoNaFMg09Hnv7u-TbCrbw",
  authDomain:        "home-pillars-x.firebaseapp.com",
  projectId:         "home-pillars-x",
  storageBucket:     "home-pillars-x.firebasestorage.app",
  messagingSenderId: "923902943094",
  appId:             "1:923902943094:web:5fc9bd4bd329a93e8ca457",
  measurementId:     "G-DGKJHVVFED"
};

// ──────────────────────────────────────────────
//  Initialize Firebase Services
// ──────────────────────────────────────────────
const app = initializeApp(firebaseConfig);

export const auth    = getAuth(app);
export const db      = getFirestore(app);
export const storage = getStorage(app);

// ──────────────────────────────────────────────
//  Bootstrap the application
// ──────────────────────────────────────────────
import "./auth.js";
