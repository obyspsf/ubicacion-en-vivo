// Configuración Firebase del proyecto
const firebaseConfig = {
  apiKey: "AIzaSyDS1wGchwfhHN3KKN3Ne-of1rftESEL6gM",
  authDomain: "ubicacion-en-vivo-79abd.firebaseapp.com",
  databaseURL: "https://ubicacion-en-vivo-79abd-default-rtdb.firebaseio.com/",
  projectId: "ubicacion-en-vivo-79abd",
  storageBucket: "ubicacion-en-vivo-79abd.firebasestorage.app",
  messagingSenderId: "805844791637",
  appId: "1:805844791637:web:fb4b9ccbac3b298c5d7fdc"
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getDatabase, ref, set, onValue, onDisconnect, remove, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

const $ = id => document.getElementById(id);
const nameInput = $("displayName"), shareBtn = $("shareBtn"), stopBtn = $("stopBtn");
const statusText = $("statusText"), userList = $("userList"), userCount = $("userCount");
const badge = $("connectionBadge"), dialog = $("userDialog");

const NAME_KEY = "liveMapDisplayName";
const AUTO_KEY = "liveMapAutoShare";
nameInput.value = localStorage.getItem(NAME_KEY) || "";

const map = L.map("map", { tap: true }).setView([32.6245, -115.4523], 11);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

const otherCluster = L.markerClusterGroup({
  showCoverageOnHover: false, spiderfyOnMaxZoom: true, zoomToBoundsOnClick: true,
  maxClusterRadius: 38, disableClusteringAtZoom: 17
}).addTo(map);

let db, auth, myUid = null, watchId = null, nativeWatcherId = null, sharing = false;
let latestUsers = {}, selectedDestination = null, myPosition = null;
let followMyLocation = true, firstFix = true, programmaticMapChange = false;
const markers = new Map();
let myMarker = null, myAccuracyCircle = null;

// Detecta si se está ejecutando dentro de la APK nativa de Android
const isNativeApp = () => Boolean(window.Capacitor && window.Capacitor.isNativePlatform());
const getBgGeo = () => window.Capacitor?.Plugins?.BackgroundGeolocation;

const otherIcon = L.divIcon({
  className: "user-marker-wrap",
  html: '<div class="user-marker other-marker" aria-label="Otro usuario"></div>',
  iconSize: [30,30], iconAnchor: [15,15]
});
const myIcon = L.divIcon({
  className: "user-marker-wrap",
  html: '<div class="user-marker my-marker"><span>YO</span></div>',
  iconSize: [40,40], iconAnchor: [20,20]
});

function setStatus(message, isError=false) {
  statusText.textContent = message;
  statusText.style.color = isError ? "#b42318" : "#087f5b";
}

// Sincroniza el estado de la app con el Widget de Android
function syncAndroidWidget() {
  if (!isNativeApp()) return;
  const activeUsers = Object.entries(latestUsers || {})
    .filter(([, u]) => u && Number.isFinite(u.lat) && Number.isFinite(u.lng))
    .map(([uid, u]) => (u.name || "Usuario") + (uid === myUid ? " (tú)" : ""));

  const payload = JSON.stringify({
    isSharing: sharing,
    count: activeUsers.length,
    names: activeUsers.slice(0, 4).join(", ") || "Nadie en línea",
    updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });

  if (window.AndroidWidgetBridge && typeof window.AndroidWidgetBridge.updateWidget === "function") {
    window.AndroidWidgetBridge.updateWidget(payload);
  }
}

function setConnected(connected) {
  badge.textContent = connected ? "Conectado" : "Sin conexión";
  badge.className = connected ? "badge badge-live" : "badge badge-muted";
}
function validConfig() {
  return ["apiKey","authDomain","databaseURL","projectId","appId"].every(k =>
    typeof firebaseConfig[k] === "string" && firebaseConfig[k].trim() &&
    !firebaseConfig[k].includes("REEMPLAZAR")) &&
    /^https:\/\/.+/.test(firebaseConfig.databaseURL);
}
function safeName(name) { return (name || "").trim().slice(0,32); }
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function formatAge(timestamp) {
  if (!timestamp) return "Actualizando ubicación";
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 10) return "Actualizado hace unos segundos";
  if (seconds < 60) return `Actualizado hace ${seconds} s`;
  return `Actualizado hace ${Math.floor(seconds/60)} min`;
}
function setMapView(lat, lng, zoom, animate=true) {
  programmaticMapChange = true;
  map.setView([lat,lng], zoom, { animate });
  map.once("moveend", () => { programmaticMapChange = false; });
}
function centerOn(lat, lng, zoom=17) {
  setMapView(lat, lng, Math.max(map.getZoom(), zoom), true);
}
function centerMe() {
  if (myPosition) centerOn(myPosition.lat, myPosition.lng, 17);
  else setStatus("Todavía no se ha recibido tu ubicación.", true);
}
function openUser(uid, u) {
  if (!u || !Number.isFinite(u.lat) || !Number.isFinite(u.lng)) return;
  selectedDestination = { uid, lat:u.lat, lng:u.lng, name:u.name || "Participante" };
  $("dialogName").textContent = selectedDestination.name + (uid === myUid ? " (tú)" : "");
  $("dialogUpdated").textContent = formatAge(u.updatedAt);
  dialog.hidden = false;
}
function addUserRow(uid, u) {
  const row = document.createElement("div");
  row.className = "user-row";
  const avatar = document.createElement("span");
  avatar.className = uid === myUid ? "avatar my-avatar" : "avatar";
  avatar.textContent = (u.name || "?").trim().charAt(0).toUpperCase();
  const meta = document.createElement("span"); meta.className = "user-meta";
  const nm = document.createElement("span"); nm.className = "user-name";
  nm.textContent = (u.name || "Usuario") + (uid === myUid ? " (tú)" : "");
  const tm = document.createElement("span"); tm.className = "user-time"; tm.textContent = formatAge(u.updatedAt);
  meta.append(nm,tm);
  const actions = document.createElement("span"); actions.className = "user-actions";
  const view = document.createElement("button"); view.type = "button"; view.className = "small-action";
  view.textContent = "Ver en mapa"; view.addEventListener("click", () => centerOn(u.lat,u.lng));
  const details = document.createElement("button"); details.type = "button"; details.className = "small-action secondary-action";
  details.textContent = "Opciones"; details.addEventListener("click", () => openUser(uid,u));
  actions.append(view,details); row.append(avatar,meta,actions); userList.append(row);
}
function renderUsers(users) {
  latestUsers = users || {};
  const allEntries = Object.entries(latestUsers).filter(([,u]) =>
    u && Number.isFinite(u.lat) && Number.isFinite(u.lng));
  userCount.textContent = String(allEntries.length);
  userList.replaceChildren();
  if (!allEntries.length) userList.innerHTML = '<p class="empty">Aún no hay participantes compartiendo.</p>';

  for (const [uid,u] of allEntries) {
    if (uid === myUid) {
      if (!myMarker) myMarker = L.marker([u.lat,u.lng], {icon:myIcon, zIndexOffset:1000}).addTo(map);
      myMarker.setLatLng([u.lat,u.lng]);
      myMarker.bindTooltip("Tu ubicación", {direction:"top"});
      myMarker.off("click").on("click", () => openUser(uid,u));
      if (!myAccuracyCircle) myAccuracyCircle = L.circle([u.lat,u.lng], {
        radius: Math.max(5, Number(u.accuracy)||10), color:"#2563eb",
        fillColor:"#3b82f6", fillOpacity:.10, weight:1
      }).addTo(map);
      myAccuracyCircle.setLatLng([u.lat,u.lng]);
      myAccuracyCircle.setRadius(Math.max(5, Number(u.accuracy)||10));
    } else {
      let marker = markers.get(uid);
      if (!marker) {
        marker = L.marker([u.lat,u.lng], {icon:otherIcon});
        otherCluster.addLayer(marker);
        markers.set(uid,marker);
      }
      marker.setLatLng([u.lat,u.lng]);
      marker.bindTooltip(escapeHtml(u.name || "Usuario"), {direction:"top"});
      marker.off("click").on("click", () => openUser(uid,u));
    }
    addUserRow(uid,u);
  }
  for (const [uid,marker] of markers) {
    if (!latestUsers[uid]) { otherCluster.removeLayer(marker); markers.delete(uid); }
  }
  if (myUid && !latestUsers[myUid] && myMarker) {
    map.removeLayer(myMarker); myMarker = null;
    if (myAccuracyCircle) { map.removeLayer(myAccuracyCircle); myAccuracyCircle = null; }
  }
  syncAndroidWidget();
}

