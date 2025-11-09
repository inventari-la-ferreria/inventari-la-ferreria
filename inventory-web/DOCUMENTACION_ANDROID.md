# Documentación para Replicar App Web de Inventario en Android

## Prompt para IA: Replicar App Web de Inventario en Android

Eres un desarrollador encargado de crear una versión Android de una aplicación web de inventario. La app web utiliza React, TypeScript y Firebase (Firestore y Auth) como backend. Debes replicar la funcionalidad y la comunicación con la base de datos, asegurando que la app Android sea totalmente compatible y pueda interactuar con los mismos datos y reglas.

### 1. Arquitectura General

- La app es un sistema de inventario con autenticación, gestión de usuarios, inventario de accesorios y componentes, generación y escaneo de códigos QR, y generación de reportes.
- Utiliza Firebase Firestore como base de datos y Firebase Auth para autenticación.

### 2. Estructura de la Base de Datos

- Firestore está organizado en colecciones:
  - `users`: datos de usuario, roles y permisos.
  - `accessories`: nombre, tipo, ubicación, estado, etc.
  - `components`: piezas o partes de equipos.
  - `audits`, `logs`, `incidents`, `pcs`, `qrs`, etc.: para trazabilidad y reportes.
- Cada documento tiene campos como: nombre, tipo, estado, usuario asignado, fecha, etc.
- Las reglas de seguridad de Firestore controlan el acceso según el rol del usuario.

### 3. Interfaz de Usuario

- La interfaz de la app Android debe estar diseñada usando Material You (Material 3 Expressive), la última librería de diseño de Google para Android.
- Pantallas principales:
  - Login y registro de usuario.
  - Panel principal con navegación.
  - Gestión de inventario (listar, crear, editar, eliminar accesorios/componentes).
  - Escaneo y generación de QR.
  - Visualización de reportes y estadísticas.
  - Gestión de usuarios y roles (solo admins).

### 4. Funcionalidades Clave

- Autenticación y control de acceso por roles.
- CRUD de accesorios y componentes.
- Escaneo y generación de códigos QR para identificar equipos.
- Exportación de datos a PDF/CSV.
- Visualización de estadísticas (gráficas).
- Registro de auditorías y logs de acciones.

### 5. Comunicación con Firebase

- Todas las operaciones (lectura, escritura, actualización, borrado) se hacen usando el SDK de Firebase.
- La app Android debe replicar la estructura de colecciones y documentos, y usar las mismas reglas de seguridad.
- La autenticación y los roles deben funcionar igual que en la web.

### 6. Requisitos para la App Android

- Usa el SDK de Firebase para Android (Firestore y Auth).
- Replica la estructura de colecciones y campos.
- Implementa la lógica de autenticación y roles.
- Adapta las pantallas y flujos de la web a la experiencia móvil.
- Implementa el escaneo y generación de QR usando librerías de Android.
- Asegúrate de que los reportes y exportaciones sean compatibles (puedes usar PDF/CSV en Android).
- La interfaz debe seguir las guías de Material You (Material 3 Expressive) para una experiencia visual moderna y adaptable.

---

## Sistema de Incidencias - Explicación Completa

### 1. Estructura de Datos

Las incidencias están implementadas como **subcolecciones** dentro de cada documento de inventario. Cada PC, componente o accesorio puede tener múltiples incidencias asociadas.

**Estructura de rutas en Firestore:**
```
/pcs/{pcId}/incidents/{incidentId}
/components/{componentId}/incidents/{incidentId}
/accessories/{accessoryId}/incidents/{incidentId}
```

**Campos obligatorios de cada incidencia:**
- `description`: Descripción del problema o incidencia.
- `createdBy`: UID del usuario que creó la incidencia.
- `createdAt`: Timestamp de creación.
- `status`: Estado de la incidencia (ejemplo: "pending", "resolved", "in_progress").

### 2. Reglas de Seguridad en Firestore

**Lectura:**
- Cualquier usuario autenticado puede leer todas las incidencias.

**Creación:**
- Cualquier usuario autenticado puede crear incidencias.
- El campo `createdBy` debe ser el UID del usuario que crea la incidencia (validación de seguridad).
- Debe incluir los campos obligatorios: `description`, `createdBy`, `createdAt`.

