# ORÁCULO

Aplicación web interactiva de estética **cyberpunk / horror analógico post-apocalíptico** donde los usuarios formulan preguntas existenciales o técnicas y reciben veredictos sarcásticos e inapelables generados por **Gemini (`gemini-3.1-flash-lite`)**, vigilados en tiempo real por un ojo biomecánico interactivo y respaldados por sesiones 100% anónimas en **Firebase Firestore**.

Puedes ver el proyecto desplegado en: https://oraculo-y0hu.onrender.com

---

## Características principales

- **Motor de veredictos con Gemini AI**: Genera respuestas estructuradas en JSON (`headline`, `verdict`, `shortSummary`) en español adaptadas exactamente a la pregunta del usuario, con 3 niveles de intensidad:
  - `LEVE` (`RIGOR_LOG: 35%`): sarcasmo sutil e irónico.
  - `MORDAZ` (`RIGOR_LOG: 70%`): cinismo cortante y quirúrgico.
  - `DEVASTADOR` (`RIGOR_LOG: 100%`): comedia negra existencial sin filtro.
- **Ojo biomecánico 3D/canvas interactivo**: Renderizado de alta densidad en HTML5 Canvas (`realisticEyeRenderer.ts`) con iris fibroso de 460 hebras dinámico según crueldad, pupila mecánica de 6 láminas, capilares esclerales, párpados articulados de titanio con seguimiento de mirada al cursor y chispas ambientales.
- **Cursor óptico personalizado**: Retícula táctica cyberpunk (`CyberCursor.tsx`) con respuesta reactiva a estado de carga, clics y nivel de crueldad.
- **Privacidad total (sin correos ni registro)**: En lugar de pedir emails, el cliente genera automáticamente un código de sesión anónimo criptográficamente aleatorio (`ORAC-XXXX-XXXX-XXXX`) guardado en `localStorage` y vinculable desde otro dispositivo en la pestaña **Historial**.
- **Cortafuegos anti-virus en servidor**: Reto aritmético simple (sumas/restas) de un solo uso ligado a la IP, renderizado como SVG sin HTML crudo, con validación de tiempo mínimo humano (`350ms`), máximo 3 intentos y campo *honeypot* oculto (`signalTrap`) contra bots.
- **Protección de cuota y costos en backend**:
  - **5 consultas diarias por IP** (reinicio automático a medianoche UTC).
  - **Cooldown de 15 segundos** entre consultas y bloqueo *in-flight* contra doble envío.
  - **Tope global de 450 consultas diarias** en servidor (`maxOutputTokens: 320`).
  - Reembolso automático de cuota si la API de Gemini falla.
- **HUD Interactivo y Atajos**: Modal de instrucciones inicial, paleta de comandos (`Ctrl/Cmd + K`), ocultación del HUD para apreciar la escena y tarjetas con inclinación 3D (`OracleCard3D.tsx`).

---

## Stack tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, Lucide React |
| **Gráficos** | HTML5 Canvas 2D procedimental (`realisticEyeRenderer.ts`) + SVG reactivo |
| **Backend** | Node.js + Express (`server.ts` con Vite middleware en desarrollo) |
| **IA generativa** | `@google/genai` (`gemini-3.1-flash-lite`, salida estructurada JSON) |
| **Base de datos** | Firebase Firestore (sesiones anónimas + reglas de seguridad auditadas) |
| **Linting & seguridad** | TypeScript (`tsc --noEmit`) + `@firebase/eslint-plugin-security-rules` |

---

## Arquitectura del sistema

```mermaid
flowchart TB
    subgraph Client["Frontend (React + Vite + Tailwind v4)"]
        UI["Vistas HUD<br/>Consulta / Respuesta / Historial / Instrucciones"]
        Eye["Escena Visual<br/>BiomechanicalEyeScene + realisticEyeRenderer + CyberCursor"]
        FBClient["src/firebase.ts<br/>Sesión anónima ORAC-XXXX-XXXX-XXXX"]
    end

    subgraph Server["Backend Express (server.ts - Puerto 3000)"]
        Quota["Control de Cuotas<br/>5/día por IP · 15s cooldown · 450/día global"]
        AntiVirus["Cortafuegos Anti-Virus<br/>Reto SVG 1-uso por IP + Honeypot"]
        OracleAPI["POST /api/oracle<br/>Validación + Prompt dinámico + JSON Schema"]
    end

    subgraph External["Servicios Externos"]
        Gemini["Google Gemini API<br/>gemini-3.1-flash-lite"]
        Firestore["Firebase Firestore<br/>sessions/{sessionId}/consultations/{id}"]
    end

    UI -->|GET /api/quota & /api/challenge| Server
    UI -->|POST /api/oracle| AntiVirus
    AntiVirus --> Quota
    Quota --> OracleAPI
    OracleAPI -->|GEMINI_API_KEY en servidor| Gemini
    Gemini -->|JSON: headline, verdict, shortSummary| OracleAPI
    OracleAPI -->|Veredicto + cuota actualizada + nuevo reto| UI
    UI -->|Guardar / Leer / Limpiar historial| FBClient
    FBClient <-->|Reglas firestore.rules| Firestore
```

