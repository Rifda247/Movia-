//  auth.js — Firebase Authentication for Movia
//  Handles: Email/Password, Google OAuth, session state

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";

// ─────────────────────────────────────────────
//  FIREBASE CONFIG
// ─────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyCNDY02p3MegvG_C_0xVoYoTqCmXqHE0LY",
  authDomain: "movia-a19e7.firebaseapp.com",
  projectId: "movia-a19e7",
  storageBucket: "movia-a19e7.firebasestorage.app",
  messagingSenderId: "570145734222",
  appId: "1:570145734222:web:9b088ea1fdd189b2148d1f",
  measurementId: "G-8VXJ5WB0T5",
};

// Init Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// ─────────────────────────────────────────────
//  REDIRECT HELPER
//  All successful logins/signups go to index.html
// ─────────────────────────────────────────────
function goToApp() {
  window.location.href = "index.html";
}

// ─────────────────────────────────────────────
//  MODAL ELEMENTS
// ─────────────────────────────────────────────
const modal = document.getElementById("auth-modal");
const modalOverlay = document.getElementById("modal-overlay");
const closeModalBtn = document.getElementById("close-modal");

const loginView = document.getElementById("login-view");
const signupView = document.getElementById("signup-view");
const resetView = document.getElementById("reset-view");

const loginError = document.getElementById("login-error");
const signupError = document.getElementById("signup-error");
const resetMsg = document.getElementById("reset-msg");

// Nav elements
const navLoginBtn = document.getElementById("nav-login-btn");
const navSignupBtn = document.getElementById("nav-signup-btn");
const mobileLoginBtn = document.getElementById("mobile-login-btn");
const mobileSignupBtn = document.getElementById("mobile-signup-btn");
const heroLoginBtn = document.getElementById("hero-login-btn");
const heroSignupBtn = document.getElementById("hero-signup-btn");
const heroNotifyBtn = document.getElementById("hero-notify-btn");

// User state elements
const navAuthArea = document.getElementById("nav-auth-area");
const navUserArea = document.getElementById("nav-user-area");
const userAvatar = document.getElementById("user-avatar");
const userInitial = document.getElementById("user-initial");
const userDropdown = document.getElementById("user-dropdown");
const userNameLabel = document.getElementById("user-name-label");
const userEmailLabel = document.getElementById("user-email-label");
const logoutBtn = document.getElementById("logout-btn");

// ─────────────────────────────────────────────
//  OPEN / CLOSE MODAL
// ─────────────────────────────────────────────
function openModal(view = "login") {
  showView(view);
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  clearErrors();
}

function closeModal() {
  modal.classList.add("hidden");
  document.body.style.overflow = "";
  clearErrors();
}

function showView(view) {
  loginView.classList.add("hidden");
  signupView.classList.add("hidden");
  resetView.classList.add("hidden");
  if (view === "login") loginView.classList.remove("hidden");
  if (view === "signup") signupView.classList.remove("hidden");
  if (view === "reset") resetView.classList.remove("hidden");
}

function clearErrors() {
  [loginError, signupError, resetMsg].forEach((el) => {
    el.textContent = "";
    el.className = "text-sm mt-3 text-center hidden";
  });
}

function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove("hidden", "text-green-400");
  el.classList.add("text-red-400");
}

function showSuccess(el, msg) {
  el.textContent = msg;
  el.classList.remove("hidden", "text-red-400");
  el.classList.add("text-green-400");
}

// ─────────────────────────────────────────────
//  BIND OPEN TRIGGERS
// ─────────────────────────────────────────────
[navLoginBtn, mobileLoginBtn, heroLoginBtn].forEach((btn) =>
  btn?.addEventListener("click", () => openModal("login")),
);
[navSignupBtn, mobileSignupBtn, heroSignupBtn, heroNotifyBtn].forEach((btn) =>
  btn?.addEventListener("click", () => openModal("signup")),
);

closeModalBtn?.addEventListener("click", closeModal);
modalOverlay?.addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// Switch views inside modal
document
  .getElementById("go-to-signup")
  ?.addEventListener("click", () => showView("signup"));
document
  .getElementById("go-to-login")
  ?.addEventListener("click", () => showView("login"));
document
  .getElementById("go-to-reset")
  ?.addEventListener("click", () => showView("reset"));
document
  .getElementById("back-to-login")
  ?.addEventListener("click", () => showView("login"));

// ─────────────────────────────────────────────
//  EMAIL / PASSWORD — SIGN UP
//  New users → redirected to index.html
// ─────────────────────────────────────────────
document
  .getElementById("signup-form")
  ?.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const password = document.getElementById("signup-password").value;
    const confirm = document.getElementById("signup-confirm").value;

    if (password !== confirm)
      return showError(signupError, "Passwords do not match.");
    if (password.length < 6)
      return showError(signupError, "Password must be at least 6 characters.");

    const btn = e.target.querySelector("button[type=submit]");
    setLoading(btn, true);

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      goToApp(); // ← redirect to main app after signup
    } catch (err) {
      showError(signupError, friendlyError(err.code));
      setLoading(btn, false);
    }
  });