**Actualización:**
- Los profesores (`teacher`) y administradores (`admin`) pueden actualizar cualquier incidencia.
- El usuario que creó la incidencia solo puede actualizar los campos `status` y `description` (no puede modificar otros campos como `createdBy` o `createdAt`).

**Eliminación:**
- Solo los administradores pueden eliminar incidencias.

### 3. Implementación en la App

**Crear una incidencia:**
```javascript
// Ejemplo en JavaScript/TypeScript
const incidentData = {
  description: "Texto descriptivo del problema",
  createdBy: currentUser.uid,
  createdAt: serverTimestamp(),
  status: "pending"
};

await addDoc(collection(db, `pcs/${pcId}/incidents`), incidentData);
// O para componentes: `components/${componentId}/incidents`
// O para accesorios: `accessories/${accessoryId}/incidents`
```

**Leer incidencias de un elemento:**
```javascript
const incidentsRef = collection(db, `pcs/${pcId}/incidents`);
const snapshot = await getDocs(incidentsRef);
const incidents = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
```

**Actualizar una incidencia:**
```javascript
// Si eres el creador, solo puedes actualizar status y description
await updateDoc(doc(db, `pcs/${pcId}/incidents/${incidentId}`), {
  status: "resolved",
  description: "Descripción actualizada"
});

// Admin/teacher pueden actualizar cualquier campo
```

**Eliminar una incidencia (solo admin):**
```javascript
await deleteDoc(doc(db, `pcs/${pcId}/incidents/${incidentId}`));
```

**Consulta global de incidencias (collectionGroup):**
```javascript
// Para obtener todas las incidencias de todos los elementos
const allIncidentsRef = collectionGroup(db, 'incidents');
const snapshot = await getDocs(allIncidentsRef);
```

### 4. Interfaz de Usuario

**Pantalla de detalle del elemento (PC/Componente/Accesorio):**
- Mostrar una lista de incidencias asociadas.
- Botón para crear nueva incidencia (disponible para todos los usuarios autenticados).
- Cada incidencia muestra: descripción, estado, creador, fecha.

**Formulario de creación de incidencia:**
- Campo de texto para la descripción.
- Selector de estado inicial (opcional, puede ser "pending" por defecto).
- Al guardar, automáticamente se asigna el `createdBy` con el UID del usuario actual y `createdAt` con la fecha actual.

**Edición de incidencia:**
- Si el usuario es el creador: solo puede editar descripción y estado.
- Si el usuario es profesor o admin: puede editar todos los campos.

**Eliminación:**
- Solo visible para administradores.

### 5. Implementación en Android

**Model de dades (Kotlin):**
```kotlin
data class Incident(
    val id: String = "",
    val description: String = "",
    val createdBy: String = "",
    val createdAt: Timestamp? = null,
    val status: String = "pending"
)
```

**Crear incidencia:**
```kotlin
val incident = hashMapOf(
    "description" to description,
    "createdBy" to FirebaseAuth.getInstance().currentUser!!.uid,
    "createdAt" to FieldValue.serverTimestamp(),
    "status" to "pending"
)

db.collection("pcs").document(pcId)
    .collection("incidents")
    .add(incident)
```

**Leer incidencias:**
```kotlin
db.collection("pcs").document(pcId)
    .collection("incidents")
    .get()
    .addOnSuccessListener { documents ->
        val incidents = documents.map { it.toObject(Incident::class.java) }
    }
```

**Actualizar incidencia:**
```kotlin
val updates = hashMapOf<String, Any>(
    "status" to "resolved",
    "description" to "Nueva descripción"
)

db.collection("pcs").document(pcId)
    .collection("incidents").document(incidentId)
    .update(updates)
```

**Eliminar incidencia (solo admin):**
```kotlin
db.collection("pcs").document(pcId)
    .collection("incidents").document(incidentId)
    .delete()
```

### 6. Validaciones del Cliente

Aunque las reglas de Firestore validan en el servidor, la app debe:
- Verificar que el usuario esté autenticado antes de permitir crear incidencias.
- Mostrar/ocultar opciones de edición según el rol del usuario.
- Mostrar el botón de eliminar solo a administradores.
- Validar que los campos obligatorios no estén vacíos antes de enviar.

---