### Flujo de una consulta protegida

```mermaid
sequenceDiagram
    actor U as Usuario
    participant FE as Frontend (App.tsx)
    participant BE as Backend (server.ts)
    participant AI as Gemini API
    participant DB as Firestore

    FE->>BE: GET /api/quota & GET /api/challenge
    BE-->>FE: Cuota actual + reto SVG (ej. "9 + 4 = ?")
    U->>FE: Ingresa alias, pregunta, crueldad y resultado numérico
    FE->>BE: POST /api/oracle (payload + challengeId + challengeAnswer)

    alt Bot / Honeypot / Respuesta incorrecta / Expirada
        BE-->>FE: 403 Forbidden (+ nuevo reto si aplica, sin gastar cuota)
    else Límite IP (5/día), Cooldown (15s) o Global (450/día)
        BE-->>FE: 429 Too Many Requests (+ snapshot de cuota)
    else Verificación humana aprobada
        BE->>BE: Consume reto y reserva cuota atómicamente
        BE->>AI: generateContent(gemini-3.1-flash-lite, JSON Schema)
        AI-->>BE: { headline, verdict, shortSummary }
        BE-->>FE: 200 OK (veredicto + nueva cuota + siguiente reto)
        FE->>DB: setDoc(sessions/{sessionId}/consultations/{id})
        DB-->>FE: Confirmación de persistencia
        FE-->>U: Muestra veredicto en RespuestaView
    end
```

---

## Estructura de carpetas

```text
.
├── public/
│   └── assets/                      # Recursos estáticos públicos
├── src/
│   ├── components/
│   │   ├── BiomechanicalEyeScene.tsx # Escena principal del ojo, cables y chispas
│   │   ├── BottomTelemetryBar.tsx    # Barra inferior con telemetría y accesos rápidos
│   │   ├── CommandPaletteModal.tsx   # Paleta rápida de comandos (Ctrl/Cmd + K)
│   │   ├── ConsultaView.tsx          # Formulario principal, cuota y cortafuegos anti-virus
│   │   ├── CyberCursor.tsx           # Cursor óptico personalizado con retícula y pulso
│   │   ├── ErrorBoundary.tsx         # Captura de errores de renderizado React
│   │   ├── HistorialView.tsx         # Gestión del código de sesión anónimo e historial
│   │   ├── InstruccionesView.tsx     # Modal inicial de briefing / reglas del sistema
│   │   ├── OracleCard3D.tsx          # Contenedor HUD con efecto tilt 3D
│   │   ├── RespuestaView.tsx         # Vista del veredicto emitido y código de registro
│   │   └── TopHudNavbar.tsx          # Barra de navegación superior y control de HUD
│   ├── utils/
│   │   └── realisticEyeRenderer.ts   # Motor procedimental Canvas 2D del ojo y párpados
│   ├── App.tsx                       # Estado global, llamadas seguras a API y navegación
│   ├── firebase.ts                   # Inicialización SDK, sesiones anónimas y CRUD Firestore
│   ├── index.css                     # Estilos globales Tailwind v4, scanlines y glitch
│   └── main.tsx                      # Punto de entrada React
├── server.ts                         # Servidor Express + Vite dev middleware + API /api/*
├── firebase-applet-config.json       # Configuración pública del Web App de Firebase
├── firebase-blueprint.json           # Esquema declarativo de colecciones y validaciones
├── firestore.rules                   # Reglas de seguridad de Firestore para producción
├── DRAFT_firestore.rules             # Borrador de auditoría de reglas
├── security_spec.md                  # Especificación de pruebas de seguridad Firestore
├── eslint.config.js                  # Configuración ESLint (incluye reglas Firebase)
├── index.html                        # HTML base y metadatos
├── metadata.json                     # Metadatos del applet
├── package.json                      # Dependencias y scripts npm
├── tsconfig.json                     # Configuración TypeScript
├── vite.config.ts                    # Configuración Vite + Tailwind
└── .env.example                      # Plantilla de variables de entorno
```

---

## Endpoints del backend (`server.ts`)

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Estado del servidor, versión y disponibilidad de `GEMINI_API_KEY`. |
| `GET` | `/api/quota` | Retorna cuota restante de la IP (`5/día`), cooldown activo y tope global (`450/día`). |
| `GET` | `/api/challenge` | Genera un reto anti-virus aritmético de un solo uso vinculado a la IP (`TTL: 5 min`). |
| `POST` | `/api/oracle` | Verifica honeypot, reto anti-virus y límites; invoca Gemini y devuelve el veredicto en JSON. |

---

## Modelo de datos en firestore

Los registros se almacenan bajo rutas anónimas aisladas por sesión:

```text
sessions/{sessionId}/consultations/{consultationId}
```

- `sessionId`: Código anónimo validado con `^[A-Za-z0-9_\-]{8,40}$` (ej. `ORAC-7F3A-9K2B-4M8Q`).
- Campos del documento: `sessionId`, `name`, `question`, `cruelty` (`LEVE | MORDAZ | DEVASTADOR`), `headline`, `verdict`, `shortSummary`, `regCode`, `timestampDisplay`, `createdAtMs`.
- Las reglas en `firestore.rules` validan estructura estricta, longitudes máximas, tipos de datos y obligan a que las consultas `list` filtren explícitamente por `sessionId`.

