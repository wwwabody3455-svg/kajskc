/* ============================================
   ui.js — UI Logic
   Navigation / Sidebar / Modals / Theme / Profile
   Home Pillars | أعمدة البيت
   ============================================ */

import { auth, db, storage }  from "./firebase-config.js";
import { state }               from "./state.js";
import { showToast, roleInfo } from "./helpers.js";
import { stopListeners }       from "./realtime.js";
import { renderAdminStats }    from "./render.js";
import {
  updateProfile as fbUpdateProfile,
  updatePassword
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  doc, updateDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  ref as storageRef, uploadBytes, getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// ──────────────────────────────────────────────
//  Show / Hide Pages
// ──────────────────────────────────────────────
export function showApp() {
  document.getElementById("auth-page").style.display = "none";
  document.getElementById("app").style.display       = "block";
  updateUserUI();
  setupRoleUI();
  navigate("dashboard");
}

export function showAuthPage() {
  document.getElementById("auth-page").style.display = "flex";
  document.getElementById("app").style.display       = "none";
  stopListeners();
}

// ──────────────────────────────────────────────
//  Update User Display (sidebar, topbar, profile)
// ──────────────────────────────────────────────
export function updateUserUI() {
  const { currentUser, currentUserData } = state;
  const name     = currentUserData?.name || currentUser?.displayName || "مستخدم";
  const initial  = name.charAt(0).toUpperCase();
  const photoURL = currentUser?.photoURL;
  const r        = roleInfo(currentUserData?.role);

  // Sidebar
  document.getElementById("sidebar-name").textContent = name;
  document.getElementById("sidebar-role").textContent  = r.label;
  document.getElementById("sidebar-role").className    = "role-badge " + r.cls;

  const sidebarAvatar = document.getElementById("sidebar-avatar");
  sidebarAvatar.innerHTML = photoURL
    ? `<img src="${photoURL}" alt="">`
    : initial;

  // Topbar
  document.getElementById("topbar-avatar").textContent = initial;

  // Profile page
  document.getElementById("profile-name-display").textContent = name;
  document.getElementById("profile-email-display").textContent = currentUser?.email || "";
  document.getElementById("edit-name").value = name;

  const profileRole = document.getElementById("profile-role-display");
  profileRole.textContent = r.label;
  profileRole.className   = "role-badge " + r.cls;

  const profileAvatar = document.getElementById("profile-avatar");
  profileAvatar.innerHTML = photoURL
    ? `<img src="${photoURL}" alt="">`
    : initial;
}

// ──────────────────────────────────────────────
//  Show/hide nav items based on role
// ──────────────────────────────────────────────
function setupRoleUI() {
  const role    = state.currentUserData?.role;
  const isAdmin = role === "admin";
  const isMod   = role === "moderator";

  document.getElementById("admin-section").style.display  = (isAdmin || isMod) ? "" : "none";
  document.getElementById("nav-admin").style.display      = isAdmin ? "" : "none";
  document.getElementById("nav-approvals").style.display  = (isAdmin || isMod) ? "" : "none";
}

// ──────────────────────────────────────────────
//  Navigation
// ──────────────────────────────────────────────
const PAGE_TITLES = {
  dashboard: "لوحة التحكم",
  customers: "إدارة الزبائن",
  map:       "خريطة الزبائن",
  admin:     "لوحة المشرف",
  approvals: "طلبات الموافقة",
  profile:   "ملفي الشخصي"
};

window.navigate = function (page) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));

  const pageEl = document.getElementById("page-" + page);
  if (pageEl) pageEl.classList.add("active");

  document.getElementById("page-title").textContent = PAGE_TITLES[page] || "";

  // Refresh admin stats when entering admin page
  if (page === "admin") renderAdminStats();

  closeSidebar();
};

// ──────────────────────────────────────────────
//  Sidebar
// ──────────────────────────────────────────────
window.toggleSidebar = function () {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("sidebar-overlay").classList.toggle("show");
};

