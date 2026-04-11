// =============================================================
// account.js — Account page logic
// Profile view/edit, address management, order history,
// reorder, and product review system
// =============================================================

// ── KEYS ────────────────────────────────────────────────────
var CART_KEY    = "varaa_cart";
var ADDR_KEY    = "varaa_default_address";
var PROFILE_KEY = "varaa_profile_extra"; // stores phone (name/email from Google)

// ── TOAST ────────────────────────────────────────────────────
var _toastTimer = null;
function showToast(msg, type) {
  var t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.className   = "show" + (type ? " " + type : "");
  if (_toastTimer) clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function () { t.className = ""; }, 3000);
}

// ── CART (minimal — needed for reorder only) ─────────────────
var cart = [];
try {
  var _raw = localStorage.getItem(CART_KEY);
  cart = _raw ? JSON.parse(_raw) : [];
} catch (e) { cart = []; }

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
  catch (e) { console.warn("saveCart failed:", e); }
}

// ── RATING STATE ─────────────────────────────────────────────
var selectedRating = 0;

function setRating(val) {
  selectedRating = val;
  updateStars(val, false);
}

function hoverRating(val) {
  updateStars(val, true);
}

function resetHover() {
  updateStars(selectedRating, false);
}

function updateStars(val, isHover) {
  var stars = document.querySelectorAll(".star");
  stars.forEach(function (s) {
    var sv = parseInt(s.dataset.val);
    s.classList.toggle("active", !isHover && sv <= val);
    s.classList.toggle("hover",   isHover && sv <= val);
  });
}

// ── AUTH STATE ───────────────────────────────────────────────
var currentUser = null;

auth.onAuthStateChanged(function (user) {
  currentUser = user;
  if (user) {
    document.getElementById("guest-area").style.display   = "none";
    document.getElementById("account-area").style.display = "block";
    renderNavAuth(user);
    displayProfile(user);
    loadSavedAddress();
    loadOrders(user.uid);
  } else {
    document.getElementById("guest-area").style.display   = "block";
    document.getElementById("account-area").style.display = "none";
    renderNavAuth(null);
  }
});

// ── NAVBAR AUTH ──────────────────────────────────────────────
function renderNavAuth(user) {
  var area = document.getElementById("auth-area");
  if (!area) return;
  if (!user) {
    area.innerHTML = '<button class="sign-in-btn" onclick="signInWithGoogle()">Sign In</button>';
    return;
  }
  area.innerHTML =
    '<a href="account.html" style="display:flex;align-items:center;gap:8px;text-decoration:none;">' +
      '<img src="' + (user.photoURL || "") + '" style="width:32px;height:32px;border-radius:50%;border:2px solid var(--gold);" onerror="this.style.display=\'none\'">' +
      '<span style="color:var(--text-light);font-size:0.88rem;font-weight:700;">' + user.displayName.split(" ")[0] + '</span>' +
    '</a>';
}

// ── PROFILE DISPLAY ──────────────────────────────────────────
function displayProfile(user) {
  document.getElementById("profile-name").textContent  = user.displayName || "—";
  document.getElementById("profile-email").textContent = user.email || "—";
  document.getElementById("edit-email").value          = user.email || "";
  document.getElementById("edit-name").value           = user.displayName || "";

  // Photo
  var photo    = document.getElementById("profile-photo");
  var initials = document.getElementById("profile-initials");
  if (user.photoURL) {
    photo.src              = user.photoURL;
    photo.style.display    = "block";
    initials.style.display = "none";
  } else {
    photo.style.display    = "none";
    initials.style.display = "flex";
    initials.textContent   = (user.displayName || "U").charAt(0).toUpperCase();
  }

  // Load saved phone from localStorage
  var extra = {};
  try { extra = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}"); } catch (e) {}
  var phone = extra.phone || "";
  document.getElementById("profile-phone-display").textContent = phone ? "📞 " + phone : "📞 No phone saved";
  document.getElementById("edit-phone").value = phone;
}

// ── PROFILE EDIT ─────────────────────────────────────────────
function showEditForm() {
  document.getElementById("profile-view").style.display      = "none";
  document.getElementById("profile-edit-form").style.display = "block";
}

function hideEditForm() {
  document.getElementById("profile-edit-form").style.display = "none";
  document.getElementById("profile-view").style.display      = "block";
}

function saveProfile() {
  var name  = document.getElementById("edit-name").value.trim();
  var phone = document.getElementById("edit-phone").value.trim();

  if (!name) { showToast("Name cannot be empty.", "error"); return; }

  // Save phone to localStorage (name update goes to Firebase Auth)
  var extra = {};
  try { extra = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}"); } catch (e) {}
  extra.phone = phone;
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(extra)); } catch (e) {}

  // Update display name in Firebase Auth
  currentUser.updateProfile({ displayName: name })
    .then(function () {
      document.getElementById("profile-name").textContent         = name;
      document.getElementById("profile-phone-display").textContent = phone ? "📞 " + phone : "📞 No phone saved";
      hideEditForm();
      showToast("✓ Profile updated successfully!", "success");
    })
    .catch(function (err) {
      console.error("updateProfile error:", err);
      showToast("Failed to update name. Phone was saved.", "error");
      // Still update phone display even if Firebase update fails
      document.getElementById("profile-phone-display").textContent = phone ? "📞 " + phone : "📞 No phone saved";
      hideEditForm();
    });
}

// ── ADDRESS ──────────────────────────────────────────────────
function loadSavedAddress() {
  var addr = "";
  try { addr = localStorage.getItem(ADDR_KEY) || ""; } catch (e) {}

  if (addr) {
    document.getElementById("addr-field").value      = addr;
    document.getElementById("saved-addr-text").textContent = addr;
    document.getElementById("saved-addr-display").style.display = "block";
  }
}

