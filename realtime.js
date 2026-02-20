/* ============================================
   realtime.js — Firestore Real-Time Listeners
   Home Pillars | أعمدة البيت
   ============================================ */

import { db }       from "./firebase-config.js";
import { state }    from "./state.js";
import {
  collection, query, orderBy, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import {
  updateStats,
  renderCustomers,
  renderRecentCustomers,
  renderMapList,
  renderApprovals,
  updateCounts,
  renderUsersAdmin,
  renderAdminStats
} from "./render.js";

// ──────────────────────────────────────────────
//  Start all real-time listeners after login
// ──────────────────────────────────────────────
export function initRealtimeListeners() {
  listenToCustomers();

  const role = state.currentUserData?.role;
  if (role === "admin" || role === "moderator") {
    listenToUsers();
  }
}

// ──────────────────────────────────────────────
//  Unsubscribe all listeners on logout
// ──────────────────────────────────────────────
export function stopListeners() {
  if (state.customersUnsubscribe) state.customersUnsubscribe();
  if (state.usersUnsubscribe)     state.usersUnsubscribe();
  state.customersUnsubscribe = null;
  state.usersUnsubscribe     = null;
}

// ──────────────────────────────────────────────
//  Customers Listener
// ──────────────────────────────────────────────
function listenToCustomers() {
  const q = query(
    collection(db, "customers"),
    orderBy("createdAt", "desc")
  );

  state.customersUnsubscribe = onSnapshot(q, (snap) => {
    state.allCustomers = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Refresh all customer-dependent views
    updateStats();
    renderCustomers();
    renderRecentCustomers();
    renderMapList();
    renderApprovals();
    updateCounts();
  });
}

// ──────────────────────────────────────────────
//  Users Listener (admin / moderator only)
// ──────────────────────────────────────────────
function listenToUsers() {
  state.usersUnsubscribe = onSnapshot(
    collection(db, "users"),
    (snap) => {
      state.allUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      renderUsersAdmin();
      renderAdminStats();
    }
  );
}