map.on("dragstart", () => { followMyLocation = false; });
map.on("zoomstart", () => { if (!programmaticMapChange) followMyLocation = false; });
$("recenterBtn").addEventListener("click", () => {
  followMyLocation = true; centerMe();
});

$("closeDialog").addEventListener("click", () => dialog.hidden = true);
dialog.addEventListener("click", e => { if (e.target === dialog) dialog.hidden = true; });
$("centerButton").addEventListener("click", () => {
  if (selectedDestination) centerOn(selectedDestination.lat, selectedDestination.lng);
  dialog.hidden = true;
});
$("goButton").addEventListener("click", () => {
  if (!selectedDestination) return;
  const {lat,lng} = selectedDestination;
  const originParam = myPosition ? `&origin=${encodeURIComponent(`${myPosition.lat},${myPosition.lng}`)}` : "";
  const url = `https://www.google.com/maps/dir/?api=1${originParam}&destination=${encodeURIComponent(`${lat},${lng}`)}&travelmode=driving`;
  window.open(url, "_blank", "noopener,noreferrer");
});

function updateMyName(name) {
  const clean = safeName(name);
  if (!clean) { setStatus("Escribe un nombre válido.", true); return false; }
  localStorage.setItem(NAME_KEY, clean);
  nameInput.value = clean;
  if (sharing && myUid && db && myPosition) {
    const current = latestUsers[myUid] || {};
    set(ref(db, `locations/${myUid}`), {
      ...current, name:clean, lat:myPosition.lat, lng:myPosition.lng,
      accuracy:myPosition.accuracy, updatedAt:Date.now(), serverUpdatedAt:serverTimestamp()
    }).catch(console.error);
  }
  return true;
}
$("editNameBtn").addEventListener("click", () => {
  nameInput.disabled = false; nameInput.focus(); nameInput.select();
  $("saveNameBtn").hidden = false; $("editNameBtn").hidden = true;
});
$("saveNameBtn").addEventListener("click", () => {
  if (updateMyName(nameInput.value)) {
    nameInput.disabled = sharing; $("saveNameBtn").hidden = true; $("editNameBtn").hidden = false;
    setStatus("Nombre guardado en este dispositivo.");
  }
});
nameInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !$("saveNameBtn").hidden) $("saveNameBtn").click();
});

