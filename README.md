# Ubicación en vivo — primera versión

Aplicación web de prueba para compartir ubicaciones GPS en tiempo real, mostrar participantes en un mapa y abrir una ruta hacia un participante en Google Maps.

## Incluye

- Nombre público personalizado (se guarda localmente en el navegador).
- Acceso anónimo mediante Firebase Authentication; no hay cuentas ni contraseñas.
- Compartir ubicación solo después de pulsar el botón.
- Mapa Leaflet + OpenStreetMap.
- Lista de participantes y marcadores seleccionables.
- Botón para abrir Google Maps con el destino GPS seleccionado.
- Al detener la compartición se elimina la ubicación publicada.
- Firebase Realtime Database elimina la ubicación al detectar desconexión mediante `onDisconnect`.

## Requisitos

- Un proyecto Firebase gratuito o de pago.
- Navegador con GPS/geolocalización.
- Sitio servido mediante HTTPS. `localhost` también funciona para desarrollo.
- Conexión a internet.

## Configuración de Firebase

1. Entra a https://console.firebase.google.com/ y crea un proyecto.
2. Agrega una aplicación Web (`</>`), registra el nombre y copia el objeto de configuración.
3. En **Authentication → Sign-in method**, habilita **Anonymous**.
4. En **Realtime Database**, crea una base de datos. Copia la URL de la base de datos.
5. En Realtime Database → Rules, publica el contenido de `database.rules.json`.
6. Abre `app.js` y reemplaza los valores `REEMPLAZAR_...` del objeto `firebaseConfig` por los valores reales de Firebase. Asegúrate de incluir `databaseURL`.
7. Publica los archivos en un hosting HTTPS, por ejemplo Firebase Hosting, o pruébalos localmente con un servidor de desarrollo.

## Publicar con Firebase Hosting (opción sugerida)

Instala Node.js y Firebase CLI. Después, desde esta carpeta:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
```

Durante la configuración:
- Selecciona el proyecto Firebase que creaste.
- Usa `.` como directorio público.
- Configura como aplicación de una sola página: **No**.
- Si pregunta si desea sobrescribir `index.html`, responde **No**.

Luego publica:

```bash
firebase deploy --only hosting
```

Firebase mostrará una dirección HTTPS para abrir la página desde teléfonos y computadoras.

## Cómo probar con varios dispositivos

1. Abre la misma dirección HTTPS en dos teléfonos o en un teléfono y una computadora.
2. En cada dispositivo escribe un nombre diferente.
3. Pulsa **Compartir mi ubicación** y acepta el permiso del navegador.
4. Los participantes aparecerán en la lista y en el mapa.
5. Selecciona un nombre o marcador y pulsa **Abrir ruta en Google Maps**.
6. Pulsa **Dejar de compartir** para retirar tu ubicación.

## Seguridad y límites de esta versión

Esta es una versión abierta de prueba, sin grupos privados. Cualquier persona que pueda abrir la página y complete la conexión anónima puede leer las ubicaciones compartidas. Las reglas impiden que un usuario anónimo modifique la ubicación asociada al UID de otra sesión, pero no restringen la lectura a un grupo conocido.

No publiques el enlace de forma general ni uses esta versión para rastrear personas sin su consentimiento. Cada participante debe autorizar el GPS y activar voluntariamente la compartición. Antes de un uso real, conviene añadir invitaciones privadas, caducidad de sesiones, límites de acceso y controles administrativos.

La geolocalización del navegador puede pausarse si el teléfono bloquea la pantalla, suspende el navegador o limita su actividad en segundo plano. Para seguimiento continuo en segundo plano se necesitaría una aplicación móvil nativa o una solución específica.

El mapa inicial está centrado aproximadamente en Mexicali solo como vista de inicio; no detecta ni revela la ubicación del visitante hasta que este la autoriza.
