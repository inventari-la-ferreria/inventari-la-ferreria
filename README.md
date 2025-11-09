# Inventari INS La Ferreria — Web

Plataforma web para la **gestión de activos** en centros educativos: inventario de PCs, componentes y accesorios, incidencias, analítica, escaneo/generación de **QR**, exportación/importación de datos y **reportes PDF**. Integra **Firebase** (Auth / Firestore / Storage) y utilidades de **Google Drive**.

> **Stack**: React + TypeScript + Vite · Material UI (MUI) · React Router · React Query · pdfmake · date-fns · ZXing (QR) · Zustand · Firebase Web SDK

---

## Tabla de contenidos
- [Funcionalidades](#funcionalidades)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Modelo de datos (Firestore)](#modelo-de-datos-firestore)
- [Seguridad (Firestore & Storage)](#seguridad-firestore--storage)
- [Variables de entorno](#variables-de-entorno)
- [Desarrollo local](#desarrollo-local)
- [Build & despliegue](#build--despliegue)
- [CI/CD (GitHub Actions)](#cicd-github-actions)
- [Rutas principales](#rutas-principales)
- [Scripts útiles](#scripts-útiles)
- [Buenas prácticas](#buenas-prácticas)
- [Licencia](#licencia)

---

## Funcionalidades

### Autenticación y control de acceso
- **Firebase Auth** (Google / email).
- Perfil `users/{uid}` con **rol**: `admin`, `teacher`, `intern`, `student`.
- **Invitaciones** en `allowed_users`: (email, role, linked_uid, consumedAt…). Al autenticarse, si el email está invitado, se crea/actualiza perfil.
- **AuthGate** y **RoleGuard**: rutas protegidas según sesión/rol.
- Vista **NotRegistered** cuando el email no está invitado (usa `VITE_ADMIN_EMAIL` como contacto).

### Inventario (PCs, componentes, accesorios, assets)
- **PCs** (`pcs`): alta/edición, estado (`ok`, `maintenance`, `down`), aula/ubicación, etiqueta única, especificaciones, histórico de acciones.
- **Componentes** (`components`): CPU, RAM, GPU, almacenamiento; estados (`active`, `spare`, `broken`, `removed`).
- **Accesorios** (`accessories`): cables/adaptadores/cargadores, con **cantidad**; estados (`active`, `spare`, `broken`, `lost`).
- **Assets** (`assets`): activo genérico ampliable con metadatos e **incidencias propias**.

### Incidencias
- En **PCs**: subcolección `pcs/{pcId}/incidents`.
- En **assets**: subcolección `assets/{assetId}/incidents`.
- Campos: título, prioridad, estado, categoría, comentarios, seguidores (“me too”), timestamps.
- **Listado global** (via `collectionGroup('incidents')`). 
- **PDF** de incidencia con `pdfmake`.

### Códigos QR
- **Escáner** (ZXing) en `/scanner`: seleccionar cámara, lectura en vivo, feedback y navegación automática.
- **Generación** y **subida a Storage** (`qrs/**`, `qr-codes/**`), descarga/visor de QR en la app.

### Analítica y panel
- **Dashboard** con tarjetas: estado del parque (OK / Mantenimiento / Down).
- **Gráficas**: distribución por estado, tendencia de mantenimiento, aulas con más dispositivos.
- **Historial global** de acciones recientes (`actions_log`).

### Reportes e intercambio de datos
- **PDF de PC** (ficha completa con incidencias, componentes, estado y colores por estado).
- **PDF de incidencia**.
- **Exportación** a JSON (pcs + subcolecciones, components, accessories, actions_log, …).
- **Importación** desde JSON con conversión de fechas/Timestamp automática.

### Administración
- **Admin Page**: invitar emails, cambiar roles, revocar accesos.
- **Registro de acciones** (`actions_log`, `actions_log_assets`) y **auditoría** (`audits`).
- **Checklist de cumplimiento** (ChecklistPage) para validar colecciones/config inicial.

### Integración con Google Drive *(opcional)*
- OAuth cliente (IDs/keys desde `.env`), **creación de carpetas**, **subida** y **URL** de archivos (adjuntos/backups).
- Scopes mínimos: `drive.file` (propios del usuario).

### UX/UI
- **MUI** con tema claro/oscuro, layout unificado, transiciones con **Framer Motion**.
- Diálogos reusables (formularios, visor QR, reportes, import/export), tablas y gráficos.

---

## Estructura del proyecto

```
/ (raíz)
├─ firebase.json                 # Hosting (sirve /inventory-web/dist; rewrites SPA)
├─ firestore.rules               # Reglas de seguridad Firestore
├─ firestore.indexes.json        # Índices
├─ .firebaserc                   # Proyecto Firebase por defecto
├─ public/                       # Recursos estáticos (raíz)
├─ testsprite_tests/             # Requisitos/plan de pruebas
└─ inventory-web/
   ├─ package.json               # App React+TS+Vite
   ├─ storage.rules              # Reglas de Storage (qrs/**, qr-codes/**)
   └─ src/
      ├─ app/                    # bootstrap: router, theme, queryClient
      ├─ modules/
      │  ├─ auth/                # AuthGate, RoleGuard, Login, Perfil, invitaciones
      │  ├─ inventory/           # Dashboard, PCs, Analytics, Admin, Scanner, etc.
      │  ├─ assets/              # AssetDetail/Incidents
      │  ├─ stats/               # StatsPage
      │  └─ compliance/          # ChecklistPage
      ├─ services/               # Firestore/Storage/Drive: pcs, assets, components,
      │  │                       # incidents, logs, audits, qrs, export/import, pdfs
      ├─ shared/                 # UI común, tipos (roles/estados), helpers
      ├─ qr/                     # Lector/procesador de QR (ZXing)
      ├─ lib/                    # firebaseClient, pdfMakeConfig
      ├─ utils/                  # dates, logging
      └─ config/                 # googleDrive.ts
```

---

## Modelo de datos (Firestore)

- `users/{uid}` → perfil (email, displayName, **role**).
- `allowed_users/{id}` → invitaciones (email, role, linked_uid, consumedAt…). 
- `pcs/{pcId}` → PC (metadatos) + **subcolección** `incidents/{incidentId}`.
- `components/{id}` → componentes.
- `accessories/{id}` → accesorios.
- `assets/{assetId}` → activo genérico + **subcolección** `incidents/{incidentId}`.
- `actions_log/{id}` y `actions_log_assets/{id}` → acciones de usuario (traza).
- `audits/{id}` → auditoría (acción, target, metadata, userAgent).

> **Fechas**: serializadas como `Timestamp`. La importación/exportación gestiona conversión automática.

---

## Seguridad (Firestore & Storage)

### Firestore (`/firestore.rules`)
- Requiere **usuario autenticado**.
- **Autorización por rol** según colección/ruta.
- **Self‑activation** del invitado (consumir invitación sin elevar rol).
- Opción de **filtrar dominio** (p.ej. `@inslaferreria.cat`) si se desea endurecer reglas.

### Storage (`/inventory-web/storage.rules`)
- Lectura autenticada en `qr-codes/**` y `qrs/**`.
- Escritura: sólo `admin`/`teacher` en rutas de QR.
- **Denegar por defecto** el resto.

---

## Variables de entorno

Archivo: `inventory-web/.env`

```ini
# Firebase
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=...

# UI / sistema
VITE_ADMIN_EMAIL=admin@inslaferreria.cat
VITE_SHOW_DEV_BANNER=false
VITE_BUG_REPORT_URL=https://...

# QR / seguridad extra
VITE_RECAPTCHA_SITE_KEY=...   # si habilitas reCAPTCHA

# Google Drive (opcional)
VITE_GOOGLE_CLIENT_ID=...
VITE_GOOGLE_DRIVE_CLIENT_ID=...
VITE_GOOGLE_DRIVE_API_KEY=...
```

> En `src/lib/firebaseClient.ts` hay claves de **fallback** para desarrollo. En producción, usa siempre `.env`.

---

## Desarrollo local

```bash
cd inventory-web
npm install
npm run dev
```
- Servirá en `http://localhost:5173/` (Vite).
- Requiere `.env` válido.
- Firestore con **caché persistente** habilitada.

---

## Build & despliegue

**Firebase Hosting** (config ya incluida):

```bash
# Build de la app web
cd inventory-web
npm run build

# Volver a la raíz y desplegar todo
cd ..
firebase deploy --only hosting,firestore,storage
```

- `firebase.json` sirve `inventory-web/dist` y aplica **rewrites SPA**.
- Firestore: `firestore.rules` + `firestore.indexes.json`.
- Storage: reglas en `inventory-web/storage.rules`.

---

## CI/CD (GitHub Actions)

Crea `.github/workflows/firebase-hosting.yml`:

```yaml
name: Deploy to Firebase Hosting
on:
  push:
    branches: [ "main" ]

jobs:
  build-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Install deps & build
        run: |
          cd inventory-web
          npm ci
          npm run build
      - name: Firebase deploy
        uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: ${{ secrets.GITHUB_TOKEN }}
          firebaseServiceAccount: ${{ secrets.FIREBASE_SERVICE_ACCOUNT }}
          channelId: live
          projectId: YOUR_PROJECT_ID
```

> Añade el secret `FIREBASE_SERVICE_ACCOUNT` (JSON de cuenta de servicio) y ajusta `projectId`.

---

## Rutas principales

- `/` → **Dashboard**
- `/login` → Login
- `/profile` → Perfil
- `/pcs` / `/pcs/:id` → Lista y detalle de PCs
- `/assets` / `/assets/:id` → Lista y detalle de activos
- `/components` → Componentes
- `/accessories` → Accesorios
- `/incidents` → Incidencias globales
- `/analytics` / `/stats` → Analítica
- `/admin` → Administración (roles, invitaciones, export/import, reportes)
- `/scanner` → Escáner QR
- `/not-registered` → Acceso pendiente

---

## Scripts útiles

Carpeta `inventory-web/scripts/`:
- `create_admin.js` — crea usuario admin desde consola.
- `seed_data.js`, `seed_accessories.js` — carga de datos de ejemplo.
- `migrate_actions_firestore.mjs`, `migrate-actions` — migraciones utilitarias.
- `expand_quantity_accessories.cjs` — operaciones masivas sobre accesorios.
- `delete_all_*` — limpieza de colecciones (con cuidado).
- `sample-data.json` — datos de muestra.

---

## Buenas prácticas
- Usar **commits convencionales** (`feat:`, `fix:`, `docs:`…). 
- No subir `.env` ni credenciales. `.gitignore` incluye `node_modules/`, `dist/`, `.env*`.
- Mantener `firestore.indexes.json` alineado con consultas reales.
- Revisar **reglas de seguridad** si cambias el **modelo de datos**.
- Preferir componentes **MUI** y evitar estilos inline complejos.

---

## Licencia

Este proyecto es **propietario (source-available)**. El uso, descarga, modificación, distribución y despliegue están **restringidos** y requieren autorización expresa del titular.

- **Autorizado actualmente**: Institut La Ferreria (uso interno y adaptación).
- **Terceros**: deben solicitar permiso a **asmx24galvear1@inslaferreria.cat**.
- Consulta el archivo `LICENSE` para los términos completos.
