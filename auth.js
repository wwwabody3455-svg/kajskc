/* ============================================
   auth.js — Authentication Logic
   Login / Register / Logout / State Observer
   Home Pillars | أعمدة البيت
   ============================================ */

import { auth, db }           from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile as fbUpdateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  doc, getDoc, setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import { showApp, showAuthPage } from "./ui.js";
import { initRealtimeListeners  } from "./realtime.js";
import { showToast }              from "./helpers.js";
import { state }                  from "./state.js";

// ──────────────────────────────────────────────
//  Auth State Observer  (runs on every page load)
// ──────────────────────────────────────────────
onAuthStateChanged(auth, async (user) => {
  document.getElementById("loading").style.display = "none";

  if (user) {
    state.currentUser = user;
    await loadUserData(user.uid);
    showApp();
    initRealtimeListeners();
  } else {
    state.currentUser     = null;
    state.currentUserData = null;
    showAuthPage();
  }
});

// ──────────────────────────────────────────────
//  Load Firestore User Profile
// ──────────────────────────────────────────────
async function loadUserData(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  if (snap.exists()) {
    state.currentUserData = { id: snap.id, ...snap.data() };
  } else {
    // First-time login — create user document
    const fallback = {
      name:      state.currentUser.displayName || "مستخدم",
      email:     state.currentUser.email,
      role:      "user",
      active:    true,
      createdAt: serverTimestamp()
    };
    await setDoc(doc(db, "users", uid), fallback);
    state.currentUserData = { id: uid, ...fallback };
  }
}

// ──────────────────────────────────────────────
//  Login
// ──────────────────────────────────────────────
window.handleLogin = async function () {
  const email    = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  const remember = document.getElementById("remember-me").checked;
  const errorEl  = document.getElementById("login-error");

  hideAlert(errorEl);
  if (!email || !password) { showAlert(errorEl, "يرجى ملء جميع الحقول"); return; }

  setLoading("login-spinner", "login-text", true);
  try {
    const persistence = remember ? browserLocalPersistence : browserSessionPersistence;
    await setPersistence(auth, persistence);
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged will handle the rest
  } catch (e) {
    setLoading("login-spinner", "login-text", false);
    showAlert(errorEl, getErrorMsg(e.code));
  }
};

// ──────────────────────────────────────────────
//  Register
// ──────────────────────────────────────────────
window.handleRegister = async function () {
  const name     = document.getElementById("reg-name").value.trim();
  const email    = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;
  const errorEl  = document.getElementById("register-error");

  hideAlert(errorEl);
  if (!name || !email || !password) { showAlert(errorEl, "يرجى ملء جميع الحقول"); return; }
  if (password.length < 8) { showAlert(errorEl, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"); return; }

  setLoading("reg-spinner", "reg-text", true);
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await fbUpdateProfile(cred.user, { displayName: name });
    await setDoc(doc(db, "users", cred.user.uid), {
      name, email, role: "user", active: true, createdAt: serverTimestamp()
    });
    showToast("تم إنشاء الحساب بنجاح! 🎉", "success");
  } catch (e) {
    setLoading("reg-spinner", "reg-text", false);
    showAlert(errorEl, getErrorMsg(e.code));
  }
};

// ──────────────────────────────────────────────
//  Logout
// ──────────────────────────────────────────────
window.handleLogout = async function () {
  await signOut(auth);
};

// ──────────────────────────────────────────────
//  Switch Auth Tab (Login ↔ Register)
// ──────────────────────────────────────────────
window.switchAuthTab = function (tab) {
  const isLogin = tab === "login";
  document.getElementById("login-form").style.display    = isLogin ? "" : "none";
  document.getElementById("register-form").style.display = isLogin ? "none" : "";
  document.querySelectorAll(".auth-tab").forEach((t, i) => {
    t.classList.toggle("active", (i === 0) === isLogin);
  });
};

// ──────────────────────────────────────────────
//  Helpers (local to auth)
// ──────────────────────────────────────────────
function showAlert(el, msg) { el.textContent = "⚠️ " + msg; el.classList.add("show"); }
function hideAlert(el)       { el.classList.remove("show"); }

function setLoading(spinnerId, textId, loading) {
  document.getElementById(spinnerId).style.display = loading ? "" : "none";
  document.getElementById(textId).style.display    = loading ? "none" : "";
}

function getErrorMsg(code) {
  const msgs = {
    "auth/invalid-email":        "البريد الإلكتروني غير صحيح",
    "auth/user-not-found":       "لا يوجد حساب بهذا البريد",
    "auth/wrong-password":       "كلمة المرور غير صحيحة",
    "auth/email-already-in-use": "هذا البريد مستخدم بالفعل",
    "auth/weak-password":        "كلمة المرور ضعيفة جداً",
    "auth/invalid-credential":   "بيانات الدخول غير صحيحة",
    "auth/too-many-requests":    "تم تعطيل الحساب مؤقتاً، حاول لاحقاً"
  };
  return msgs[code] || "حدث خطأ، يرجى المحاولة مجدداً";
}
