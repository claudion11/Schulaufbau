// =====================================================================
// zugang.js – Admin nur mit Passwort, Gerät wird gemerkt
// ---------------------------------------------------------------------
// Besucher sehen den Knopf "Admin" gar nicht. Freischalten:
//   - Link mit #admin am Ende öffnen, oder
//   - 5x schnell auf das Logo oben links tippen.
// Dann kommt ein Passwort-Fenster. Stimmt das Passwort, merkt sich der
// Browser das (localStorage) und zeigt ab dann den Knopf "Admin" immer.
// "Abmelden" (Admin → Einstellungen) vergisst das Gerät wieder.
//
// Im Code steht NICHT das Passwort, nur ein "Fingerabdruck" davon
// (PBKDF2-SHA-256 mit Salz, 200 000 Runden). Aus dem Fingerabdruck kann
// man das Passwort nicht zurückrechnen, nur raten – darum ein langes
// Passwort nehmen.
//
// Grenze: GitHub Pages hat keinen Server. Wer sich mit Programmieren
// auskennt, kann den Admin trotzdem im Browser selbst einschalten. Das
// ist hier aber egal: Der Admin ändert nur etwas auf DIESEM Gerät, nie
// für andere Besucher.
//
// Neues Passwort: Fingerabdruck neu ausrechnen (siehe README) und
// ADMIN_FINGERABDRUCK ersetzen. Dann sind alle Geräte abgemeldet.
// =====================================================================

const ADMIN_SALZ = "ee09ed5f8017b27b7f54ad1a4c5e24f6";
const ADMIN_FINGERABDRUCK = "a7f59e108b3a8271dfcf5ef415fd375a8e095b7fb038200244690417d859d6fb";
const ADMIN_RUNDEN = 200000;
const ZUGANG_SCHLUESSEL = "schulnavi-admin-geraet";
let adminSitzung = false;   // freigeschaltet, aber Speichern ging nicht

function adminFrei() {
  try { return localStorage.getItem(ZUGANG_SCHLUESSEL) === ADMIN_FINGERABDRUCK; }
  catch (fehler) { return false; }
}

function hexZuBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return bytes;
}

// Passwort -> Fingerabdruck (als Hex-Text)
async function fingerabdruck(passwort) {
  const schluessel = await crypto.subtle.importKey("raw", new TextEncoder().encode(passwort), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexZuBytes(ADMIN_SALZ), iterations: ADMIN_RUNDEN, hash: "SHA-256" },
    schluessel, 256);
  return Array.from(new Uint8Array(bits)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}

// ----- Passwort-Fenster -----
const loginFenster = document.getElementById("login");
const loginForm = document.getElementById("login-form");
const loginFeld = document.getElementById("login-passwort");
const loginMeldung = document.getElementById("login-meldung");
let nachLogin = null;   // was nach richtigem Passwort passieren soll

function zeigeLogin(danach) {
  nachLogin = danach || null;
  loginMeldung.hidden = true;
  loginFeld.value = "";
  loginFenster.hidden = false;
  setTimeout(function () { loginFeld.focus(); }, 30);
}
function schliesseLogin() {
  loginFenster.hidden = true;
  nachLogin = null;
}

loginForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  const knopf = loginForm.querySelector("button[type=submit]");
  if (!window.crypto || !crypto.subtle) {
    loginMeldung.textContent = "Dieser Browser kann das Passwort nicht prüfen (nur über https).";
    loginMeldung.hidden = false;
    return;
  }
  knopf.disabled = true;
  let richtig = false;
  try { richtig = (await fingerabdruck(loginFeld.value)) === ADMIN_FINGERABDRUCK; }
  catch (fehler) { richtig = false; }
  knopf.disabled = false;
  if (!richtig) {
    loginMeldung.textContent = "Falsches Passwort.";
    loginMeldung.hidden = false;
    loginFeld.select();
    return;
  }
  try { localStorage.setItem(ZUGANG_SCHLUESSEL, ADMIN_FINGERABDRUCK); } catch (fehler) { /* dann nur bis zum Neuladen */ }
  adminSitzung = true;
  const danach = nachLogin;
  schliesseLogin();
  zugangAnzeigen();
  if (danach) danach();
});

document.getElementById("login-abbrechen").addEventListener("click", schliesseLogin);
loginFenster.addEventListener("click", function (e) { if (e.target === loginFenster) schliesseLogin(); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !loginFenster.hidden) schliesseLogin(); });

// Admin-Knopf oben nur zeigen, wenn das Gerät freigeschaltet ist
function zugangAnzeigen() {
  const frei = adminFrei() || adminSitzung;
  document.querySelector(".modus-schalter").hidden = !frei;
  return frei;
}

function adminAbmelden() {
  try { localStorage.removeItem(ZUGANG_SCHLUESSEL); } catch (fehler) { /* egal */ }
  adminSitzung = false;
}

// Geheimer Weg: 5x schnell aufs Logo tippen
(function () {
  let anzahl = 0, zeit = 0;
  document.querySelector(".kopf .logo").addEventListener("click", function () {
    const jetzt = Date.now();
    anzahl = (jetzt - zeit < 700) ? anzahl + 1 : 1;
    zeit = jetzt;
    if (anzahl >= 5) {
      anzahl = 0;
      if (typeof setzeModus === "function") setzeModus("admin", true);
    }
  });
})();

// Abmelden (Admin → Einstellungen)
document.getElementById("admin-abmelden").addEventListener("click", function () {
  adminAbmelden();
  setzeModus("besucher", true);
  zugangAnzeigen();
});
