/* ============================================
   helpers.js — Utility Functions
   Home Pillars | أعمدة البيت
   ============================================ */

// ──────────────────────────────────────────────
//  Toast Notifications
// ──────────────────────────────────────────────
export function showToast(msg, type = "info") {
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  document.getElementById("toast-container").appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// Make globally accessible
window.showToast = showToast;

// ──────────────────────────────────────────────
//  HTML Escaping (XSS prevention)
// ──────────────────────────────────────────────
export function escHtml(str) {
  return String(str || "")
    .replace(/&/g,  "&amp;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;")
    .replace(/"/g,  "&quot;")
    .replace(/'/g,  "&#39;");
}

// ──────────────────────────────────────────────
//  Format Firestore Timestamp → Arabic Date
// ──────────────────────────────────────────────
export function formatDate(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString("ar-SA", {
    year:  "numeric",
    month: "short",
    day:   "numeric"
  });
}

// ──────────────────────────────────────────────
//  Status → Arabic Label
// ──────────────────────────────────────────────
export function statusLabel(s) {
  return { approved: "مفعل", pending: "انتظار", archived: "مؤرشف" }[s] || "انتظار";
}

// ──────────────────────────────────────────────
//  Role → Arabic Label + CSS class
// ──────────────────────────────────────────────
export function roleInfo(role) {
  const map = {
    admin:     { label: "👑 مشرف",  cls: "role-admin" },
    moderator: { label: "🛠️ مساعد", cls: "role-moderator" },
    user:      { label: "👤 مستخدم", cls: "role-user" }
  };
  return map[role] || map.user;
}

// ──────────────────────────────────────────────
//  Alert helpers
// ──────────────────────────────────────────────
export function showAlert(el, msg) {
  el.textContent = "⚠️ " + msg;
  el.classList.add("show");
}

export function hideAlert(el) {
  el.classList.remove("show");
}

// ──────────────────────────────────────────────
//  Render keyword tags HTML
// ──────────────────────────────────────────────
export function renderKeywords(keywordsStr) {
  if (!keywordsStr) return "—";
  return keywordsStr
    .split(",")
    .filter(Boolean)
    .map(k => `<span class="keyword-tag">${escHtml(k.trim())}</span>`)
    .join("");
}
