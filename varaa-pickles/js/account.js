// =============================================================
// account.js — Account page logic
// Profile display, order history, address management
// =============================================================

// ── LOCALSTORAGE ────────────────────────────────────────────
var ADDRESS_KEY = "varaa_default_address";

function saveAddress(event) {
  event.preventDefault();
  var addr = document.getElementById("addr-field").value.trim();
  if (!addr) {
    showToast("Please enter an address");
    return;
  }
  try {
    localStorage.setItem(ADDRESS_KEY, addr);
    document.getElementById("address-saved").style.display = "block";
    setTimeout(function() {
      document.getElementById("address-saved").style.display = "none";
    }, 3000);
    showToast("Address saved successfully!");
  } catch (e) {
    console.warn("saveAddress failed:", e);
  }
}

function loadSavedAddress() {
  try {
    var addr = localStorage.getItem(ADDRESS_KEY);
    if (addr) {
      document.getElementById("addr-field").value = addr;
      document.getElementById("addr-input").value = addr;
    }
  } catch (e) {
    console.warn("loadSavedAddress failed:", e);
  }
}

// ── AUTH & UI ───────────────────────────────────────────────
function onAuthChanged(user) {
  var guestArea = document.getElementById("guest-area");
  var accountArea = document.getElementById("account-area");

  if (user) {
    guestArea.style.display = "none";
    accountArea.style.display = "block";
    displayProfile(user);
    loadOrders(user.uid);
    loadSavedAddress();
  } else {
    guestArea.style.display = "block";
    accountArea.style.display = "none";
  }
}

function displayProfile(user) {
  document.getElementById("profile-name").textContent = user.displayName || "User";
  document.getElementById("profile-email").textContent = user.email || "";
  if (user.photoURL) {
    document.getElementById("profile-photo").src = user.photoURL;
  }
}

function loadOrders(uid) {
  var ordersList = document.getElementById("orders-list");
  ordersList.innerHTML = '<p style="color: var(--muted); text-align: center;">Loading orders...</p>';

  db.collection("orders")
    .where("uid", "==", uid)
    .orderBy("createdAt", "desc")
    .get()
    .then(function(snapshot) {
      if (snapshot.empty) {
        ordersList.innerHTML = '<p style="color: var(--muted); text-align: center;">No orders yet. <a href="menu.html" style="color: var(--gold); text-decoration: underline;">Start shopping</a></p>';
        return;
      }

      var ordersHTML = "";
      snapshot.forEach(function(doc) {
        var order = doc.data();
        var items = order.items || [];
        var itemsHTML = items.map(function(item) {
          return item.name + " (" + item.sizeLabel + " × " + item.qty + ")";
        }).join("<br>");

        var statusClass = "status-" + (order.status || "pending");
        ordersHTML +=
          '<div class="order-card">' +
            '<div class="order-header">' +
              '<div>' +
                '<div class="order-id">Order #' + doc.id.substring(0, 8).toUpperCase() + '</div>' +
                '<div class="order-date">' + formatDate(order.createdAt) + '</div>' +
              '</div>' +
              '<span class="status-badge ' + statusClass + '">' + (order.status || "Pending").toUpperCase() + '</span>' +
            '</div>' +
            '<div class="order-items">' + itemsHTML + '</div>' +
            '<div class="order-total">Total: ₹' + order.total + '</div>' +
            '<div class="order-address"><strong>Delivery:</strong> ' + order.address + '</div>' +
            '<button class="btn-primary" style="margin-top: 12px; font-size: 0.9rem; padding: 8px 16px;" onclick="reorder(\'' + doc.id + '\')">Reorder</button>' +
          '</div>';
      });

      ordersList.innerHTML = ordersHTML;
    })
    .catch(function(error) {
      console.error("Error loading orders:", error);
      ordersList.innerHTML = '<p style="color: #f87171;">Error loading orders. Please try again.</p>';
    });
}

function formatDate(timestamp) {
  if (!timestamp) return "";
  var date;
  if (typeof timestamp.toDate === "function") {
    date = timestamp.toDate();
  } else if (timestamp instanceof Date) {
    date = timestamp;
  } else {
    return "";
  }
  var day = String(date.getDate()).padStart(2, "0");
  var month = String(date.getMonth() + 1).padStart(2, "0");
  var year = date.getFullYear();
  return day + "/" + month + "/" + year;
}


var CART_KEY = "varaa_cart";

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
  catch(e) {}
}

function showToast(msg, type) {
  var t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.className = "show" + (type ? " " + type : "");
  setTimeout(function() { t.className = ""; }, 3000);
}

// cart for reorder
var cart = [];
try {
  var _raw = localStorage.getItem(CART_KEY);
  cart = _raw ? JSON.parse(_raw) : [];
} catch(e) { cart = []; }

function reorder(orderId) {
  db.collection("orders")
    .doc(orderId)
    .get()
    .then(function(doc) {
      if (!doc.exists) {
        showToast("Order not found");
        return;
      }
      var order = doc.data();
      var items = order.items || [];

      // Add items to cart
      cart.splice(0, cart.length); // Clear cart
      items.forEach(function(item) {
        cart.push({
          name: item.name,
          size: item.size,
          sizeLabel: item.sizeLabel,
          price: item.price,
          qty: item.qty
        });
      });

      saveCart();
      renderCart();
      showToast("Order added to cart!");
      // Redirect to menu
      window.location.href = "index.html#menu";
    })
    .catch(function(error) {
      console.error("Error reordering:", error);
      showToast("Error reordering. Please try again.");
    });
}

function signOut() {
  auth.signOut().then(function() {
    showToast("Signed out successfully");
    window.location.href = "account.html";
  }).catch(function(error) {
    console.error("Error signing out:", error);
    showToast("Error signing out");
  });
}

// ── INIT ────────────────────────────────────────────────────
auth.onAuthStateChanged(function(user) {
  onAuthChanged(user);
});