## Sistema de Adjuntar Fotos en Incidencias y Subida a Google Drive

### 1. Arquitectura General

Las fotos adjuntadas a las incidencias se suben a **Google Drive** (no a Firebase Storage) y se organizan en carpetas específicas por PC. Los enlaces a las fotos se guardan en el documento de la incidencia en Firestore.

### 2. Estructura de Almacenamiento en Google Drive

**Carpeta raíz:** ID fijo `1PJrCEVF36emP6VwxNye2xj9CxHLs083I`

**Subcarpetas por PC:** Cada PC tiene su propia carpeta con el nombre `PC_{pcId}_Incidencias`

**Archivos:** Las fotos se suben dentro de la carpeta del PC correspondiente con el nombre: `{timestamp}_{nombre_original}` o el ID de la incidencia.

### 3. Flujo de Subida de Foto

**Paso 1: Usuario selecciona una foto**
- En el formulario de crear incidencia, hay un input de tipo file que acepta imágenes.
- El usuario selecciona una imagen de su dispositivo.

**Paso 2: Crear la incidencia en Firestore**
- Primero se crea el documento de la incidencia con los datos básicos (título, descripción, prioridad, etc.).
- Se obtiene el ID de la incidencia recién creada.

**Paso 3: Subir la foto a Google Drive**
- Se llama a la función `uploadToDrive(file, pcId, fileName)`.
- Esta función:
  1. Autentica con Google OAuth (solicita permisos si es necesario).
  2. Busca o crea la carpeta del PC en Drive.
  3. Sube el archivo usando la API multipart de Google Drive.
  4. Configura permisos para que cualquiera con el enlace pueda ver la imagen.
  5. Devuelve el `fileId` y `fileUrl` (webViewLink).

**Paso 4: Actualizar la incidencia con los datos de la imagen**
- Se actualiza el documento de la incidencia en Firestore con:
  - `imageUrl`: URL de visualización de Google Drive.
  - `driveFileId`: ID del archivo en Drive.

### 4. Campos en Firestore

**Documento de incidencia con imagen:**
```javascript
{
  id: "abc123",
  pcId: "pc456",
  title: "Pantalla rota",
  description: "La pantalla no enciende",
  status: "pending",
  priority: "high",
  createdBy: "uid_usuario",
  createdAt: Timestamp,
  updatedAt: Timestamp,
  imageUrl: "https://drive.google.com/file/d/FILEID/view",
  driveFileId: "FILEID",
  attachments: [] // Array opcional para múltiples adjuntos
}
```

### 5. Autenticación con Google Drive API

La app web usa **Google Identity Services (GIS)** y **GAPI** para autenticar y acceder a Drive.

**Configuración necesaria:**
- `CLIENT_ID`: ID de cliente OAuth de Google Cloud Console.
- `SCOPES`: `https://www.googleapis.com/auth/drive.file` (permite crear y gestionar archivos).
- Scripts necesarios en el HTML:
  - `https://apis.google.com/js/api.js`
  - `https://accounts.google.com/gsi/client`

**Flujo de autenticación:**
1. Al intentar subir un archivo, se verifica si hay un token de acceso válido.
2. Si no hay token, se solicita al usuario que autorice el acceso a Drive.
3. El token se guarda y se usa para todas las llamadas a la API de Drive.

### 6. Implementación en JavaScript/TypeScript (Web)

**Crear incidencia con foto:**
```javascript
// 1. Crear la incidencia
const newIncident = await createIncident({
  pcId: "pc123",
  title: "Problema",
  description: "Descripción",
  status: "pending",
  priority: "medium",
  createdBy: currentUser.uid,
  attachments: []
});

// 2. Si hay archivo, subirlo a Drive
if (file) {
  const { fileId, fileUrl } = await uploadToDrive(file, "pc123", newIncident.id);
  
  // 3. Actualizar incidencia con los datos de la imagen
  await updateDoc(doc(db, `pcs/pc123/incidents/${newIncident.id}`), {
    imageUrl: fileUrl,
    driveFileId: fileId,
    updatedAt: new Date()
  });
}
```