---

## Instalación y uso local

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

Crea un archivo `.env` en la raíz del proyecto tomando como base `.env.example`:

```env
GEMINI_API_KEY="TU_API_KEY_DE_GEMINI"
```

> **Importante:** Nunca expongas `GEMINI_API_KEY` en el frontend ni subas `.env` a Git. El servidor `server.ts` la carga de forma privada mediante `dotenv`.

### 3. Configurar firebase

1. Crea una base de datos Firestore `(default)` en tu proyecto de Firebase Console.
2. Publica el contenido de `firestore.rules` en la pestaña **Firestore Database → Reglas**.
3. Crea un archivo llamado `firebase-applet-config.json` en la raíz del proyecto.
3. Crea una Web App y pega las credenciales públicas de tu `firebase-applet-config.json`:

```json
{
  "projectId": "TU_PROJECT_ID",
  "appId": "TU_APP_ID",
  "apiKey": "TU_FIREBASE_WEB_API_KEY",
  "authDomain": "TU_PROJECT_ID.firebaseapp.com",
  "firestoreDatabaseId": "(default)",
  "storageBucket": "TU_PROJECT_ID.firebasestorage.app",
  "messagingSenderId": "TU_SENDER_ID"
}
```

### 4. Ejecutar en desarrollo

```bash
npm run dev
```

La aplicación quedará disponible en **`http://localhost:3000`**.

### Scripts disponibles

| Comando | Acción |
| :--- | :--- |
| `npm run dev` | Inicia Express + Vite middleware en puerto `3000` (`tsx server.ts`). |
| `npm run build` | Compila el frontend optimizado en `dist/`. |
| `npm run start` | Inicia el servidor de producción (`tsx server.ts`). |
| `npm run lint` | Verifica tipos de TypeScript sin emitir archivos (`tsc --noEmit`). |
| `npx eslint firestore.rules` | Audita las reglas de seguridad de Firestore. |

---

## Despliegue en servidor (producción)

La aplicación utiliza un backend **Node.js + Express** (`server.ts`) que sirve tanto los endpoints `/api/*` como los archivos estáticos compilados en `dist/`. Por ello requiere un **servidor o plataforma con soporte para procesos Node.js persistentes** (VPS, Docker, PaaS Node, etc.), no únicamente un hosting estático.

### 1. Requisitos previos

- **Node.js `>= 24.12.0`** (declarado en `engines.node` dentro de `package.json`).
- **Instancia única**: el cortafuegos anti-virus (`challengeStore`) y las cuotas por IP (`ipUsageMap`, `globalDailyCount`) viven en la RAM del proceso, por lo que debe correr en **1 sola instancia** para evitar desincronización entre peticiones.
- **Reglas de Firestore**: asegúrate de haber publicado `firestore.rules` en tu proyecto de Firebase Console.

### 2. Variables de entorno y configuración

Configura las siguientes variables de entorno en tu servidor o panel de hosting:

| Variable | Valor / Descripción | Obligatoria |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Tu clave privada de la API de Gemini. | Sí |
| `NODE_ENV` | `production` (sirve `dist/` en lugar de Vite dev middleware). | Sí |
| `PORT` | Puerto HTTP asignado por el servidor (si se omite, usa `3000`). | No |

Además, `src/firebase.ts` importa `firebase-applet-config.json` en tiempo de compilación:
- Como `firebase-applet-config.json` está en `.gitignore`, si despliegas desde Git debes copiarlo a la raíz del proyecto (o montarlo desde el gestor de archivos secretos de tu hosting) **antes de ejecutar el build**.

### 3. Compilación y arranque

Ejecuta estos comandos en el servidor (o configúralos como *Build* y *Start Command* en tu plataforma):

```bash
# 1. Instalar dependencias (incluyendo devDependencies necesarias para build y tsx)
npm install --include=dev

# 2. Compilar el frontend en dist/
npm run build

# 3. Iniciar el servidor en modo producción
NODE_ENV=production npm start
```

> **Nota sobre proxies inversos:** `server.ts` ya incluye `app.set('trust proxy', 1)` para detectar correctamente la IP del cliente detrás de un proxy inverso o balanceador (Nginx, Caddy, Cloud Run o plataformas PaaS).

### 4. Verificación

Una vez iniciado el servicio, comprueba el endpoint de salud:

```text
GET https://TU_DOMINIO/api/health
```

Debe responder `200 OK` con `"status": "ONLINE"` y `"geminiReady": true`.

---

## Atajos de teclado

| Atajo | Acción |
| :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Abre o cierra la paleta rápida de comandos. |
| `Esc` | Cierra modales, restaura el HUD, limpia la pregunta o vuelve a Consulta. |

---

## Licencia

Uso privado / experimental. Revisa y ajusta las cuotas de `server.ts` y las reglas de `firestore.rules` según el tráfico esperado antes de publicar en producción.