function saveAddress() {
  var addr = document.getElementById("addr-field").value.trim();
  if (!addr) { showToast("Please enter an address.", "error"); return; }
  try {
    localStorage.setItem(ADDR_KEY, addr);
    document.getElementById("saved-addr-text").textContent = addr;
    document.getElementById("saved-addr-display").style.display = "block";
    showToast("✓ Address saved!", "success");
  } catch (e) {
    showToast("Could not save address.", "error");
  }
}

// ── LOAD ORDERS ──────────────────────────────────────────────
function loadOrders(uid) {
  var list = document.getElementById("orders-list");
  list.innerHTML = '<div class="empty-orders">Loading your orders...</div>';

  db.collection("orders")
    .where("uid", "==", uid)
    .orderBy("createdAt", "desc")
    .get()
    .then(function (snap) {
      if (snap.empty) {
        list.innerHTML = '<div class="empty-orders">No orders yet. <a href="menu.html">Browse the menu</a> and place your first order!</div>';
        return;
      }

      var html = "";
      snap.forEach(function (doc) {
        var d      = doc.data();
        var status = d.status || "pending";
        var date   = d.createdAt
          ? d.createdAt.toDate().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
          : "—";
        var itemLines = (d.items || []).map(function (i) {
          return i.name + " (" + i.sizeLabel + ") × " + i.qty + " — ₹" + (i.price * i.qty);
        }).join("<br>");

        html +=
          '<div class="order-card">' +
            '<div class="order-top">' +
              '<div>' +
                '<div class="order-id">#' + doc.id.slice(0, 8).toUpperCase() + '</div>' +
                '<div class="order-date">' + date + '</div>' +
              '</div>' +
              '<span class="status-badge status-' + status + '">' + status + '</span>' +
            '</div>' +
            '<div class="order-items-text">' + itemLines + '</div>' +
            '<div class="order-addr-text">📍 ' + (d.address || "—") + '</div>' +
            '<div class="order-bottom">' +
              '<span class="order-total-amt">₹' + d.total + '</span>' +
              '<button class="reorder-btn" onclick="reorder(\'' + doc.id + '\')">🔄 Reorder</button>' +
            '</div>' +
          '</div>';
      });

      list.innerHTML = html;
    })
    .catch(function (err) {
      console.error("loadOrders error:", err);
      list.innerHTML = '<div class="empty-orders" style="color:#f87171;">Could not load orders. Please try again.</div>';
    });
}

// ── REORDER ──────────────────────────────────────────────────
function reorder(orderId) {
  db.collection("orders").doc(orderId).get()
    .then(function (doc) {
      if (!doc.exists) { showToast("Order not found.", "error"); return; }

      var items = doc.data().items || [];

      // Merge into existing cart
      items.forEach(function (item) {
        var existing = cart.find(function (c) {
          return c.name === item.name && c.size === item.size;
        });
        if (existing) {
          existing.qty += item.qty;
        } else {
          cart.push({
            name:      item.name,
            size:      item.size,
            sizeLabel: item.sizeLabel,
            price:     item.price,
            qty:       item.qty
          });
        }
      });

      saveCart();
      showToast("✓ Items added to cart! Redirecting...", "success");
      setTimeout(function () {
        window.location.href = "index.html#menu";
      }, 1200);
    })
    .catch(function (err) {
      console.error("reorder error:", err);
      showToast("Could not reorder. Try again.", "error");
    });
}

// ── SIGN OUT ─────────────────────────────────────────────────
function doSignOut() {
  auth.signOut().then(function () {
    showToast("Signed out successfully.");
    setTimeout(function () { window.location.href = "index.html"; }, 1000);
  }).catch(function (err) {
    console.error("signOut error:", err);
    showToast("Error signing out.", "error");
  });
}

// ── REVIEW SYSTEM ────────────────────────────────────────────
function submitReview() {
  var product = document.getElementById("review-product").value;
  var text    = document.getElementById("review-text").value.trim();

  if (!product)          { showToast("Please select a product.", "error"); return; }
  if (selectedRating < 1){ showToast("Please select a star rating.", "error"); return; }
  if (!text)             { showToast("Please write your review.", "error"); return; }
  if (!currentUser)      { showToast("Please sign in to submit a review.", "error"); return; }

  var submitBtn = document.querySelector(".acc-card:last-child .save-btn");
  submitBtn.disabled    = true;
  submitBtn.textContent = "Submitting...";

  db.collection("reviews").add({
    uid:       currentUser.uid,
    name:      currentUser.displayName,
    email:     currentUser.email,
    photoURL:  currentUser.photoURL || "",
    product:   product,
    rating:    selectedRating,
    text:      text,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    approved:  false   // admin can approve before showing publicly
  })
  .then(function () {
    document.getElementById("review-submitted").style.display = "block";
    document.getElementById("review-text").value    = "";
    document.getElementById("review-product").value = "";
    selectedRating = 0;
    updateStars(0, false);
    showToast("✓ Review submitted! Thank you.", "success");
  })
  .catch(function (err) {
    console.error("submitReview error:", err);
    showToast("Failed to submit review. Try again.", "error");
  })
  .finally(function () {
    submitBtn.disabled    = false;
    submitBtn.textContent = "Submit Review";
  });
}

// ── HAMBURGER MENU ───────────────────────────────────────────
function toggleNavMenu() {
  var nav = document.getElementById("nav-links");
  if (nav) nav.classList.toggle("open");
}

// ── BACK TO TOP ──────────────────────────────────────────────
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

window.addEventListener("scroll", function () {
  var btn = document.getElementById("back-to-top");
  if (!btn) return;
  btn.classList.toggle("show", window.scrollY > 400);
});
