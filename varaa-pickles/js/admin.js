// =============================================================
// admin.js — Admin dashboard logic
// Order management, status updates, stats, search/filter
// =============================================================

// ── IMPORTANT: Set to YOUR Gmail address ───────────────────
var ADMIN_EMAILS = ["zorokingofhell3style@gmail.com",
                    "kavalianitha888@gmail.com"];// ← change this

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

// ── STATE ───────────────────────────────────────────────────
var allOrders = [];

// ── AUTH STATE ──────────────────────────────────────────────
auth.onAuthStateChanged(function (user) {
  if (!user) {
    showLockScreen();
    return;
  }
if (!ADMIN_EMAILS.includes(user.email)) {
  auth.signOut();
  alert("⛔ Access denied. This panel is for the supplier only.");
  return;
}  showAdminApp(user);
  loadAllOrders();
});

function adminSignIn() {
  document.getElementById("lock-error").textContent = "";
  signInWithGoogle();
}

function adminSignOut() {
  signOutUser();
}

function showLockScreen() {
  document.getElementById("lock-screen").style.display = "flex";
  document.getElementById("admin-app").style.display   = "none";
}

function showAdminApp(user) {
  document.getElementById("lock-screen").style.display = "none";
  document.getElementById("admin-app").style.display   = "block";
  document.getElementById("admin-avatar").innerHTML =
    '<img src="' + (user.photoURL || "") + '" alt="' + user.displayName + '" onerror="this.style.display=\'none\'">' +
    '<span>' + user.displayName.split(" ")[0] + '</span>';
}

function showLockError(msg) {
  var el = document.getElementById("lock-error");
  if (el) el.textContent = msg;
}

// ── LOAD ALL ORDERS ─────────────────────────────────────────
function loadAllOrders() {
  var grid = document.getElementById("orders-grid");
  grid.innerHTML = '<div class="state-msg"><span class="icon">⏳</span><p>Loading orders...</p></div>';

  db.collection("orders")
    .orderBy("createdAt", "desc")
    .get()
    .then(function (snap) {
      allOrders = [];
      snap.forEach(function (doc) {
        var data = doc.data();
        data.id  = doc.id;
        allOrders.push(data);
      });
      updateStats();
      applyFilters();
    })
    .catch(function (err) {
      console.error("loadAllOrders error:", err);
      grid.innerHTML = '<div class="state-msg"><span class="icon">❌</span><p>Failed to load orders. Check console.</p></div>';
    });
}

// ── STATS ───────────────────────────────────────────────────
function updateStats() {
  var counts  = { pending: 0, confirmed: 0, dispatched: 0, delivered: 0, cancelled: 0 };
  var revenue = 0;

  allOrders.forEach(function (o) {
    var s = o.status || "pending";
    if (counts[s] !== undefined) counts[s]++;
    if (s === "delivered") revenue += (o.total || 0);
  });

  document.getElementById("stat-total").textContent      = allOrders.length;
  document.getElementById("stat-pending").textContent    = counts.pending;
  document.getElementById("stat-confirmed").textContent  = counts.confirmed;
  document.getElementById("stat-dispatched").textContent = counts.dispatched;
  document.getElementById("stat-delivered").textContent  = counts.delivered;
  document.getElementById("stat-revenue").textContent    = "₹" + revenue.toLocaleString("en-IN");
}

// ── FILTER ──────────────────────────────────────────────────
function applyFilters() {
  var query  = document.getElementById("search-box").value.toLowerCase().trim();
  var status = document.getElementById("filter-status").value;

  var filtered = allOrders.filter(function (o) {
    var matchStatus = !status || (o.status || "pending") === status;
    var matchQuery  = !query  ||
      (o.name    || "").toLowerCase().includes(query) ||
      (o.email   || "").toLowerCase().includes(query) ||
      (o.phone   || "").toLowerCase().includes(query) ||
      (o.address || "").toLowerCase().includes(query);
    return matchStatus && matchQuery;
  });

  renderOrders(filtered);
}