window.closeSidebar = function () {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebar-overlay").classList.remove("show");
};

// ──────────────────────────────────────────────
//  Modals
// ──────────────────────────────────────────────
window.openModal  = function (id) { document.getElementById(id).classList.add("show"); };
window.closeModal = function (id) { document.getElementById(id).classList.remove("show"); };

// Close modal by clicking the backdrop
document.querySelectorAll(".modal-overlay").forEach(m => {
  m.addEventListener("click", e => {
    if (e.target === m) m.classList.remove("show");
  });
});

// ──────────────────────────────────────────────
//  Theme Toggle (Dark / Light)
// ──────────────────────────────────────────────
window.toggleTheme = function () {
  document.documentElement.classList.toggle("light-mode");
  document.body.classList.toggle("light-mode");
};

// ──────────────────────────────────────────────
//  Theme Color Changer
// ──────────────────────────────────────────────
window.changeThemeColor = function (primary, dark, accent) {
  const root = document.documentElement;
  root.style.setProperty("--primary",       primary);
  root.style.setProperty("--primary-dark",  dark);
  root.style.setProperty("--accent",        accent);
  root.style.setProperty("--primary-light", accent);
  showToast("تم تغيير اللون 🎨", "success");
};

// ──────────────────────────────────────────────
//  Profile — Update Display Name
// ──────────────────────────────────────────────
window.updateProfile = async function () {
  const name = document.getElementById("edit-name").value.trim();
  if (!name) { showToast("الاسم مطلوب", "error"); return; }

  await fbUpdateProfile(state.currentUser, { displayName: name });
  await updateDoc(doc(db, "users", state.currentUser.uid), { name });

  state.currentUserData.name = name;
  updateUserUI();
  showToast("تم تحديث الملف الشخصي ✅", "success");
};

// ──────────────────────────────────────────────
//  Profile — Change Password
// ──────────────────────────────────────────────
window.changePassword = async function () {
  const np = document.getElementById("new-password").value;
  const cp = document.getElementById("confirm-password").value;

  if (!np || !cp)  { showToast("يرجى ملء الحقلين", "error"); return; }
  if (np !== cp)   { showToast("كلمتا المرور غير متطابقتين", "error"); return; }
  if (np.length < 8) { showToast("كلمة المرور قصيرة جداً (8 أحرف على الأقل)", "error"); return; }

  try {
    await updatePassword(state.currentUser, np);
    document.getElementById("new-password").value    = "";
    document.getElementById("confirm-password").value = "";
    showToast("تم تحديث كلمة المرور ✅", "success");
  } catch (e) {
    // Requires recent login
    showToast("حدث خطأ. قد تحتاج لإعادة تسجيل الدخول أولاً", "error");
  }
};

// ──────────────────────────────────────────────
//  Profile — Upload Avatar
// ──────────────────────────────────────────────
window.uploadAvatar = async function (input) {
  const file = input.files[0];
  if (!file) return;

  showToast("جاري رفع الصورة...", "info");

  try {
    const ref  = storageRef(storage, `avatars/${state.currentUser.uid}`);
    await uploadBytes(ref, file);
    const url  = await getDownloadURL(ref);

    await fbUpdateProfile(state.currentUser, { photoURL: url });
    await updateDoc(doc(db, "users", state.currentUser.uid), { photoURL: url });

    updateUserUI();
    showToast("تم تحديث الصورة الشخصية ✅", "success");
  } catch (e) {
    showToast("حدث خطأ أثناء رفع الصورة: " + e.message, "error");
  }
};

// ──────────────────────────────────────────────
//  Admin — Change User Role
// ──────────────────────────────────────────────
window.changeUserRole = async function (userId, role) {
  await updateDoc(doc(db, "users", userId), { role });
  showToast("تم تحديث صلاحية المستخدم ✅", "success");
};
