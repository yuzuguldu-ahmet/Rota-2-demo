// Rota 2.0 – hesap sistemi (Firebase Authentication, e-posta + şifre)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);
const screens = { auth: $("auth-screen"), verify: $("verify-screen"), home: $("home-screen") };

function show(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
}

function say(text, type = "") {
  $("message").textContent = text;
  $("message").className = type;
}

// Firebase ayarları henüz girilmediyse uyar, uygulamayı durdur
if (firebaseConfig.apiKey === "BURAYA_YAZ") {
  say("Firebase ayarları eksik: firebase-config.js dosyasını doldur.", "error");
  throw new Error("Firebase config missing");
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = "tr"; // doğrulama e-postaları Türkçe gelsin

// ---- Giriş / Kayıt sekmeleri ----
let mode = "login";
function setMode(next) {
  mode = next;
  $("tab-login").classList.toggle("active", mode === "login");
  $("tab-register").classList.toggle("active", mode === "register");
  $("submit-btn").textContent = mode === "login" ? "Giriş yap" : "Kayıt ol";
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  say("");
}
$("tab-login").onclick = () => setMode("login");
$("tab-register").onclick = () => setMode("register");

// Firebase hata kodlarını anlaşılır Türkçeye çevir
function friendlyError(err) {
  const map = {
    "auth/email-already-in-use": "Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.",
    "auth/invalid-email": "E-posta adresi geçersiz görünüyor.",
    "auth/weak-password": "Şifre çok zayıf. En az 8 karakter kullan.",
    "auth/invalid-credential": "E-posta ya da şifre yanlış.",
    "auth/too-many-requests": "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.",
    "auth/network-request-failed": "İnternet bağlantısı yok gibi görünüyor.",
  };
  return map[err.code] || "Bir şeyler ters gitti: " + err.code;
}

// ---- Form gönderme ----
$("auth-form").onsubmit = async (e) => {
  e.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  $("submit-btn").disabled = true;
  say("Bekle...");
  try {
    if (mode === "register") {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(user);
      say("Hesap açıldı! E-postanı kontrol et.", "ok");
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      say("");
    }
  } catch (err) {
    say(friendlyError(err), "error");
  } finally {
    $("submit-btn").disabled = false;
  }
};

// ---- Şifremi unuttum ----
$("forgot-btn").onclick = async () => {
  const email = $("email").value.trim();
  if (!email) return say("Önce e-posta adresini yaz.", "error");
  try {
    await sendPasswordResetEmail(auth, email);
    say("Şifre sıfırlama linki gönderildi.", "ok");
  } catch (err) {
    say(friendlyError(err), "error");
  }
};

// ---- Doğrulama ekranı ----
$("check-verified-btn").onclick = async () => {
  await auth.currentUser.reload();
  if (auth.currentUser.emailVerified) {
    show("home");
    $("user-email").textContent = auth.currentUser.email;
    say("E-posta doğrulandı ✅", "ok");
  } else {
    say("Henüz doğrulanmamış. Linke tıkladın mı?", "error");
  }
};

$("resend-btn").onclick = async () => {
  try {
    await sendEmailVerification(auth.currentUser);
    say("Link tekrar gönderildi.", "ok");
  } catch (err) {
    say(friendlyError(err), "error");
  }
};

document.querySelectorAll(".logout-btn").forEach((btn) => {
  btn.onclick = () => signOut(auth);
});

// ---- Kim giriş yaptı, hangi ekran açılacak? ----
onAuthStateChanged(auth, (user) => {
  if (!user) {
    show("auth");
  } else if (!user.emailVerified) {
    $("verify-email").textContent = user.email;
    show("verify");
  } else {
    $("user-email").textContent = user.email;
    show("home");
  }
});
