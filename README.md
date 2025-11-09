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
INVENTARI INS LA FERRERIA — LICENCIA PROPIETARIA (SOURCE-AVAILABLE)
Versión 1.0 — 9 de noviembre de 2025

© 2025 Gerard Alvear Porras. Todos los derechos reservados.
Contacto: asmx24galvear1@inslaferreria.cat

IMPORTANTE: Esta NO es una licencia de código abierto. El código fuente es visible
(“source-available”) pero su uso, copia, modificación, distribución y despliegue
están restringidos por los términos que siguen.

1. DEFINICIONES
1.1 “Software”: el conjunto de archivos de código fuente, binarios, artefactos,
     documentación y recursos incluidos en el repositorio “Inventari INS La Ferreria”.
1.2 “Titular”: Gerard Alvear Porras, titular de los derechos de autor del Software.
1.3 “Entidad Autorizada”: organización/persona expresamente autorizada por el Titular
     por escrito para usar el Software conforme a esta licencia. Ver Apéndice A.
1.4 “Uso Interno”: uso dentro de la organización de la Entidad Autorizada para fines
     educativos/operativos propios, sin poner el Software a disposición del público
     ni de terceros no autorizados.

2. CONCESIÓN DE LICENCIA A LA ENTIDAD AUTORIZADA
2.1 El Titular concede a cada Entidad Autorizada una licencia, no exclusiva, no
     transferible y revocable para:
     (a) Descargar y conservar copias del Software.
     (b) Instalar y ejecutar el Software para Uso Interno.
     (c) Modificar el Software exclusivamente para adaptar su uso interno.
2.2 Queda terminantemente prohibido a la Entidad Autorizada:
     (a) Redistribuir, sublicenciar, revender, publicar o poner a disposición de
         terceros el Software o trabajos derivados (incluyendo repos públicos).
     (b) Prestar servicios a terceros basados en el Software sin permiso escrito.
     (c) Eliminar avisos de copyright, autoría o licencia.
2.3 La Entidad Autorizada deberá implementar medidas razonables para evitar el
     acceso de terceros no autorizados al Software o a sus derivados.

3. TERCEROS (NO AUTORIZADOS)
3.1 Cualquier persona u organización distinta de las listadas en el Apéndice A NO
     está autorizada a usar, copiar, descargar, compilar, desplegar, modificar o
     distribuir el Software, salvo permiso previo y por escrito del Titular.
3.2 Las solicitudes de autorización deberán dirigirse a: asmx24galvear1@inslaferreria.cat

4. PROPIEDAD INTELECTUAL Y ATRIBUCIÓN
4.1 El Software es propiedad exclusiva del Titular y está protegido por las leyes de
     propiedad intelectual aplicables.
4.2 No se concede ningún derecho o licencia implícita más allá de lo expresamente
     establecido en este documento.
4.3 Cualquier uso permitido deberá mantener las notas de copyright, autoría y licencia.

5. CONFIDENCIALIDAD
5.1 La Entidad Autorizada se compromete a tratar el código fuente y la documentación
     como información confidencial y a no divulgarla a terceros no autorizados.

6. VIGENCIA Y TERMINACIÓN
6.1 Esta licencia entra en vigor en la fecha indicada arriba y permanece vigente hasta
     su terminación.
6.2 El incumplimiento de cualquiera de sus términos conllevará la terminación automática.
6.3 Tras la terminación, la Entidad Autorizada deberá cesar todo uso y eliminar copias
     del Software, salvo obligación legal de conservación.

7. AUSENCIA DE GARANTÍA; LIMITACIÓN DE RESPONSABILIDAD
7.1 EL SOFTWARE SE PROPORCIONA “TAL CUAL”, SIN GARANTÍAS DE NINGÚN TIPO, EXPRESAS
     O IMPLÍCITAS, INCLUYENDO, SIN LIMITACIÓN, GARANTÍAS DE COMERCIABILIDAD, IDONEIDAD
     PARA UN PROPÓSITO PARTICULAR Y NO INFRACCIÓN.
7.2 EN NINGÚN CASO EL TITULAR SERÁ RESPONSABLE DE DAÑOS DIRECTOS, INDIRECTOS, INCIDENTALES,
     ESPECIALES, EJEMPLARES O CONSECUENTES, INCLUIDA PÉRDIDA DE DATOS O BENEFICIOS, DERIVADOS
     DEL USO O IMPOSIBILIDAD DE USO DEL SOFTWARE, AUN CUANDO HAYA SIDO ADVERTIDO DE ELLO.

8. MISCELÁNEA
8.1 Ley aplicable y jurisdicción: España. Las partes se someten a los juzgados y
     tribunales de Barcelona, salvo norma imperativa en contrario.
8.2 Si alguna cláusula resultara inválida, el resto permanecerá en vigor.
8.3 Esta licencia sólo podrá modificarse por escrito y con la firma del Titular.

9. CONTACTO Y NUEVAS AUTORIZACIONES
9.1 Para solicitar autorización o resolver dudas sobre el alcance de esta licencia,
     escribir a: asmx24galvear1@inslaferreria.cat

APÉNDICE A — ENTIDADES AUTORIZADAS (a fecha de esta versión)
- Institut La Ferreria (IES La Ferreria)
  Uso permitido: descarga, uso interno y adaptación para fines educativos/operativos internos.
  Prohibida la redistribución pública y la prestación de servicios a terceros sin permiso escrito.

FIN DE LA LICENCIA