// Función unificada para publicar coordenadas en Firebase
async function publishLocation(myRef, displayName, latitude, longitude, accuracy) {
  const acc = Math.round(accuracy || 10);
  myPosition = { lat: latitude, lng: longitude, accuracy: acc };
  try {
    await set(myRef, {
      name: displayName,
      lat: latitude,
      lng: longitude,
      accuracy: acc,
      updatedAt: Date.now(),
      serverUpdatedAt: serverTimestamp()
    });
    sharing = true;
    syncAndroidWidget();
    localStorage.setItem(AUTO_KEY, "true");
    stopBtn.disabled = false;
    const modeLabel = isNativeApp() ? " (Segundo plano activo)" : "";
    setStatus(`Compartiendo ubicación${modeLabel}. Precisión: ${acc} m.`);
    if (firstFix || followMyLocation) {
      setMapView(latitude, longitude, Math.max(map.getZoom(), 15), !firstFix);
      firstFix = false;
    }
  } catch (err) {
    console.error(err);
    setStatus("No se pudo publicar la ubicación. Revisa la conexión.", true);
  }
}

async function beginSharing({automatic=false}={}) {
  const displayName = safeName(nameInput.value || localStorage.getItem(NAME_KEY));
  if (!displayName) { setStatus("Escribe tu nombre para comenzar.", true); nameInput.disabled=false; return; }
  if (!myUid || !db) { setStatus("Primero conecta Firebase.", true); return; }
  if (watchId !== null || nativeWatcherId !== null) return;

  updateMyName(displayName);
  nameInput.disabled = true; shareBtn.disabled = true;
  setStatus(automatic ? "Reanudando tu ubicación…" : "Solicitando permiso de ubicación…");
  const myRef = ref(db, `locations/${myUid}`);

  // No usamos onDisconnect().remove() en la APK para evitar que microcortes de red borren el marcador
  if (!isNativeApp()) {
    try { await onDisconnect(myRef).remove(); } catch (err) { console.error(err); }
  }

  const BgGeo = getBgGeo();

  // MODO 1: App nativa Android (funciona con pantalla apagada y minimizada)
  if (isNativeApp() && BgGeo) {
    try {
      nativeWatcherId = await BgGeo.addWatcher(
        {
          backgroundMessage: "Toca para abrir el mapa en vivo.",
          backgroundTitle: `Compartiendo ubicación (${displayName})`,
          requestPermissions: true,
          stale: false,
          distanceFilter: 0
        },
        (location, error) => {
          if (error) {
            if (error.code === "NOT_AUTHORIZED") {
              setStatus("Activa el permiso de ubicación 'Permitir todo el tiempo' en Ajustes.", true);
              BgGeo.openSettings();
            } else {
              setStatus("Error GPS en segundo plano: " + error.message, true);
            }
            return;
          }
          if (location) {
            publishLocation(myRef, displayName, location.latitude, location.longitude, location.accuracy);
          }
        }
      );
    } catch (err) {
      console.error(err);
      setStatus("No se pudo iniciar el servicio en segundo plano.", true);
      stopSharing(false);
    }
    return;
  }

  // MODO 2: Navegador web estándar
  if (!navigator.geolocation) { setStatus("Este navegador no permite geolocalización.", true); return; }
  if (!window.isSecureContext) { setStatus("El GPS requiere HTTPS.", true); return; }

  watchId = navigator.geolocation.watchPosition(
    position => {
      const {latitude, longitude, accuracy} = position.coords;
      publishLocation(myRef, displayName, latitude, longitude, accuracy);
    },
    error => {
      const messages = {
        1:"Permiso de ubicación denegado. Autorízalo en los ajustes del navegador.",
        2:"No fue posible determinar tu ubicación.",
        3:"Se agotó el tiempo para obtener la ubicación."
      };
      setStatus(messages[error.code] || "Ocurrió un error al obtener la ubicación.", true);
      localStorage.setItem(AUTO_KEY,"false");
      stopSharing(false);
    },
    {enableHighAccuracy:true, maximumAge:5000, timeout:20000}
  );
}