// ── RENDER ORDERS ───────────────────────────────────────────
function renderOrders(orders) {
  var grid  = document.getElementById("orders-grid");
  var count = document.getElementById("orders-count");

  count.innerHTML = "Showing <strong>" + orders.length + "</strong> of <strong>" + allOrders.length + "</strong> orders";

  if (orders.length === 0) {
    grid.innerHTML = '<div class="state-msg"><span class="icon">🔍</span><p>No orders match your search.</p></div>';
    return;
  }

  grid.innerHTML = orders.map(function (o) {
    var status  = o.status || "pending";
    var dateStr = o.createdAt
      ? o.createdAt.toDate().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
      : "—";

    var itemRows = (o.items || []).map(function (i) {
      return "<tr>" +
        "<td>" + i.name + "</td>" +
        "<td>" + i.sizeLabel + "</td>" +
        "<td>" + i.qty + "</td>" +
        "<td>₹" + i.price + "</td>" +
        "<td class='item-subtotal'>₹" + (i.price * i.qty) + "</td>" +
      "</tr>";
    }).join("");

    var waMsg = encodeURIComponent(
      "Hi " + (o.name || "Customer") + "! Your Varaa Pickles order #" +
      o.id.slice(0, 8).toUpperCase() + " (₹" + o.total + ") status: " + status + "."
    );

    var phone = (o.phone || "").replace(/\D/g, "");

    return '<div class="order-card" id="card-' + o.id + '">' +

      '<div class="order-header" onclick="toggleCard(\'' + o.id + '\')">' +
        '<div class="order-num">#' + o.id.slice(0, 8).toUpperCase() + '</div>' +
        '<div class="order-customer">' +
          '<div class="customer-name">' + (o.name || "Unknown") + '</div>' +
          '<div class="customer-email">' + (o.email || "") + '</div>' +
        '</div>' +
        '<div class="order-meta-right">' +
          '<div class="order-total">₹' + (o.total || 0) + '</div>' +
          '<div class="order-date">' + dateStr + '</div>' +
        '</div>' +
        '<span class="status-badge status-' + status + '">' + status + '</span>' +
        '<span class="chevron">▼</span>' +
      '</div>' +

      '<div class="order-detail">' +
        '<div class="detail-grid">' +

          '<div class="detail-section">' +
            '<h4>Customer Details</h4>' +
            '<div class="detail-row"><span class="dl">Name</span><span class="dv">'    + (o.name    || "—") + '</span></div>' +
            '<div class="detail-row"><span class="dl">Email</span><span class="dv">'   + (o.email   || "—") + '</span></div>' +
            '<div class="detail-row"><span class="dl">Phone</span><span class="dv">'   + (o.phone   || "—") + '</span></div>' +
            '<div class="detail-row"><span class="dl">Address</span><span class="dv">' + (o.address || "—") + '</span></div>' +
            '<div class="detail-row"><span class="dl">Date</span><span class="dv">'    + dateStr             + '</span></div>' +
          '</div>' +

          '<div class="detail-section">' +
            '<h4>Items Ordered</h4>' +
            '<table class="items-table">' +
              '<thead><tr><th>Item</th><th>Size</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>' +
              '<tbody>' + itemRows + '</tbody>' +
            '</table>' +
          '</div>' +

        '</div>' +

        '<div class="status-section">' +
          '<label>Update Status:</label>' +
          '<select class="status-select" id="sel-' + o.id + '">' +
            '<option value="pending"    ' + (status === "pending"    ? "selected" : "") + '>Pending</option>'    +
            '<option value="confirmed"  ' + (status === "confirmed"  ? "selected" : "") + '>Confirmed</option>'  +
            '<option value="dispatched" ' + (status === "dispatched" ? "selected" : "") + '>Dispatched</option>' +
            '<option value="delivered"  ' + (status === "delivered"  ? "selected" : "") + '>Delivered</option>'  +
            '<option value="cancelled"  ' + (status === "cancelled"  ? "selected" : "") + '>Cancelled</option>'  +
          '</select>' +
          '<button class="update-btn" onclick="updateStatus(\'' + o.id + '\')">Update</button>' +
          '<a class="whatsapp-btn" href="https://wa.me/91' + phone + '?text=' + waMsg + '" target="_blank">💬 WhatsApp</a>' +
          '<a class="call-btn" href="tel:+91' + phone + '">📞 Call</a>' +
        '</div>' +

      '</div>' +

    '</div>';
  }).join("");
}

// ── TOGGLE CARD ─────────────────────────────────────────────
function toggleCard(id) {
  document.getElementById("card-" + id).classList.toggle("expanded");
}

// ── UPDATE STATUS ───────────────────────────────────────────
function updateStatus(orderId) {
  var sel       = document.getElementById("sel-" + orderId);
  var newStatus = sel.value;
  var btn       = sel.nextElementSibling;

  btn.disabled    = true;
  btn.textContent = "Saving...";

  db.collection("orders").doc(orderId).update({ status: newStatus })
    .then(function () {
      // Update local array without full reload
      var order = allOrders.find(function (o) { return o.id === orderId; });
      if (order) order.status = newStatus;
      updateStats();

      // Update badge in DOM without re-render
      var badge = document.querySelector("#card-" + orderId + " .status-badge");
      if (badge) {
        badge.className   = "status-badge status-" + newStatus;
        badge.textContent = newStatus;
      }

      showToast("✓ Order marked as " + newStatus, "success");
    })
    .catch(function (err) {
      console.error("updateStatus error:", err);
      showToast("Failed to update status.", "error");
    })
    .finally(function () {
      btn.disabled    = false;
      btn.textContent = "Update";
    });
}