// ─────────────────────────────────────────────
//  EMAIL / PASSWORD — LOGIN
//  Returning users → redirected to index.html
// ─────────────────────────────────────────────
document.getElementById("login-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  const btn = e.target.querySelector("button[type=submit]");
  setLoading(btn, true);

  try {
    await signInWithEmailAndPassword(auth, email, password);
    goToApp(); // ← redirect to main app after login
  } catch (err) {
    showError(loginError, friendlyError(err.code));
    setLoading(btn, false);
  }
});

// ─────────────────────────────────────────────
//  GOOGLE OAUTH
//  Both new and returning Google users → index.html
// ─────────────────────────────────────────────
document.querySelectorAll(".google-signin-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    clearErrors();
    try {
      await signInWithPopup(auth, provider);
      goToApp(); // ← redirect to main app after Google sign-in
    } catch (err) {
      const activeError = loginView.classList.contains("hidden")
        ? signupError
        : loginError;
      showError(activeError, friendlyError(err.code));
    }
  });
});

//  PASSWORD RESET
//  No redirect — user stays on demo.html to sign in
document.getElementById("reset-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();

  const email = document.getElementById("reset-email").value.trim();
  const btn = e.target.querySelector("button[type=submit]");
  setLoading(btn, true);

  try {
    await sendPasswordResetEmail(auth, email);
    showSuccess(
      resetMsg,
      "If an account exists with this email, a reset link has been sent.",
    );
  } catch (err) {
    showError(resetMsg, friendlyError(err.code));
  } finally {
    setLoading(btn, false);
  }
});

// ─────────────────────────────────────────────
//  SIGN OUT
//  Signs user out and stays on current page
// ─────────────────────────────────────────────
logoutBtn?.addEventListener("click", async () => {
  await signOut(auth);
  userDropdown?.classList.add("hidden");
});

// ─────────────────────────────────────────────
//  USER AVATAR DROPDOWN TOGGLE
// ─────────────────────────────────────────────
userAvatar?.addEventListener("click", (e) => {
  e.stopPropagation();
  userDropdown?.classList.toggle("hidden");
});
document.addEventListener("click", () => userDropdown?.classList.add("hidden"));

// ─────────────────────────────────────────────
//  AUTH STATE OBSERVER
//  If already logged in and on demo.html → go straight to app
//  Updates nav UI on index.html when logged in
// ─────────────────────────────────────────────
onAuthStateChanged(auth, (user) => {
  const onLoginPage =
    window.location.pathname.includes("demo.html") ||
    window.location.pathname === "/" ||
    window.location.pathname === "";

  if (user) {
    // If user is already logged in and still on the login page, send them to the app
    if (onLoginPage) {
      goToApp();
      return;
    }

    // ── LOGGED IN — update nav UI on index.html ──
    navAuthArea?.classList.add("hidden");
    navUserArea?.classList.remove("hidden");

    const name = user.displayName || user.email.split("@")[0];
    const initials = name.charAt(0).toUpperCase();

    if (userInitial) userInitial.textContent = initials;
    if (userNameLabel) userNameLabel.textContent = name;
    if (userEmailLabel) userEmailLabel.textContent = user.email;

    // If user signed in with Google, show their profile photo
    if (user.photoURL && userAvatar) {
      userAvatar.style.backgroundImage = `url(${user.photoURL})`;
      userAvatar.style.backgroundSize = "cover";
      if (userInitial) userInitial.style.display = "none";
    }

    // Update all "Login to Watch" buttons → "Watch Now"
    document.querySelectorAll(".watch-btn").forEach((btn) => {
      btn.textContent = "▶ Watch Now";
      btn.classList.remove("from-cinegold", "to-goldDark");
      btn.classList.add("from-green-500", "to-emerald-600");
    });
  } else {
    // ── LOGGED OUT ──
    navAuthArea?.classList.remove("hidden");
    navUserArea?.classList.add("hidden");

    // Reset watch buttons back to locked state
    document.querySelectorAll(".watch-btn").forEach((btn) => {
      btn.textContent = "🔒 Login to Watch";
      btn.classList.remove("from-green-500", "to-emerald-600");
      btn.classList.add("from-cinegold", "to-goldDark");
    });
  }
});

// ─────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────
function setLoading(btn, loading) {
  if (!btn) return;
  btn.disabled = loading;
  btn.textContent = loading
    ? "Please wait…"
    : btn.dataset.label || btn.textContent;
}

function friendlyError(code) {
  const map = {
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password. Try again.",
    "auth/email-already-in-use": "This email is already registered.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/network-request-failed": "Network error. Check your connection.",
    "auth/too-many-requests": "Too many attempts. Try again later.",
    "auth/invalid-credential": "Invalid email or password.",
  };
  return map[code] || "Something went wrong. Please try again.";
}