async function stopSharing(removeRemote=true) {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
  const BgGeo = getBgGeo();
  if (nativeWatcherId !== null && BgGeo) {
    try { await BgGeo.removeWatcher({ id: nativeWatcherId }); } catch (e) { console.error(e); }
    nativeWatcherId = null;
  }
  sharing = false;
  syncAndroidWidget();
  localStorage.setItem(AUTO_KEY,"false");
  if (removeRemote && myUid && db) {
    try { await remove(ref(db, `locations/${myUid}`)); } catch (err) { console.error(err); }
  }
  nameInput.disabled = false; shareBtn.disabled = false; stopBtn.disabled = true;
  setStatus("Dejaste de compartir tu ubicación.");
}

shareBtn.addEventListener("click", () => beginSharing());
stopBtn.addEventListener("click", () => stopSharing(true));

async function start() {
  if (!validConfig()) { setStatus("Falta configurar Firebase. Revisa firebaseConfig en app.js.", true); return; }
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app); db = getDatabase(app);
    await signInAnonymously(auth);
    myUid = auth.currentUser.uid;
    setConnected(true);
    onValue(ref(db, ".info/connected"), snap => setConnected(snap.val() === true));
    onValue(ref(db, "locations"), snap => renderUsers(snap.val() || {}));
    const savedName = safeName(localStorage.getItem(NAME_KEY));
    if (savedName) { nameInput.value=savedName; nameInput.disabled=true; }
    setStatus(savedName ? "Conectado. Tu nombre está guardado." : "Conectado. Escribe tu nombre para comenzar.");

    // Detecta si la app se abrió desde el botón Activar/Detener del Widget
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("widgetAction") === "toggle") {
      window.history.replaceState({}, document.title, window.location.pathname);
      if (localStorage.getItem(AUTO_KEY) === "true") {
        stopSharing(true);
      } else if (savedName) {
        beginSharing({ automatic: true });
      }
      return;
    }

    if (localStorage.getItem(AUTO_KEY) === "true" && savedName) {
      beginSharing({automatic:true});
    }
  } catch (err) {
    console.error(err);
    setStatus("No se pudo conectar con Firebase. Revisa la configuración y la autenticación anónima.", true);
  }
}

// Solo detiene el rastreo al salir si estamos en navegador web (en la APK debe seguir vivo)
window.addEventListener("pagehide", () => {
  if (!isNativeApp() && watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
  }
});

start();
