// =============================================================
// app.js — Customer side logic
// Cart, localStorage, menu, order placement, order history
// =============================================================

// ── TOAST ──────────────────────────────────────────────────
var _toastTimer = null;
function showToast(msg, type) {
  var t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.className   = "show" + (type ? " " + type : "");
  if (_toastTimer) clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function () { t.className = ""; }, 3000);
}

// ── LOCALSTORAGE ────────────────────────────────────────────
var CART_KEY = "varaa_cart";

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(window.cart)); }
  catch (e) { console.warn("saveCart failed:", e); }
}

function loadCart() {
  try {
    var raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function clearSavedCart() {
  try { localStorage.removeItem(CART_KEY); }
  catch (e) { console.warn("clearSavedCart failed:", e); }
}

// ── CART STATE ──────────────────────────────────────────────
// Single source of truth — window.cart and cart point to the same array
window.cart = loadCart();
var cart = window.cart;

// ── CART FUNCTIONS ──────────────────────────────────────────
function cartTotal() {
  return cart.reduce(function (sum, i) { return sum + i.price * i.qty; }, 0);
}

function addToCart(btn) {
  var card      = btn.closest(".menu-item");
  var name      = card.dataset.name;
  var size      = card.querySelector(".size-select").value;
  var sizeLabel = size === "1000" ? "1kg" : size + "g";
  var price     = parseInt(card.dataset["p" + size] || 0);

  if (!price) { showToast("Price not available for this size."); return; }

  var existing = cart.find(function (i) { return i.name === name && i.size === size; });
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ name: name, size: size, sizeLabel: sizeLabel, price: price, qty: 1 });
  }

  saveCart();
  renderCart();
  showToast("Added " + name + " (" + sizeLabel + ")");
}

function changeQty(index, delta) {
  if (!cart[index]) return;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart();
  renderCart();
}

function removeItem(index) {
  cart.splice(index, 1);
  saveCart();
  renderCart();
}

function renderCart() {
  var list  = document.getElementById("cart-items-list");
  var badge = document.getElementById("cart-count");
  var total = document.getElementById("cart-total");

  var totalQty = cart.reduce(function (s, i) { return s + i.qty; }, 0);
  badge.textContent  = totalQty;
  badge.style.display = totalQty > 0 ? "flex" : "none";
  total.textContent  = "₹" + cartTotal();

  if (cart.length === 0) {
    list.innerHTML = '<div class="cart-empty"><span class="empty-icon">🫙</span>Your cart is empty.<br>Add some pickles!</div>';
  } else {
    list.innerHTML = cart.map(function (item, idx) {
      return '<div class="cart-row">' +
        '<div class="cart-row-info">' +
          '<div class="cart-row-name">' + item.name + '</div>' +
          '<div class="cart-row-sub">' + item.sizeLabel + ' · ₹' + item.price + ' each</div>' +
        '</div>' +
        '<div class="qty-controls">' +
          '<button class="qty-btn" onclick="changeQty(' + idx + ',-1)">−</button>' +
          '<span class="qty-num">' + item.qty + '</span>' +
          '<button class="qty-btn" onclick="changeQty(' + idx + ',1)">+</button>' +
        '</div>' +
        '<button class="remove-btn" onclick="removeItem(' + idx + ')" title="Remove">✕</button>' +
      '</div>';
    }).join("");
  }

  updateCheckoutBtn();
}

// ── CART DRAWER ─────────────────────────────────────────────
function toggleCart() {
  document.getElementById("cart-drawer").classList.toggle("open");
  document.getElementById("cart-overlay").classList.toggle("open");
}

// ── ORDER MODAL ─────────────────────────────────────────────
function openOrderModal() {
  if (cart.length === 0) { showToast("Your cart is empty."); return; }
  var lines = cart.map(function (i) { return i.name + " (" + i.sizeLabel + ") × " + i.qty; }).join(", ");
  document.getElementById("modal-summary").innerHTML =
    "<strong>Order Summary</strong>" + lines + "<br><br>Total: ₹" + cartTotal();
  document.getElementById("order-modal").classList.add("open");
}

function closeOrderModal() {
  document.getElementById("order-modal").classList.remove("open");
}

