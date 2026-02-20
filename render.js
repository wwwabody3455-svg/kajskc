/* ============================================
   render.js — All DOM Rendering Functions
   Home Pillars | أعمدة البيت
   ============================================ */

import { state }   from "./state.js";
import { escHtml, formatDate, statusLabel, renderKeywords } from "./helpers.js";

// ──────────────────────────────────────────────
//  Dashboard Stats
// ──────────────────────────────────────────────
export function updateStats() {
  const { allCustomers } = state;
  document.getElementById("stat-total").textContent    = allCustomers.length;
  document.getElementById("stat-approved").textContent = allCustomers.filter(c => c.status === "approved").length;
  document.getElementById("stat-pending").textContent  = allCustomers.filter(c => c.status === "pending").length;
  document.getElementById("stat-archived").textContent = allCustomers.filter(c => c.status === "archived").length;
}

export function updateCounts() {
  const { allCustomers } = state;
  const approved     = allCustomers.filter(c => c.status === "approved").length;
  const pendingCount = allCustomers.filter(c => c.status === "pending").length;

  document.getElementById("customers-count").textContent = approved;

  const badge     = document.getElementById("approvals-count");
  const navBadge  = document.getElementById("pending-nav-badge");
  badge.textContent   = pendingCount;
  badge.style.display = pendingCount > 0 ? "" : "none";
  navBadge.textContent   = pendingCount || "";
  navBadge.style.display = pendingCount > 0 ? "" : "none";
}