**Función de subida a Drive (simplificada):**
```javascript
async function uploadToDrive(file, pcId, fileName) {
  // 1. Autenticar
  await authenticate();
  
  // 2. Obtener/crear carpeta del PC
  const folderName = `PC_${pcId}_Incidencias`;
  let folderId = await findOrCreateFolder(folderName, ROOT_FOLDER_ID);
  
  // 3. Subir archivo
  const metadata = {
    name: fileName || `${Date.now()}_${file.name}`,
    parents: [folderId]
  };
  
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);
  
  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form
  });
  
  const result = await response.json();
  
  // 4. Configurar permisos públicos
  await fetch(`https://www.googleapis.com/drive/v3/files/${result.id}/permissions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'reader', type: 'anyone' })
  });
  
  return { fileId: result.id, fileUrl: result.webViewLink };
}
```

### 7. Visualización de Imágenes

**En la lista de incidencias:**
- Se muestra un botón o miniatura para ver el adjunto.

**En el detalle de la incidencia:**
- Se puede mostrar un iframe con el preview de Drive:
  ```html
  <iframe src="https://drive.google.com/file/d/{fileId}/preview" width="100%" height="400"></iframe>
  ```
- O un enlace para abrir en nueva pestaña:
  ```html
  <a href="https://drive.google.com/file/d/{fileId}/view" target="_blank">Ver imagen</a>
  ```

### 8. Implementación en Android

Para replicar esto en Android:

**Bibliotecas necesarias:**
- Google Drive API Client Library para Android
- Google Sign-In para autenticación

**Configuración:**
```kotlin
// En build.gradle
implementation 'com.google.android.gms:play-services-auth:20.7.0'
implementation 'com.google.api-client:google-api-client-android:2.2.0'
implementation 'com.google.apis:google-api-services-drive:v3-rev20220815-2.0.0'
```

**Autenticación:**
```kotlin
val signInOptions = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
    .requestScopes(Scope(DriveScopes.DRIVE_FILE))
    .requestEmail()
    .build()

val client = GoogleSignIn.getClient(context, signInOptions)
// Lanzar intent para login
```

**Subir archivo a Drive:**
```kotlin
suspend fun uploadToDrive(file: File, pcId: String, fileName: String): Pair<String, String> {
    val credential = GoogleAccountCredential.usingOAuth2(context, listOf(DriveScopes.DRIVE_FILE))
    credential.selectedAccount = GoogleSignIn.getLastSignedInAccount(context)?.account
    
    val driveService = Drive.Builder(
        NetHttpTransport(),
        GsonFactory.getDefaultInstance(),
        credential
    ).setApplicationName("Inventory App").build()
    
    // 1. Buscar/crear carpeta
    val folderName = "PC_${pcId}_Incidencias"
    val folderId = findOrCreateFolder(driveService, folderName, ROOT_FOLDER_ID)
    
    // 2. Subir archivo
    val fileMetadata = com.google.api.services.drive.model.File()
    fileMetadata.name = fileName
    fileMetadata.parents = listOf(folderId)
    
    val mediaContent = FileContent(getMimeType(file), file)
    
    val uploadedFile = driveService.files().create(fileMetadata, mediaContent)
        .setFields("id, webViewLink")
        .execute()
    
    // 3. Configurar permisos
    val permission = Permission()
    permission.type = "anyone"
    permission.role = "reader"
    driveService.permissions().create(uploadedFile.id, permission).execute()
    
    return Pair(uploadedFile.id, uploadedFile.webViewLink)
}
```

**Crear incidencia con foto en Android:**
```kotlin
// 1. Crear incidencia
val incident = hashMapOf(
    "title" to title,
    "description" to description,
    "status" to "pending",
    "priority" to priority,
    "createdBy" to FirebaseAuth.getInstance().currentUser!!.uid,
    "createdAt" to FieldValue.serverTimestamp()
)

val docRef = db.collection("pcs").document(pcId)
    .collection("incidents")
    .add(incident)
    .await()

