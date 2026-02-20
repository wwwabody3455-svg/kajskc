/* ============================================
   customers.js — Customer CRUD Operations
   Add / Edit / Delete / Approve / Archive / View
   Home Pillars | أعمدة البيت
   ============================================ */

import { db }         from "./firebase-config.js";
import { state }      from "./state.js";
import { showToast, showAlert, hideAlert, escHtml } from "./helpers.js";
import { renderViewModal, renderCustomers }          from "./render.js";
import {
  collection, doc,
  addDoc, updateDoc, deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// ──────────────────────────────────────────────
//  Open Modal — Add New Customer
// ──────────────────────────────────────────────
window.openAddCustomer = function () {
  state.editingCustomerId = null;
  document.getElementById("modal-title").textContent       = "إضافة زبون جديد";
  document.getElementById("save-customer-btn").textContent = "إضافة";
  clearCustomerForm();
  hideAlert(document.getElementById("customer-form-error"));
  openModal("customer-modal");
};

// ──────────────────────────────────────────────
//  Open Modal — Edit Existing Customer
// ──────────────────────────────────────────────
window.editCustomer = function (id) {
  const c = state.allCustomers.find(x => x.id === id);
  if (!c) return;

  state.editingCustomerId = id;
  document.getElementById("modal-title").textContent       = "تعديل بيانات الزبون";
  document.getElementById("save-customer-btn").textContent = "حفظ التعديلات";

  document.getElementById("c-name").value     = c.name     || "";
  document.getElementById("c-phone").value    = c.phone    || "";
  document.getElementById("c-maps").value     = c.maps     || "";
  document.getElementById("c-keywords").value = c.keywords || "";
  document.getElementById("c-region").value   = c.region   || "";
  document.getElementById("c-notes").value    = c.notes    || "";

  hideAlert(document.getElementById("customer-form-error"));
  openModal("customer-modal");
};

// ──────────────────────────────────────────────
//  Save Customer (Add or Edit)
// ──────────────────────────────────────────────
window.saveCustomer = async function () {
  const name    = document.getElementById("c-name").value.trim();
  const phone   = document.getElementById("c-phone").value.trim();
  const errorEl = document.getElementById("customer-form-error");

  hideAlert(errorEl);
  if (!name || !phone) { showAlert(errorEl, "الاسم ورقم الهاتف مطلوبان"); return; }

  const { currentUserData, currentUser, editingCustomerId } = state;
  const isAdmin     = currentUserData?.role === "admin";
  const isMod       = currentUserData?.role === "moderator";
  const autoApprove = isAdmin || isMod;

  const data = {
    name,
    phone,
    maps:     document.getElementById("c-maps").value.trim(),
    keywords: document.getElementById("c-keywords").value.trim(),
    region:   document.getElementById("c-region").value.trim(),
    notes:    document.getElementById("c-notes").value.trim(),
    addedBy:   currentUserData?.name || currentUser?.email || "مجهول",
    addedById: currentUser?.uid,
    updatedAt: serverTimestamp()
  };

  try {
    if (editingCustomerId) {
      // Update existing
      await updateDoc(doc(db, "customers", editingCustomerId), data);
      showToast("تم تحديث بيانات الزبون ✅", "success");
    } else {
      // Add new
      data.status    = autoApprove ? "approved" : "pending";
      data.createdAt = serverTimestamp();
      await addDoc(collection(db, "customers"), data);

      const msg = autoApprove
        ? "تمت إضافة الزبون بنجاح ✅"
        : "تم إرسال طلب الإضافة للمراجعة ⏳";
      showToast(msg, "success");
    }

    closeModal("customer-modal");
  } catch (e) {
    showAlert(errorEl, "حدث خطأ: " + e.message);
  }
};

// ──────────────────────────────────────────────
//  View Customer Details
// ──────────────────────────────────────────────
window.viewCustomer = function (id) {
  const c = state.allCustomers.find(x => x.id === id);
  if (!c) return;
  document.getElementById("view-modal-body").innerHTML = renderViewModal(c);
  openModal("view-modal");
};

// ──────────────────────────────────────────────
//  Approve Customer
// ──────────────────────────────────────────────
window.approveCustomer = async function (id) {
  await updateDoc(doc(db, "customers", id), {
    status:     "approved",
    approvedBy: state.currentUser?.uid,
    approvedAt: serverTimestamp()
  });
  showToast("تمت الموافقة على الزبون ✅", "success");
};

// ──────────────────────────────────────────────
//  Archive Customer
// ──────────────────────────────────────────────
window.archiveCustomer = async function (id) {
  await updateDoc(doc(db, "customers", id), { status: "archived" });
  showToast("تم أرشفة الزبون 📁", "info");
};

// ──────────────────────────────────────────────
//  Confirm Delete Modal
// ──────────────────────────────────────────────
window.confirmDelete = function (id) {
  openModal("confirm-modal");
  document.getElementById("confirm-delete-btn").onclick = () => deleteCustomer(id);
};

async function deleteCustomer(id) {
  await deleteDoc(doc(db, "customers", id));
  closeModal("confirm-modal");
  showToast("تم حذف الزبون 🗑️", "success");
}

// ──────────────────────────────────────────────
//  Filter & Search
// ──────────────────────────────────────────────
window.filterCustomers = function () { renderCustomers(); };

window.setFilter = function (f, el) {
  state.currentFilter = f;
  document.querySelectorAll(".filter-pill").forEach(p => p.classList.remove("active"));
  el.classList.add("active");
  renderCustomers();
};

// ──────────────────────────────────────────────
//  Helpers
// ──────────────────────────────────────────────
function clearCustomerForm() {
  ["c-name","c-phone","c-maps","c-keywords","c-region","c-notes"]
    .forEach(id => { document.getElementById(id).value = ""; });
}
