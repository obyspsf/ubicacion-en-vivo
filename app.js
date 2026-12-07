// 1) Pega aquí la configuración de tu proyecto Firebase (ver README.md).
const firebaseConfig = {
  apiKey: "AIzaSyDS1wGchwfhHN3KKN3Ne-of1rftESEL6gM",
  authDomain: "ubicacion-en-vivo-79abd.firebaseapp.com",
  databaseURL: "https://ubicacion-en-vivo-79abd-default-rtdb.firebaseio.com",
  projectId: "ubicacion-en-vivo-79abd",
  storageBucket: "ubicacion-en-vivo-79abd.firebasestorage.app",
  messagingSenderId: "805844791637",
  appId: "1:805844791637:web:fb4b9ccbac3b298c5d7fdc"
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getDatabase, ref, set, onValue, onDisconnect, remove, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

const $ = (id) => document.getElementById(id);
const nameInput = $("displayName");
const shareBtn = $("shareBtn");
const stopBtn = $("stopBtn");
const statusText = $("statusText");
const userList = $("userList");
const userCount = $("userCount");
const badge = $("connectionBadge");
const dialog = $("userDialog");

nameInput.value = localStorage.getItem("liveMapDisplayName") || "";

const map = L.map("map").setView([32.6245, -115.4523], 11); // Vista inicial aproximada de Mexicali; no es la ubicación del usuario.
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

let db, auth, myUid = null, watchId = null, sharing = false, latestUsers = {};
const markers = new Map();
let selectedDestination = null;
const icon = L.divIcon({
  className: "",
  html: '<div style="width:18px;height:18px;background:#0b9b6c;border:3px solid white;border-radius:50%;box-shadow:0 1px 7px #0006"></div>',
  iconSize: [18,18], iconAnchor: [9,9]
});

function setStatus(message, isError=false) {
  statusText.textContent = message;
  statusText.style.color = isError ? "#b42318" : "#087f5b";
}
function setConnected(connected) {
  badge.textContent = connected ? "Conectado" : "Sin conexión";
  badge.className = connected ? "badge badge-live" : "badge badge-muted";
}
function validConfig() {
  return (
    firebaseConfig.apiKey !== "REEMPLAZAR_API_KEY" &&
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    firebaseConfig.databaseURL &&
    /^https:\/\/.+/.test(firebaseConfig.databaseURL)
  );
}
function safeName(name) {
  return (name || "").trim().slice(0,32);
}
function formatAge(timestamp) {
  if (!timestamp) return "Actualizando ubicación";
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 10) return "Actualizado hace unos segundos";
  if (seconds < 60) return `Actualizado hace ${seconds} s`;
  return `Actualizado hace ${Math.floor(seconds/60)} min`;
}
function renderUsers(users) {
  latestUsers = users || {};
  const entries = Object.entries(latestUsers).filter(([uid,u]) =>
    uid !== myUid && u && Number.isFinite(u.lat) && Number.isFinite(u.lng));
  userCount.textContent = String(entries.length + (latestUsers[myUid] ? 1 : 0));
  userList.replaceChildren();

  const allEntries = Object.entries(latestUsers).filter(([,u]) =>
    u && Number.isFinite(u.lat) && Number.isFinite(u.lng));
  if (!allEntries.length) {
    userList.innerHTML = '<p class="empty">Aún no hay participantes compartiendo.</p>';
  }
  for (const [uid,u] of allEntries) {
    const marker = markers.get(uid) || L.marker([u.lat,u.lng], {icon}).addTo(map);
    marker.setLatLng([u.lat,u.lng]);
    marker.bindTooltip(escapeHtml(u.name || "Usuario"), {direction:"top"});
    marker.off("click");
    marker.on("click", () => openUser(uid,u));
    markers.set(uid, marker);

    const row = document.createElement("button");
    row.className = "user-row";
    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.textContent = (u.name || "?").trim().charAt(0).toUpperCase();
    const meta = document.createElement("span"); meta.className = "user-meta";
    const nm = document.createElement("span"); nm.className = "user-name"; nm.textContent = u.name || "Usuario";
    const tm = document.createElement("span"); tm.className = "user-time"; tm.textContent = formatAge(u.updatedAt);
    meta.append(nm,tm);
    const arrow = document.createElement("span"); arrow.className = "row-arrow"; arrow.textContent = "›";
    row.append(avatar,meta,arrow);
    row.addEventListener("click", () => openUser(uid,u));
    userList.append(row);
  }
  for (const [uid,marker] of markers) {
    if (!latestUsers[uid]) { map.removeLayer(marker); markers.delete(uid); }
  }
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function openUser(uid,u) {
  if (!u || !Number.isFinite(u.lat) || !Number.isFinite(u.lng)) return;
  selectedDestination = {lat:u.lat,lng:u.lng,name:u.name || "Participante"};
  $("dialogName").textContent = selectedDestination.name;
  $("dialogUpdated").textContent = formatAge(u.updatedAt);
  dialog.hidden = false;
}
$("closeDialog").addEventListener("click", () => dialog.hidden = true);
dialog.addEventListener("click", e => { if (e.target === dialog) dialog.hidden = true; });
$("goButton").addEventListener("click", () => {
  if (!selectedDestination) return;
  const {lat,lng} = selectedDestination;
  const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}&travelmode=driving`;
  window.open(url, "_blank", "noopener,noreferrer");
});

async function start() {
  if (!validConfig()) {
    setStatus("Falta configurar Firebase. Sigue los pasos del archivo README.md.", true);
    return;
  }
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getDatabase(app);
    await signInAnonymously(auth);
    myUid = auth.currentUser.uid;
    setConnected(true);
    onValue(ref(db, ".info/connected"), snap => setConnected(snap.val() === true));
    onValue(ref(db, "locations"), snap => renderUsers(snap.val() || {}));
    setStatus("Conectado. Escribe tu nombre y activa la ubicación cuando quieras.");
  } catch (err) {
    console.error(err);
    setStatus("No se pudo conectar con Firebase. Revisa la configuración y la autenticación anónima.", true);
  }
}

shareBtn.addEventListener("click", async () => {
  const displayName = safeName(nameInput.value);
  if (!displayName) { setStatus("Escribe el nombre con el que aparecerás.", true); nameInput.focus(); return; }
  if (!navigator.geolocation) { setStatus("Este navegador no permite geolocalización.", true); return; }
  if (!myUid || !db) { setStatus("Primero configura y conecta Firebase.", true); return; }
  if (!window.isSecureContext) { setStatus("El GPS requiere HTTPS (o localhost durante pruebas).", true); return; }

  localStorage.setItem("liveMapDisplayName", displayName);
  nameInput.disabled = true;
  shareBtn.disabled = true;
  setStatus("Solicitando permiso de ubicación…");
  try {
    const myRef = ref(db, `locations/${myUid}`);
    await onDisconnect(myRef).remove();
    watchId = navigator.geolocation.watchPosition(async position => {
      const {latitude,longitude,accuracy} = position.coords;
      try {
        await set(myRef, {
          name: displayName, lat: latitude, lng: longitude,
          accuracy: Math.round(accuracy), updatedAt: Date.now(),
          serverUpdatedAt: serverTimestamp()
        });
        sharing = true;
        stopBtn.disabled = false;
        setStatus(`Compartiendo ubicación. Precisión aproximada: ${Math.round(accuracy)} m.`);
        map.setView([latitude,longitude], Math.max(map.getZoom(),15));
      } catch (err) {
        console.error(err); setStatus("No se pudo publicar la ubicación. Revisa la conexión.", true);
      }
    }, error => {
      const messages = {
        1:"No autorizaste el acceso a la ubicación.",
        2:"No fue posible determinar tu ubicación.",
        3:"Se agotó el tiempo para obtener la ubicación."
      };
      setStatus(messages[error.code] || "Ocurrió un error al obtener la ubicación.", true);
      stopSharing();
    }, {enableHighAccuracy:true, maximumAge:5000, timeout:20000});
  } catch (err) {
    console.error(err); setStatus("No se pudo iniciar el seguimiento.", true);
    nameInput.disabled = false; shareBtn.disabled = false;
  }
});

async function stopSharing() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null; sharing = false;
  if (myUid && db) {
    try { await remove(ref(db, `locations/${myUid}`)); } catch (err) { console.error(err); }
  }
  nameInput.disabled = false;
  shareBtn.disabled = false;
  stopBtn.disabled = true;
  setStatus("Dejaste de compartir tu ubicación.");
}
stopBtn.addEventListener("click", stopSharing);
window.addEventListener("pagehide", () => {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
});

start();