// 2. Si hay foto, subir a Drive
if (photoFile != null) {
    val (fileId, fileUrl) = uploadToDrive(photoFile, pcId, docRef.id)
    
    // 3. Actualizar incidencia
    docRef.update(mapOf(
        "imageUrl" to fileUrl,
        "driveFileId" to fileId,
        "updatedAt" to FieldValue.serverTimestamp()
    )).await()
}
```

### 9. Consideraciones Importantes

- **Carpeta raíz:** Usar el mismo ID de carpeta raíz (`1PJrCEVF36emP6VwxNye2xj9CxHLs083I`) para que las fotos de web y Android se organicen juntas.
- **Permisos:** Configurar los mismos scopes de OAuth en Android.
- **Credenciales:** Usar las mismas credenciales de Google Cloud Console (o crear una específica para Android).
- **Compatibilidad:** Las fotos subidas desde Android deben poder verse desde la web y viceversa.
- **Offline:** Considera guardar una copia local temporal en Android mientras se sube.

---

**Resumen:** Las fotos se seleccionan del dispositivo, se suben a Google Drive en carpetas organizadas por PC, y se guarda el `fileId` y `fileUrl` en Firestore. La autenticación se hace con Google OAuth, y la API de Drive gestiona la subida y permisos.

---

## Objetivo Final

Tu objetivo es crear una app Android que funcione igual que la web, usando la misma base de datos y reglas de Firestore, el mismo sistema de almacenamiento en Google Drive, y que la interfaz siga los principios de Material You (Material 3 Expressive) para Android. Ambas plataformas deben ser totalmente compatibles y compartir los mismos datos.

---

## Sistema de Accesorios (Android)

Esta sección resume cómo funciona la gestión de accesorios y qué debe implementar la app Android. Regla clau: la creación de accesorios se hace exclusivamente desde la web. Android solo lista, selecciona y asigna/desasigna accesorios a un PC.

### 1) Modelo y colecciones

- Colección principal: `accessories`.
- Cada documento representa UNA unidad física (aunque exista un campo `quantity`, la web crea documentos individuales por unidad; en cada doc, `quantity = 1`).
- Esquema (campos más relevantes):
  - `id` (doc id)
  - `type`: `cable | adapter | converter | charger | accessory_generic`
  - `name`: string
  - `serialNumber`: string|null
  - `status`: `active | spare | broken | lost`
  - `pcId`: string|null (PC asignado; null cuando está libre)
  - `specs`: objeto libre key->value (mapa)
  - `purchaseDate | installDate | removalDate | warrantyUntil`: Timestamp|null
  - `price`: number (opcional)
  - `vendor`, `notes`: string (opcional)
  - `createdAt`, `updatedAt`: Timestamp

Notes de negoci:
- `spare` significa disponible (sin asignar). Por convención, cuando queda libre se pone `pcId = null` y `status = 'spare'`.
- No se deben asignar accesorios con `status` en `['broken', 'lost']`.

### 2) Reglas de seguridad (resumen)

Según `firestore.rules`:
- `read`: cualquier usuario autenticado.
- `create`/`update`: solo roles con permiso de inventario (`admin`, `teacher`, `intern`).
- `delete`: solo `admin`.

Política de producto: aunque Android podría crear por reglas, la norma es que la CREACIÓN se hace solo desde la web. En la app Android, no muestres UI de creación ni llames a `add()` en `accessories`.

### 3) Consultes típiques en Android

1. Accesorios de un PC (asignados y operativos):
   - Query: `where('pcId','==', pcId).where('status','==','active')`.
   - Requiere índice compuesto (ya configurado en el proyecto web).

2. Accesorios disponibles para asignar (stock):
   - Opción A (preferida): `where('pcId','==', null).where('status','==','spare')`.
   - Opción B (si algún dato legacy no cumple la convención): filtra cliente los que tengan `!pcId` y `status` no esté en `['broken','lost']`.

3. Agrupar por nombre (UI):
   - Para mostrar "Cable HDMI (x3)", agrupa en memoria por `name` y cuenta documentos.

Ejemplo (Kotlin):
```kotlin
data class Accessory(
  val id: String = "",
  val type: String = "accessory_generic",
  val name: String = "",
  val serialNumber: String? = null,
  val status: String = "spare",
  val pcId: String? = null,
  val specs: Map<String, String> = emptyMap()
)

val db = Firebase.firestore

// Accesorios asignados a un PC
fun accessoriesForPc(pcId: String, onResult: (List<Accessory>) -> Unit) {
  db.collection("accessories")
    .whereEqualTo("pcId", pcId)
    .whereEqualTo("status", "active")
    .get()
    .addOnSuccessListener { snap ->
      onResult(snap.documents.map { it.toObject(Accessory::class.java)!!.copy(id = it.id) })
    }
}

