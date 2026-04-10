// =============================================================
// firebase.js — Single source of truth for Firebase config
// Used by BOTH index.html and admin.html
// =============================================================

const firebaseConfig = {
  apiKey:            "AIzaSyApB2tw1OxHa3wW_rlWtYRjmxti1hNQ5Zw",
  authDomain:        "varaa-pickles-81c46.firebaseapp.com",
  projectId:         "varaa-pickles-81c46",
  storageBucket:     "varaa-pickles-81c46.firebasestorage.app",
  messagingSenderId: "1025409742239",
  appId:             "1:1025409742239:web:636d97bb19329545f5f9aa"
};

firebase.initializeApp(firebaseConfig);

const auth     = firebase.auth();
const db       = firebase.firestore();
const provider = new firebase.auth.GoogleAuthProvider();