document.addEventListener("DOMContentLoaded", function () {
  var modal = document.getElementById("order-modal");
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === this) closeOrderModal();
    });
  }
});

// ── CHECKOUT BUTTON STATE ───────────────────────────────────
function updateCheckoutBtn() {
  var btn  = document.getElementById("checkout-btn");
  var note = document.getElementById("cart-login-note");
  if (!btn) return;

  var user = auth.currentUser;

  if (cart.length === 0) {
    btn.disabled     = true;
    btn.textContent  = "Cart is Empty";
    note.textContent = "";
  } else if (!user) {
    btn.disabled     = true;
    btn.textContent  = "Sign In to Order";
    note.textContent = "Please sign in to place your order.";
  } else {
    btn.disabled     = false;
    btn.textContent  = "Place Order";
    note.textContent = "";
  }
}

// ── PLACE ORDER ─────────────────────────────────────────────
function placeOrder() {
  var addr  = document.getElementById("addr-input").value.trim();
  var phone = document.getElementById("phone-input").value.trim();
  var user  = auth.currentUser;

  if (!addr)          { showToast("Please enter your delivery address."); return; }
  if (!phone)         { showToast("Please enter your phone number."); return; }
  if (!user)          { showToast("Please sign in first."); return; }
  if (!cart.length)   { showToast("Your cart is empty."); return; }

  var confirmBtn       = document.getElementById("confirm-order-btn");
  confirmBtn.disabled  = true;
  confirmBtn.textContent = "Placing...";

  db.collection("orders").add({
    uid:       user.uid,
    name:      user.displayName,
    email:     user.email,
    items:     cart.map(function (i) { return Object.assign({}, i); }),
    total:     cartTotal(),
    address:   addr,
    phone:     phone,
    status:    "pending",
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function () {
    // Clear cart in-place (never cart = [])
    cart.splice(0, cart.length);
    clearSavedCart();
    renderCart();
    closeOrderModal();
    toggleCart();
    showToast("🎉 Order placed successfully!", "success");
    loadUserOrders(user.uid);
  }).catch(function (err) {
    console.error("placeOrder error:", err);
    showToast("Failed to place order. Try again.");
  }).finally(function () {
    confirmBtn.disabled    = false;
    confirmBtn.textContent = "✓ Place Order";
  });
}

// ── LOAD USER ORDER HISTORY ─────────────────────────────────
function loadUserOrders(uid) {
  var container = document.getElementById("orders-container");
  if (!container) return;
  container.innerHTML = '<div class="orders-loading">Loading your orders...</div>';

  db.collection("orders")
    .where("uid", "==", uid)
    .orderBy("createdAt", "desc")
    .get()
    .then(function (snap) {
      if (snap.empty) {
        container.innerHTML = '<div class="orders-empty">No orders yet. Place your first order! 🛒</div>';
        return;
      }
      var html = "";
      snap.forEach(function (doc) {
        var d    = doc.data();
        var date = d.createdAt
          ? d.createdAt.toDate().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
          : "—";
        var items = (d.items || []).map(function (i) {
          return "<li>" + i.name + " (" + i.sizeLabel + ") × " + i.qty + " — ₹" + (i.price * i.qty) + "</li>";
        }).join("");

        html +=
          '<div class="order-card">' +
            '<div class="order-card-header">' +
              '<span class="order-id">#' + doc.id.slice(0, 8).toUpperCase() + '</span>' +
              '<span class="order-status status-' + (d.status || "pending") + '">' + (d.status || "pending") + '</span>' +
              '<span class="order-date">' + date + '</span>' +
            '</div>' +
            '<ul class="order-items-list">' + items + '</ul>' +
            '<div class="order-meta">' +
              '<span class="order-address">📍 ' + (d.address || "—") + '</span>' +
              '<span class="order-total">₹' + d.total + '</span>' +
            '</div>' +
          '</div>';
      });
      container.innerHTML = html;
    })
    .catch(function (err) {
      console.error("loadUserOrders error:", err);
      container.innerHTML = '<div class="orders-empty">Could not load orders.</div>';
    });
}

function showOrdersGuest() {
  var container = document.getElementById("orders-container");
  if (container) {
    container.innerHTML = '<div class="orders-guest">🔒 Sign in with Google to view your past orders.</div>';
  }
}

// ── AUTH STATE (customer page) ──────────────────────────────
auth.onAuthStateChanged(function (user) {
  renderAuthArea(user);
  updateNavbarAccountLink(user);
  if (user) {
    showToast("Welcome, " + user.displayName.split(" ")[0] + "! 👋");
    loadUserOrders(user.uid);
  } else {
    showOrdersGuest();
  }
  updateCheckoutBtn();
});

function updateNavbarAccountLink(user) {
  var accountLink = document.getElementById("account-link");
  var signinBtn = document.getElementById("signin-btn");
  if (!accountLink || !signinBtn) return;
  
  if (user) {
    accountLink.style.display = "inline-block";
    signinBtn.style.display = "none";
  } else {
    accountLink.style.display = "none";
    signinBtn.style.display = "inline-block";
  }
}

function renderAuthArea(user) {
  var area = document.getElementById("auth-area");
  if (!area) return;
  if (!user) {
    area.innerHTML = '<button class="sign-in-btn" onclick="signInWithGoogle()">Sign In</button>';
    return;
  }
  area.innerHTML =
    '<div class="user-area">' +
      '<button class="user-btn" onclick="toggleDropdown()">' +
        '<img src="' + (user.photoURL || "") + '" alt="' + user.displayName + '" onerror="this.style.display=\'none\'">' +
        '<span class="user-name">' + user.displayName + '</span> ▾' +
      '</button>' +
      '<div class="user-dropdown" id="user-dropdown">' +
        '<button onclick="document.getElementById(\'orders-section\').scrollIntoView({behavior:\'smooth\'}); toggleDropdown(false);">📦 My Orders</button>' +
        '<button onclick="signOutUser()">🚪 Sign Out</button>' +
      '</div>' +
    '</div>';
}

// ── DROPDOWN ────────────────────────────────────────────────
function toggleDropdown(force) {
  var dd = document.getElementById("user-dropdown");
  if (!dd) return;
  if (force === false)     dd.classList.remove("open");
  else if (force === true) dd.classList.add("open");
  else                     dd.classList.toggle("open");
}

document.addEventListener("click", function (e) {
  var dd = document.getElementById("user-dropdown");
  if (!dd) return;
  if (!e.target.closest(".user-area")) dd.classList.remove("open");
});

// ── TAB SWITCHER ────────────────────────────────────────────
function showTab(tabId, btn) {
  document.querySelectorAll(".tab-panel").forEach(function (p) { p.classList.remove("active"); });
  document.querySelectorAll(".tab-btn").forEach(function (b)   { b.classList.remove("active"); });
  document.getElementById("tab-" + tabId).classList.add("active");
  btn.classList.add("active");
}

// ── HAMBURGER MENU ──────────────────────────────────────────
function toggleNavMenu() {
  var navLinks = document.getElementById("nav-links");
  if (navLinks) {
    navLinks.classList.toggle("open");
  }
}

// Close menu when a link is clicked
document.addEventListener("DOMContentLoaded", function () {
  var navLinks = document.getElementById("nav-links");
  if (navLinks) {
    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navLinks.classList.remove("open");
      });
    });
  }
});

// ── BACK-TO-TOP BUTTON ──────────────────────────────────────
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

window.addEventListener("scroll", function () {
  var btn = document.getElementById("back-to-top");
  if (!btn) return;
  
  if (window.scrollY > 400) {
    btn.classList.remove("hide");
    btn.classList.add("show");
  } else {
    btn.classList.add("hide");
    btn.classList.remove("show");
  }
});

// ── SCROLL REVEAL ANIMATION ─────────────────────────────────
function initScrollReveal() {
  if (!("IntersectionObserver" in window)) {
    // Fallback for older browsers
    document.querySelectorAll(".menu-item").forEach(function (el) {
      el.classList.add("reveal");
    });
    return;
  }
  
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("reveal");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
  
  document.querySelectorAll(".menu-item").forEach(function (el) {
    observer.observe(el);
  });
}

// ── INIT ────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", function () {
  renderCart();
  initScrollReveal();
});
