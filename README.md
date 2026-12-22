# 🎩⚖️ El Clan de los Garrochos · Los Trapos Sucios del Político

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/jimbomilk/el-clan-de-los-garrochos)

Juego web multijugador en tiempo real (presencial o por videollamada) de intriga, política corrupta, oficios locos y deducción guiada en **5 etapas gamificadas** (4 a 15 jugadores por sala, múltiples salas simultáneas, cero dependencias externas de `npm`).

---

## 🌐 Cómo publicarlo en Internet gratis (24/7 para todo el mundo)

Este repositorio ya incluye [render.yaml](./render.yaml), [Dockerfile](./Dockerfile) y [railway.json](./railway.json) listos para producción (`HTTPS`, `SSE` sin buffering, límites anti-abuso, reconexión 4G/5G y autoguardado en disco).

### Paso 1 · Subir el repositorio a tu cuenta de GitHub
Abre una terminal en esta carpeta y ejecuta:

```powershell
gh auth login
gh repo create el-clan-de-los-garrochos --public --source=. --remote=origin --push
```

### Paso 2 · Conectarlo en 1 clic a Render.com (Gratis)
1. Entra en https://dashboard.render.com (inicia sesión con tu cuenta de GitHub).
2. Pulsa **New +** → **Blueprint** (o **Web Service**) y selecciona tu repositorio `el-clan-de-los-garrochos`.
3. Render detectará automáticamente `render.yaml` (`node web/server.js` y `/healthz`). Pulsa **Apply / Deploy**.
4. En menos de 1 minuto tendrás tu enlace público `HTTPS` (por ejemplo: `https://el-clan-de-los-garrochos.onrender.com`) listo para compartir por WhatsApp con cualquier persona del mundo.

*(También puedes desplegar el mismo repositorio de GitHub en **Railway.app**, **Koyeb.com** o **Fly.io** gracias al `Dockerfile` incluido).*

---

## 🏠 Cómo ejecutarlo en local (Wi-Fi de casa)

Haz doble clic en `INICIAR_JUEGO_WEB.bat` o ejecuta:

```powershell
npm start
```
