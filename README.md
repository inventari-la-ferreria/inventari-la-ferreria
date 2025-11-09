# Inventari INS La Ferreria — Web

Plataforma web para la gestión de activos en centros educativos: inventario de PCs y componentes, accesorios, incidencias, analítica y flujo de informes. Integración con Firebase (Auth/Firestore/Storage) y utilidades de Google Drive.

## Funcionalidades clave
- **Autenticación y roles**: Google/Firebase Auth con guardas de ruta (admin, technician, user).
- **Inventario**: alta/edición de PCs, componentes y accesorios; asignaciones y upgrades.
- **Incidencias**: creación, historial, comentarios y acciones por activo.
- **Códigos QR**: generación y escaneo en navegador (webcam) para alta/consulta rápida.
- **Analítica**: estado del parque, mantenimiento, tendencias y KPIs básicos.
- **Export/Import**: CSV/JSON e informes PDF (pdfMake).
- **Integraciones**: Google Drive para backups y adjuntos.
- **UI/UX**: React + TS, layout unificado, tema claro/oscuro, responsive.

## Estructura (resumen)
- `src/modules/*`: dominios (inventory, assets, incidents, auth, stats).
- `src/services/*`: acceso tipado a Firestore/Storage/Drive y utilidades (export/import/qr).
- `src/shared/*`: UI común, tipos y helpers (fechas, logging).
- `src/app/*`: router, tema, query client y bootstrap de la app.

## Despliegue
- Configuración en `firebase.json`, `firestore.rules`, `firestore.indexes.json`.
- Requiere variables de entorno de Firebase y permitir el dominio del centro en Auth.
- CI/CD con GitHub Actions para Firebase Hosting (opcional).

## Scripts de mantenimiento
- `scripts/*`: seeding, migraciones y utilidades administrativas.

---