// ──────────────────────────────────────────────
//  Recent Customers (Dashboard)
// ──────────────────────────────────────────────
export function renderRecentCustomers() {
  const recent    = state.allCustomers.slice(0, 5);
  const container = document.getElementById("recent-customers-table");

  if (recent.length === 0) {
    container.innerHTML = emptyState("🌲", "لا يوجد زبائن بعد", "أضف أول زبون للبدء");
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الاسم</th>
          <th>الهاتف</th>
          <th>الحالة</th>
          <th>التاريخ</th>
        </tr>
      </thead>
      <tbody>
        ${recent.map(c => `
          <tr>
            <td><b>${escHtml(c.name)}</b></td>
            <td dir="ltr">${escHtml(c.phone || "")}</td>
            <td>${statusBadge(c.status)}</td>
            <td style="color:var(--text3);font-size:13px">${formatDate(c.createdAt)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

// ──────────────────────────────────────────────
//  Customers Table (Customers Page)
// ──────────────────────────────────────────────
export function renderCustomers() {
  const search = (document.getElementById("search-input")?.value || "").toLowerCase();
  const { allCustomers, currentFilter, currentUserData } = state;

  const list = allCustomers.filter(c => {
    if (currentFilter !== "all" && c.status !== currentFilter) return false;
    if (!search) return true;
    return (
      (c.name     || "").toLowerCase().includes(search) ||
      (c.phone    || "").includes(search)               ||
      (c.keywords || "").toLowerCase().includes(search) ||
      (c.region   || "").toLowerCase().includes(search)
    );
  });

  const container = document.getElementById("customers-table-body");
  if (list.length === 0) {
    container.innerHTML = emptyState("🔍", "لا توجد نتائج", "جرب كلمات بحث مختلفة");
    return;
  }

  const isAdmin = currentUserData?.role === "admin";
  const isMod   = currentUserData?.role === "moderator";
  const canEdit = isAdmin || isMod;

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الاسم</th>
          <th>الهاتف</th>
          <th>المنطقة</th>
          <th>الكلمات المفتاحية</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${list.map(c => `
          <tr>
            <td><b>${escHtml(c.name || "")}</b></td>
            <td dir="ltr">${escHtml(c.phone || "")}</td>
            <td>${escHtml(c.region || "—")}</td>
            <td>${renderKeywords(c.keywords)}</td>
            <td>${statusBadge(c.status)}</td>
            <td>
              <div class="actions-row">
                <button class="btn btn-outline btn-sm" onclick="viewCustomer('${c.id}')">عرض</button>
                ${c.maps ? `<a href="${escHtml(c.maps)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">🗺️</a>` : ""}
                ${canEdit ? `<button class="btn btn-outline btn-sm" onclick="editCustomer('${c.id}')">✏️</button>` : ""}
                ${isAdmin ? `
                  ${c.status !== "approved"  ? `<button class="btn btn-success btn-sm" onclick="approveCustomer('${c.id}')">✅</button>` : ""}
                  ${c.status !== "archived"  ? `<button class="btn btn-outline btn-sm"  onclick="archiveCustomer('${c.id}')">📁</button>` : ""}
                  <button class="btn btn-danger btn-sm" onclick="confirmDelete('${c.id}')">🗑️</button>
                ` : ""}
              </div>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

// ──────────────────────────────────────────────
//  Map Page — Customer Links
// ──────────────────────────────────────────────
export function renderMapList() {
  const mapped    = state.allCustomers.filter(c => c.maps && c.status === "approved");
  const container = document.getElementById("map-customer-list");

  if (mapped.length === 0) {
    container.innerHTML = "<p style='color:var(--text3)'>لا يوجد زبائن بمواقع مضافة</p>";
    return;
  }

  container.innerHTML = mapped.map(c => `
    <a href="${escHtml(c.maps)}" target="_blank" rel="noopener" class="map-link">
      📍 ${escHtml(c.name)}
    </a>
  `).join("");
}

// ──────────────────────────────────────────────
//  Approvals Page
// ──────────────────────────────────────────────
export function renderApprovals() {
  const pending   = state.allCustomers.filter(c => c.status === "pending");
  const container = document.getElementById("approvals-list");

  if (pending.length === 0) {
    container.innerHTML = emptyState("✅", "لا توجد طلبات معلقة", "جميع الزبائن تمت الموافقة عليهم");
    return;
  }

  const isAdmin = state.currentUserData?.role === "admin";
  const isMod   = state.currentUserData?.role === "moderator";

  container.innerHTML = pending.map(c => `
    <div class="approval-card">
      <div class="approval-info">
        <h3>${escHtml(c.name)}</h3>
        <p>📞 ${escHtml(c.phone || "—")}</p>
        <p>📍 ${escHtml(c.region || "—")}</p>
        <p style="font-size:12px">أضافه: ${escHtml(c.addedBy || "—")} | ${formatDate(c.createdAt)}</p>
      </div>
      <div class="actions-row">
        ${(isAdmin || isMod) ? `<button class="btn btn-success btn-sm" onclick="approveCustomer('${c.id}')">✅ موافقة</button>` : ""}
        ${isAdmin ? `<button class="btn btn-danger btn-sm" onclick="confirmDelete('${c.id}')">رفض وحذف</button>` : ""}
      </div>
    </div>
  `).join("");
}

// ──────────────────────────────────────────────
//  Admin — Users List
// ──────────────────────────────────────────────
export function renderUsersAdmin() {
  const { allUsers, currentUserData } = state;
  const container = document.getElementById("users-admin-list");

  if (allUsers.length === 0) {
    container.innerHTML = "<p class='loading-text'>لا يوجد مستخدمون</p>";
    return;
  }

  const isAdmin = currentUserData?.role === "admin";

  container.innerHTML = allUsers.map(u => `
    <div class="user-row">
      <div class="user-row-avatar">${(u.name || "U").charAt(0).toUpperCase()}</div>
      <div class="user-row-info">
        <div class="user-row-name">${escHtml(u.name || "—")}</div>
        <div class="user-row-email">${escHtml(u.email || "")}</div>
      </div>
      ${isAdmin ? `
        <select class="role-select" onchange="changeUserRole('${u.id}', this.value)">
          <option value="user"      ${u.role === "user"      ? "selected" : ""}>👤 مستخدم</option>
          <option value="moderator" ${u.role === "moderator" ? "selected" : ""}>🛠️ مساعد</option>
          <option value="admin"     ${u.role === "admin"     ? "selected" : ""}>👑 مشرف</option>
        </select>
      ` : `<span style="font-size:12px;color:var(--text3)">${roleName(u.role)}</span>`}
    </div>
  `).join("");
}

// ──────────────────────────────────────────────
//  Admin — System Stats
// ──────────────────────────────────────────────
export function renderAdminStats() {
  const { allUsers, allCustomers } = state;
  const container = document.getElementById("admin-stats");
  if (!container) return;

  const items = [
    { icon: "👥", label: "إجمالي المستخدمين", value: allUsers.length },
    { icon: "👑", label: "مشرفون",             value: allUsers.filter(u => u.role === "admin").length },
    { icon: "🛠️", label: "مساعدون",            value: allUsers.filter(u => u.role === "moderator").length },
    { icon: "📋", label: "إجمالي الزبائن",     value: allCustomers.length },
    { icon: "✅", label: "زبائن مفعلون",       value: allCustomers.filter(c => c.status === "approved").length },
    { icon: "⏳", label: "بانتظار الموافقة",   value: allCustomers.filter(c => c.status === "pending").length },
  ];

  container.innerHTML = items.map(s => `
    <div class="admin-stat-item">
      <span>${s.icon}</span>
      <span class="label">${s.label}</span>
      <span class="value">${s.value}</span>
    </div>
  `).join("");
}

// ──────────────────────────────────────────────
//  View Customer Modal Content
// ──────────────────────────────────────────────
export function renderViewModal(c) {
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <h2 style="font-size:22px;font-weight:700">${escHtml(c.name)}</h2>
      ${statusBadge(c.status)}
    </div>
    <div class="detail-grid">
      <div class="detail-cell">
        <div class="detail-label">📞 الهاتف</div>
        <div class="detail-value" dir="ltr">${escHtml(c.phone || "—")}</div>
      </div>
      <div class="detail-cell">
        <div class="detail-label">📍 المنطقة</div>
        <div class="detail-value">${escHtml(c.region || "—")}</div>
      </div>
    </div>
    ${c.keywords ? `
      <div style="margin-bottom:14px">
        <div style="font-size:12px;color:var(--text3);margin-bottom:8px">🏷️ الكلمات المفتاحية</div>
        <div>${renderKeywords(c.keywords)}</div>
      </div>
    ` : ""}
    ${c.notes ? `
      <div class="detail-notes">
        <div class="detail-label" style="margin-bottom:6px">📝 ملاحظات</div>
        <div style="font-size:14px;color:var(--text)">${escHtml(c.notes)}</div>
      </div>
    ` : ""}
    ${c.maps ? `
      <a href="${escHtml(c.maps)}" target="_blank" rel="noopener" class="btn btn-primary" style="margin-bottom:14px">
        🗺️ فتح الموقع في خرائط جوجل
      </a>
    ` : ""}
    <div class="detail-meta">
      أضيف بواسطة: ${escHtml(c.addedBy || "—")} | ${formatDate(c.createdAt)}
    </div>
  `;
}

// ──────────────────────────────────────────────
//  HTML Helpers
// ──────────────────────────────────────────────
function statusBadge(s) {
  return `<span class="status-badge status-${s || "pending"}">
    <span class="status-dot"></span>${statusLabel(s)}
  </span>`;
}

function roleName(r) {
  return { admin: "👑 مشرف", moderator: "🛠️ مساعد", user: "👤 مستخدم" }[r] || "مستخدم";
}

function emptyState(icon, title, subtitle) {
  return `
    <div class="empty-state">
      <div class="empty-icon">${icon}</div>
      <h3>${title}</h3>
      <p>${subtitle}</p>
    </div>
  `;
}
