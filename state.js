/* ============================================
   state.js — Global Application State
   Home Pillars | أعمدة البيت
   ============================================ */

export const state = {
  // Firebase user object
  currentUser:     null,

  // Firestore user profile
  currentUserData: null,

  // All customers from Firestore (live)
  allCustomers: [],

  // All users from Firestore (live, admin only)
  allUsers: [],

  // Active filter on customers page
  currentFilter: "all",

  // ID of customer being edited (null = adding new)
  editingCustomerId: null,

  // Firestore unsubscribe functions
  customersUnsubscribe: null,
  usersUnsubscribe:     null,
};
