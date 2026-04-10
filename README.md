# 🫙 Varaa Pickles — Order Management System

A full-stack web application for a homemade pickle business based in Hyderabad, India. Customers can browse the menu, add items to a cart, and place orders. The supplier manages all orders through a secure admin dashboard.

---

## 🚀 Live Demo

> Deploy to Netlify by dragging the project folder to [netlify.com/drop](https://netlify.com/drop)

---

## ✨ Features

### Customer Side
- 🛒 **Shopping cart** with size selection, quantity controls, and localStorage persistence
- 🔐 **Google Sign-In** via Firebase Authentication
- 📦 **Order placement** with delivery address and phone — saved to Firestore
- 📋 **Order history** — customers see all their past orders with status
- 📱 **Responsive design** — works on mobile and desktop

### Admin Side
- 🔒 **Protected admin panel** — only the supplier's Gmail can access it
- 📊 **Live stats dashboard** — total orders, pending/confirmed/dispatched/delivered counts, revenue
- 🔍 **Search & filter** — find orders by name, email, phone, or address
- ✏️ **Status management** — update order status with one click (Pending → Confirmed → Dispatched → Delivered)
- 💬 **WhatsApp & Call** — contact customer directly from the order card

---

## 🛠 Tech Stack

| Layer          | Technology                        |
|----------------|-----------------------------------|
| Structure      | HTML5                             |
| Styling        | CSS3 with custom properties       |
| Logic          | Vanilla JavaScript (ES6)          |
| Authentication | Firebase Authentication (Google)  |
| Database       | Firebase Firestore (NoSQL)        |
| Fonts          | Google Fonts (Playfair Display + Lato) |
| Hosting        | Netlify                           |

---

## 📁 Project Structure

```
varaa-pickles/
│
├── index.html          ← Customer-facing storefront
├── admin.html          ← Supplier admin dashboard
├── README.md
│
├── css/
│   └── styles.css      ← Shared stylesheet for both pages
│
├── js/
│   ├── firebase.js     ← Firebase config + init (single source of truth)
│   ├── auth.js         ← Shared sign-in / sign-out logic
│   ├── app.js          ← Customer logic (cart, orders, UI)
│   └── admin.js        ← Admin logic (order management, stats)
│
└── assets/
    └── (product images — future)
```

---

## 🔐 Security

- Firebase Authentication required to place orders
- Firestore rules enforce authentication on all reads/writes:
  ```
  allow read, write: if request.auth != null;
  ```
- Admin panel protected by email check — unauthorised users are immediately signed out
- Firebase config keys are safe to commit (they are public identifiers, not secrets — security is enforced by Firestore rules)

---

## 🗄 Firestore Data Model

### `orders` collection

```js
{
  uid:       "user-firebase-uid",
  name:      "Customer Name",
  email:     "customer@gmail.com",
  phone:     "+91 98765 43210",
  address:   "House No., Street, Area, Hyderabad",
  items: [
    { name: "Mutton Pickle", size: "500", sizeLabel: "500g", price: 1100, qty: 2 }
  ],
  total:     2200,
  status:    "pending",   // pending | confirmed | dispatched | delivered | cancelled
  createdAt: Timestamp
}
```

---

## ⚙️ Setup & Deployment

### 1. Firebase Setup
1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create project → Enable Google Sign-In under Authentication
3. Create Firestore database in `asia-south1` region (test mode first)
4. Go to Project Settings → Web app → copy `firebaseConfig`
5. Paste config into `js/firebase.js`

### 2. Set Admin Email
Open `js/admin.js` and set your Gmail:
```js
var ADMIN_EMAIL = "your@gmail.com";
```

### 3. Deploy to Netlify
1. Go to [netlify.com](https://netlify.com) → drag the project folder
2. Copy your Netlify URL (e.g. `varaa-pickles.netlify.app`)
3. Firebase Console → Authentication → Settings → Authorized Domains → Add your URL

### 4. Firestore Security Rules
Update rules before going live:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /orders/{orderId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

## 📸 Screenshots

> *(Add screenshots after deploying)*

---

## 🧠 Key Learnings

- Firebase Authentication flow and `onAuthStateChanged` listener pattern
- Firestore real-time database — reading, writing, and querying with filters
- localStorage for cart persistence across page refreshes
- JavaScript reference vs copy — why `cart.splice()` not `cart = []`
- Modular project structure — separating config, auth, and page logic
- Admin dashboard design with search, filter, and status management

---

## 👨‍💻 Built By

**Prasad K** — B.Tech CSE, Methodist College of Engineering & Technology, Hyderabad  
GitHub: [github.com/prasadk1628](https://github.com/prasadk1628)

---

## 📄 License

This project is for personal and portfolio use.