// Accesorios disponibles (stock)
fun availableAccessories(onResult: (List<Accessory>) -> Unit) {
  db.collection("accessories")
    .whereEqualTo("pcId", null)
    .whereEqualTo("status", "spare")
    .get()
    .addOnSuccessListener { snap ->
      onResult(snap.documents.map { it.toObject(Accessory::class.java)!!.copy(id = it.id) })
    }
}
```

### 4) Asignar un accesorio a un PC

Para evitar condiciones de carrera (dos usuarios asignando el mismo accesorio), usa una transacción:

```kotlin
fun assignAccessoryToPc(accessoryId: String, pcId: String, onDone: (Boolean) -> Unit) {
  val accRef = db.collection("accessories").document(accessoryId)
  db.runTransaction { tx ->
    val snap = tx.get(accRef)
    val status = snap.getString("status") ?: "spare"
    val currentPc = snap.getString("pcId")

    // Validaciones: debe estar libre y utilizable
    if (currentPc != null || status in listOf("broken", "lost")) {
      throw IllegalStateException("Accessory not available")
    }

    tx.update(accRef, mapOf(
      "pcId" to pcId,
      "status" to "active",
      "updatedAt" to FieldValue.serverTimestamp()
    ))
    null
  }.addOnSuccessListener { onDone(true) }
   .addOnFailureListener { onDone(false) }
}
```

Sugerencia de UI: selector múltiple desde el stock (agrupado por nombre), mostrando contadores (p. ej., "2/5" seleccionados de ese modelo), igual que la web.

### 5) Desasignar un accesorio de un PC

Mantén la misma semántica que la web: `pcId = null`, `status = 'spare'`, `removalDate` a timestamp y actualiza `updatedAt`.

```kotlin
fun unassignAccessory(accessoryId: String, onDone: (Boolean) -> Unit) {
  val accRef = db.collection("accessories").document(accessoryId)
  db.runTransaction { tx ->
    val snap = tx.get(accRef)
    val status = snap.getString("status") ?: "active"
    val currentPc = snap.getString("pcId")

    if (currentPc == null) throw IllegalStateException("Already spare")
    if (status == "lost") throw IllegalStateException("Lost accessory")

    tx.update(accRef, mapOf(
      "pcId" to null,
      "status" to "spare",
      "removalDate" to FieldValue.serverTimestamp(),
      "updatedAt" to FieldValue.serverTimestamp()
    ))
    null
  }.addOnSuccessListener { onDone(true) }
   .addOnFailureListener { onDone(false) }
}
```

### 6) Roles y visibilidad en Android

- Mostrar listas a cualquier usuario autenticado.
- Habilitar acciones de asignar/desasignar solo para `admin`, `teacher` e `intern`.
- Ocultar o deshabilitar completamente cualquier opción de crear o eliminar accesorios en Android.

### 7) Registro de acciones (opcional)

La web registra acciones (logs) en `actions_log` en operaciones como desasignar o borrar. Android puede mantener paridad creando un registro tras una asignación/desasignación (por ejemplo, tipo `ACCESSORY_EDIT` o `ACCESSORY_REMOVE`). Si se implementa, usar `FieldValue.serverTimestamp()` y guardar `performedBy` (UID/email) y referencia al PC.

### 8) Errors i casos límite

- Concurrencia: usar transacciones. Si falla, mostrar un mensaje "Este accesorio ya fue asignado".
- Estados inválidos: no permitir asignar si `status` es `broken` o `lost`.
- Offline: habilitar persistencia offline de Firestore; deshabilitar botón de asignar si no hay conectividad o preparar cola de operaciones.
- Datos legacy: si aparece un accesorio `spare` con `pcId` no nulo, priorizar `status` y no mostrarlo como disponible (o filtrarlo en cliente).
- Índices: para `pcId + status` se requiere índice compuesto (ya existe en el proyecto web). Si Firestore arroja error de índice, seguir el enlace de creación sugerido.

---

En resumen: Android no crea accesorios. Solo los lee, permite elegirlos del stock (`spare`) y asignarlos a un PC (pasando a `active`), y permite desasignarlos (volviendo a `spare`). Usa transacciones para consistencia y respeta los roles definidos en Firestore.
