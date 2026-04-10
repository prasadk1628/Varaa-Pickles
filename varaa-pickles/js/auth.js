// =============================================================
// auth.js — Shared sign-in / sign-out logic
// Loaded by both index.html and admin.html
// =============================================================

function signInWithGoogle() {
  auth.signInWithPopup(provider).catch(function (err) {
    console.error("Sign-in error:", err);
    showToast("Sign-in failed: " + err.message, "error");
  });
}

function signOutUser() {
  auth.signOut().then(function () {
    showToast("Signed out successfully.");
  }).catch(function (err) {
    console.error("Sign-out error:", err);
  });
}
