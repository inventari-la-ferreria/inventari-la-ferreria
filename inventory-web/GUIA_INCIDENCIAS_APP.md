# Guía de Incidencias - Integración App Android con Web

> **Audiencia:** Desarrollador de la app Android  
> **Objetivo:** Explicar cómo crear incidencias desde la app para que la web las pueda visualizar correctamente

---

## 📚 Índice
1. [Introducción](#introducción)
2. [Tipos de Incidencias](#tipos-de-incidencias)
3. [Estructura de Datos](#estructura-de-datos)
4. [Subida de Imágenes](#subida-de-imágenes)
5. [Ejemplos de Código](#ejemplos-de-código)
6. [Validaciones](#validaciones)
7. [Estados y Flujos](#estados-y-flujos)

---

## 🎯 Introducción

El sistema tiene **DOS tipos de incidencias** que se almacenan en lugares diferentes:

### 1. **Incidencias de PCs** (Subcolección)
- **Ruta Firestore:** `pcs/{pcId}/incidents/{incidentId}`
- **Uso:** Incidencias reportadas sobre ordenadores específicos
- **App:** Para el módulo de PCs

### 2. **Incidencias de Assets/Dispositivos** (Colección principal)
- **Ruta Firestore:** `asset_incidents/{incidentId}`
- **Uso:** Incidencias reportadas sobre dispositivos (monitores, routers, impresoras, etc.)
- **App:** Para el módulo de Assets/Dispositivos

---

## 🗂️ Tipos de Incidencias

### Incidencias de PCs

#### Ruta Firestore
```
pcs/{pcId}/incidents/{incidentId}
```

#### Estados
```typescript
type IncidentStatus = 
  | 'open'      // Abierta
  | 'in_progress' // En progreso
  | 'resolved'  // Resuelta
  | 'closed';   // Cerrada
```

#### Prioridades
```typescript
type IncidentPriority = 
  | 'low'       // Baja
  | 'medium'    // Media
  | 'high'      // Alta
  | 'critical'; // Crítica
```

#### Categorías
```typescript
type IncidentCategory = 
  | 'hardware'  // Problema de hardware
  | 'software'  // Problema de software
  | 'network'   // Problema de red
  | 'other';    // Otros
```

#### Tipos
```typescript
type IncidentType = 
  | 'error'       // Error/Fallo
  | 'improvement' // Mejora
  | 'request'     // Solicitud
  | 'maintenance'; // Mantenimiento
```

---

### Incidencias de Assets/Dispositivos

#### Ruta Firestore
```
asset_incidents/{incidentId}
```

#### Estados
```typescript
type AssetIncidentState = 
  | 'OPEN'         // Abierta
  | 'IN_PROGRESS'  // En progreso
  | 'RESOLVED'     // Resuelta
  | 'CLOSED';      // Cerrada
```

#### Prioridades
```typescript
type AssetIncidentPriority = 
  | 'LOW'      // Baja
  | 'MEDIUM'   // Media
  | 'HIGH'     // Alta
  | 'URGENT';  // Urgente
```

---

## 📦 Estructura de Datos

### Incidencia de PC (Subcoleción)

```typescript
{
  // === IDENTIFICACIÓN ===
  id: string,                    // Auto-generado por Firestore
  pcId: string,                  // ⭐ OBLIGATORIO - ID del PC
  
  // === INFORMACIÓN BÁSICA ===
  title: string,                 // ⭐ OBLIGATORIO - Título de la incidencia
  description: string,           // ⭐ OBLIGATORIO - Descripción detallada
  
  // === CLASIFICACIÓN ===
  status: IncidentStatus,        // ⭐ OBLIGATORIO - Estado (por defecto: "open")
  priority: IncidentPriority,    // ⭐ OBLIGATORIO - Prioridad (por defecto: "medium")
  category: IncidentCategory,    // ⭐ OBLIGATORIO - Categoría (por defecto: "other")
  type: IncidentType,            // ⭐ OBLIGATORIO - Tipo (por defecto: "error")
  
  // === ETIQUETAS Y SEGUIMIENTO ===
  tags: IncidentTag[],           // Array de etiquetas (por defecto: [])
  estimatedTime?: number,        // Tiempo estimado en minutos (opcional)
  
  // === RESPONSABLES ===
  createdBy: string,             // ⭐ OBLIGATORIO - UID del usuario que la creó
  reportedByName?: string,       // Nombre del usuario que la reportó
  reportedByEmail?: string,      // Email del usuario que la reportó
  assignedTo?: string,           // UID del técnico asignado (opcional)
  
  // === RESOLUCIÓN ===
  resolvedAt?: Timestamp,        // Fecha de resolución (opcional)
  resolvedBy?: string,           // UID de quien la resolvió (opcional)
  resolutionNotes?: string,      // Notas de resolución (opcional)
  
  // === IMÁGENES Y ADJUNTOS ===
  imageUrl?: string,             // URL de la imagen principal (Google Drive thumbnail)
  driveFileId?: string,          // ID del archivo en Google Drive
  attachments?: IncidentAttachment[], // Array de adjuntos (opcional)
  
  // === COMENTARIOS Y CAMBIOS ===
  comments?: IncidentComment[],  // Array de comentarios (opcional)
  changes?: IncidentChange[],    // Historial de cambios (opcional)
  
  // === RELACIONES ===
  relatedIncidents?: string[],   // IDs de incidencias relacionadas (opcional)
  meToo: string[],               // UIDs de usuarios con el mismo problema
  
  // === TRAZABILIDAD ===
  createdAt: Timestamp,          // ⭐ Fecha de creación
  updatedAt: Timestamp           // ⭐ Última actualización
}
```

---

### Incidencia de Asset/Dispositivo (Colección principal)

```typescript
{
  // === IDENTIFICACIÓN ===
  id: string,                    // Auto-generado por Firestore
  assetId: string,               // ⭐ OBLIGATORIO - ID del dispositivo
  
  // === INFORMACIÓN BÁSICA ===
  title: string,                 // ⭐ OBLIGATORIO - Título de la incidencia
  description: string,           // ⭐ OBLIGATORIO - Descripción detallada
  
  // === CLASIFICACIÓN ===
  state: AssetIncidentState,     // ⭐ OBLIGATORIO - Estado (por defecto: "OPEN")
  priority: AssetIncidentPriority, // ⭐ OBLIGATORIO - Prioridad
  
  // === RESPONSABLES ===
  reportedBy: string,            // ⭐ OBLIGATORIO - UID del usuario que la creó
  assignedTo?: string,           // UID del técnico asignado (opcional)
  
  // === RESOLUCIÓN ===
  resolution?: string,           // Descripción de la solución (opcional)
  resolvedAt?: Timestamp,        // Fecha de resolución (opcional)
  resolvedBy?: string,           // UID de quien la resolvió (opcional)
  
  // === ADJUNTOS ===
  attachments: AssetIncidentAttachment[], // Array de adjuntos (por defecto: [])
  
  // === COMENTARIOS ===
  commentsCount: number,         // Contador de comentarios (por defecto: 0)
  
  // === TRAZABILIDAD ===
  createdAt: Timestamp,          // ⭐ Fecha de creación
  updatedAt: Timestamp           // ⭐ Última actualización
}
```

---

### Adjunto de Incidencia (IncidentAttachment / AssetIncidentAttachment)

```typescript
{
  id: string,                    // UUID único
  incidentId: string,            // ID de la incidencia
  fileId: string,                // ⭐ ID del archivo en Google Drive
  fileUrl: string,               // ⭐ URL directa del thumbnail (imagen)
  webViewLink?: string,          // URL para abrir en Google Drive
  fileName: string,              // Nombre del archivo original
  fileType: string,              // Tipo MIME (ej: "image/jpeg")
  uploadedBy: string,            // UID del usuario que subió el archivo
  uploadedAt: Timestamp          // Fecha de subida
}
```

---

### Comentario de Incidencia

#### Para PCs (dentro del documento)
```typescript
{
  id: string,                    // UUID único
  incidentId: string,            // ID de la incidencia
  content: string,               // Contenido del comentario
  createdBy: string,             // UID del autor
  createdByName?: string,        // Nombre del autor
  createdAt: Timestamp           // Fecha de creación
}
```

#### Para Assets (subcolección)
```
asset_incidents/{incidentId}/comments/{commentId}
```
```typescript
{
  id: string,                    // ID del documento
  incidentId: string,            // ID de la incidencia
  text: string,                  // Contenido del comentario
  createdBy: string,             // UID del autor
  createdAt: Timestamp           // Fecha de creación
}
```

---

## 📸 Subida de Imágenes

### Sistema de Almacenamiento

Las imágenes se suben a **Google Drive** en carpetas organizadas:

```
Google Drive Root (ID: 1PJrCEVF36emP6VwxNye2xj9CxHLs083I)
└── PC_{pcId}_Incidencias/
    ├── {timestamp}_{filename}.jpg
    ├── {timestamp}_{filename}.png
    └── ...
```

### Flujo de Subida desde la Web

1. **Autenticación con Google Drive API**
   - Se usa OAuth 2.0 con Google Identity Services
   - Scope: `https://www.googleapis.com/auth/drive.file`
   - Client ID: Variable de entorno `VITE_GOOGLE_CLIENT_ID`

2. **Crear/Buscar carpeta del PC**
   ```
   GET https://www.googleapis.com/drive/v3/files?q=name='PC_{pcId}_Incidencias'
   ```
   - Si no existe, se crea:
   ```
   POST https://www.googleapis.com/drive/v3/files
   {
     "name": "PC_{pcId}_Incidencias",
     "mimeType": "application/vnd.google-apps.folder",
     "parents": ["1PJrCEVF36emP6VwxNye2xj9CxHLs083I"]
   }
   ```

3. **Subir archivo (Multipart Upload)**
   ```
   POST https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink,webContentLink,thumbnailLink
   
   Headers:
   - Authorization: Bearer {access_token}
   
   Body (FormData):
   - metadata: {
       "name": "{timestamp}_{filename}",
       "parents": ["{pcFolderId}"],
       "mimeType": "image/jpeg"
     }
   - file: {binary_data}
   ```

4. **Respuesta de Drive**
   ```json
   {
     "id": "1AbC...xyz",                      // fileId
     "webViewLink": "https://drive.google.com/file/d/...",
     "webContentLink": "https://drive.google.com/uc?id=...",
     "thumbnailLink": "https://lh3.googleusercontent.com/..."
   }
   ```

5. **Guardar en Firestore**
   - `imageUrl` = `thumbnailLink` (para mostrar miniatura)
   - `driveFileId` = `id`
   - `attachments` se actualiza con el nuevo adjunto

---

## 📱 Implementación en Android

### Opción 1: Usar Google Drive API (Recomendado)

#### Configuración

1. **Añadir dependencias en `build.gradle`**
   ```gradle
   implementation 'com.google.android.gms:play-services-auth:20.7.0'
   implementation 'com.google.api-client:google-api-client-android:2.2.0'
   implementation 'com.google.apis:google-api-services-drive:v3-rev20220815-2.0.0'
   ```

2. **Configurar OAuth 2.0**
   - Usar el mismo Client ID que la web o crear uno para Android
   - Scope: `https://www.googleapis.com/auth/drive.file`

#### Código de Ejemplo

```kotlin
import com.google.api.client.googleapis.extensions.android.gms.auth.GoogleAccountCredential
import com.google.api.client.http.javanet.NetHttpTransport
import com.google.api.client.json.jackson2.JacksonFactory
import com.google.api.services.drive.Drive
import com.google.api.services.drive.DriveScopes
import com.google.api.client.http.FileContent
import com.google.api.services.drive.model.File as DriveFile
import java.io.File

class DriveUploadService(private val context: Context) {
    
    companion object {
        private const val ROOT_FOLDER_ID = "1PJrCEVF36emP6VwxNye2xj9CxHLs083I"
        private const val FOLDER_MIME_TYPE = "application/vnd.google-apps.folder"
    }
    
    private lateinit var driveService: Drive
    
    /**
     * Inicializar servicio de Drive
     */
    fun initialize(credential: GoogleAccountCredential) {
        driveService = Drive.Builder(
            NetHttpTransport(),
            JacksonFactory.getDefaultInstance(),
            credential
        )
            .setApplicationName("Inventari La Ferreria")
            .build()
    }
    
    /**
     * Subir imagen a Google Drive
     */
    suspend fun uploadIncidentImage(
        imageFile: File,
        pcId: String,
        incidentId: String
    ): UploadResult = withContext(Dispatchers.IO) {
        try {
            // 1. Buscar o crear carpeta del PC
            val pcFolderId = findOrCreatePCFolder(pcId)
            
            // 2. Crear metadata del archivo
            val fileMetadata = DriveFile().apply {
                name = "${System.currentTimeMillis()}_${imageFile.name}"
                parents = listOf(pcFolderId)
                mimeType = "image/jpeg"
            }
            
            // 3. Preparar contenido del archivo
            val mediaContent = FileContent("image/jpeg", imageFile)
            
            // 4. Subir archivo a Drive
            val uploadedFile = driveService.files()
                .create(fileMetadata, mediaContent)
                .setFields("id, webViewLink, webContentLink, thumbnailLink")
                .execute()
            
            // 5. Retornar resultado
            UploadResult(
                fileId = uploadedFile.id,
                fileUrl = uploadedFile.thumbnailLink ?: uploadedFile.webContentLink,
                webViewLink = uploadedFile.webViewLink,
                fileName = fileMetadata.name
            )
            
        } catch (e: Exception) {
            Log.e("DriveUpload", "Error al subir imagen", e)
            throw e
        }
    }
    
    /**
     * Buscar o crear carpeta del PC
     */
    private fun findOrCreatePCFolder(pcId: String): String {
        val folderName = "PC_${pcId}_Incidencias"
        
        // Buscar carpeta existente
        val query = "name='$folderName' and mimeType='$FOLDER_MIME_TYPE' and trashed=false"
        val result = driveService.files()
            .list()
            .setQ(query)
            .setFields("files(id, name)")
            .execute()
        
        // Si existe, devolver ID
        if (result.files.isNotEmpty()) {
            return result.files[0].id
        }
        
        // Si no existe, crear carpeta
        val folderMetadata = DriveFile().apply {
            name = folderName
            mimeType = FOLDER_MIME_TYPE
            parents = listOf(ROOT_FOLDER_ID)
        }
        
        val folder = driveService.files()
            .create(folderMetadata)
            .setFields("id")
            .execute()
        
        return folder.id
    }
}

data class UploadResult(
    val fileId: String,
    val fileUrl: String,
    val webViewLink: String,
    val fileName: String
)
```

---

### Opción 2: Usar Firebase Storage (Alternativa)

Si prefieres usar **Firebase Storage** en lugar de Google Drive:

#### Ventajas
- ✅ Más sencillo de implementar
- ✅ Integración nativa con Firebase
- ✅ No requiere autenticación OAuth separada

#### Desventajas
- ❌ La web actualmente usa Google Drive
- ❌ Requeriría modificar la web para soportar ambos sistemas

#### Código de Ejemplo

```kotlin
import com.google.firebase.storage.FirebaseStorage
import com.google.firebase.storage.StorageReference
import java.io.File

class StorageUploadService {
    
    private val storage = FirebaseStorage.getInstance()
    
    suspend fun uploadIncidentImage(
        imageFile: File,
        pcId: String,
        incidentId: String
    ): UploadResult = withContext(Dispatchers.IO) {
        try {
            // 1. Crear referencia al archivo
            val fileName = "${System.currentTimeMillis()}_${imageFile.name}"
            val storageRef = storage.reference
                .child("incidents")
                .child(pcId)
                .child(fileName)
            
            // 2. Subir archivo
            val uploadTask = storageRef.putFile(Uri.fromFile(imageFile))
            val snapshot = uploadTask.await()
            
            // 3. Obtener URL de descarga
            val downloadUrl = storageRef.downloadUrl.await()
            
            UploadResult(
                fileId = storageRef.path,
                fileUrl = downloadUrl.toString(),
                webViewLink = downloadUrl.toString(),
                fileName = fileName
            )
            
        } catch (e: Exception) {
            Log.e("StorageUpload", "Error al subir imagen", e)
            throw e
        }
    }
}
```

⚠️ **Nota:** Si usas Firebase Storage, deberás modificar la web para que también pueda leer de Firebase Storage.

---

## 💾 Guardar Incidencia en Firestore

### Ejemplo para Incidencias de PC

```kotlin
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FieldValue
import com.google.firebase.Timestamp

data class CreatePCIncidentRequest(
    val pcId: String,
    val title: String,
    val description: String,
    val priority: String = "medium",
    val category: String = "other",
    val type: String = "error",
    val imageFile: File? = null,
    val currentUserId: String
)

suspend fun createPCIncident(request: CreatePCIncidentRequest): String {
    val db = FirebaseFirestore.getInstance()
    
    // 1. Subir imagen si existe
    var imageUrl: String? = null
    var driveFileId: String? = null
    var attachment: Map<String, Any>? = null
    
    if (request.imageFile != null) {
        val uploadResult = driveUploadService.uploadIncidentImage(
            imageFile = request.imageFile,
            pcId = request.pcId,
            incidentId = "" // Se generará después
        )
        
        imageUrl = uploadResult.fileUrl
        driveFileId = uploadResult.fileId
        
        attachment = mapOf(
            "id" to UUID.randomUUID().toString(),
            "incidentId" to "", // Se actualizará después
            "fileId" to uploadResult.fileId,
            "fileUrl" to uploadResult.fileUrl,
            "webViewLink" to uploadResult.webViewLink,
            "fileName" to uploadResult.fileName,
            "fileType" to "image/jpeg",
            "uploadedBy" to request.currentUserId,
            "uploadedAt" to FieldValue.serverTimestamp()
        )
    }
    
    // 2. Crear documento de incidencia
    val incidentData = hashMapOf(
        "pcId" to request.pcId,
        "title" to request.title,
        "description" to request.description,
        "status" to "open",
        "priority" to request.priority,
        "category" to request.category,
        "type" to request.type,
        "tags" to emptyList<String>(),
        "createdBy" to request.currentUserId,
        "meToo" to emptyList<String>(),
        "comments" to emptyList<Map<String, Any>>(),
        "changes" to emptyList<Map<String, Any>>(),
        "createdAt" to FieldValue.serverTimestamp(),
        "updatedAt" to FieldValue.serverTimestamp()
    )
    
    // Añadir campos de imagen si existen
    if (imageUrl != null) {
        incidentData["imageUrl"] = imageUrl
        incidentData["driveFileId"] = driveFileId!!
        incidentData["attachments"] = listOf(attachment!!)
    }
    
    // 3. Guardar en Firestore (subcoleción del PC)
    val docRef = db.collection("pcs")
        .document(request.pcId)
        .collection("incidents")
        .add(incidentData)
        .await()
    
    Log.d("Incident", "Incidencia creada con ID: ${docRef.id}")
    return docRef.id
}
```

---

### Ejemplo para Incidencias de Asset/Dispositivo

```kotlin
data class CreateAssetIncidentRequest(
    val assetId: String,
    val title: String,
    val description: String,
    val priority: String, // "LOW", "MEDIUM", "HIGH", "URGENT"
    val imageFile: File? = null,
    val currentUserId: String
)

suspend fun createAssetIncident(request: CreateAssetIncidentRequest): String {
    val db = FirebaseFirestore.getInstance()
    
    // 1. Subir imagen si existe
    val attachments = mutableListOf<Map<String, Any>>()
    
    if (request.imageFile != null) {
        val uploadResult = driveUploadService.uploadIncidentImage(
            imageFile = request.imageFile,
            pcId = request.assetId, // Usar assetId como carpeta
            incidentId = ""
        )
        
        attachments.add(mapOf(
            "id" to UUID.randomUUID().toString(),
            "incidentId" to "", // Se actualizará después
            "fileId" to uploadResult.fileId,
            "fileUrl" to uploadResult.fileUrl,
            "webViewLink" to uploadResult.webViewLink,
            "fileName" to uploadResult.fileName,
            "uploadedBy" to request.currentUserId,
            "uploadedAt" to FieldValue.serverTimestamp()
        ))
    }
    
    // 2. Crear documento de incidencia
    val incidentData = hashMapOf(
        "assetId" to request.assetId,
        "title" to request.title,
        "description" to request.description,
        "state" to "OPEN",
        "priority" to request.priority,
        "reportedBy" to request.currentUserId,
        "attachments" to attachments,
        "commentsCount" to 0,
        "createdAt" to FieldValue.serverTimestamp(),
        "updatedAt" to FieldValue.serverTimestamp()
    )
    
    // 3. Guardar en Firestore (colección principal)
    val docRef = db.collection("asset_incidents")
        .add(incidentData)
        .await()
    
    // 4. Actualizar contador de incidencias del asset
    db.collection("assets")
        .document(request.assetId)
        .update("openIncidentsCount", FieldValue.increment(1))
        .await()
    
    Log.d("Incident", "Incidencia de asset creada con ID: ${docRef.id}")
    return docRef.id
}
```

---

## ✅ Validaciones

### Campos Obligatorios

#### Para Incidencias de PC:
- ✅ `pcId` - No puede estar vacío
- ✅ `title` - Mínimo 3 caracteres
- ✅ `description` - Mínimo 10 caracteres
- ✅ `status` - Debe ser: "open", "in_progress", "resolved", "closed"
- ✅ `priority` - Debe ser: "low", "medium", "high", "critical"
- ✅ `category` - Debe ser: "hardware", "software", "network", "other"
- ✅ `type` - Debe ser: "error", "improvement", "request", "maintenance"
- ✅ `createdBy` - UID válido de Firebase Auth

#### Para Incidencias de Asset:
- ✅ `assetId` - No puede estar vacío
- ✅ `title` - Mínimo 3 caracteres
- ✅ `description` - Mínimo 10 caracteres
- ✅ `state` - Debe ser: "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"
- ✅ `priority` - Debe ser: "LOW", "MEDIUM", "HIGH", "URGENT"
- ✅ `reportedBy` - UID válido de Firebase Auth

### Validación de Imágenes

```kotlin
fun validateImage(file: File): Boolean {
    // Tamaño máximo: 10 MB
    if (file.length() > 10 * 1024 * 1024) {
        throw Exception("La imagen no puede superar los 10 MB")
    }
    
    // Formatos permitidos
    val allowedExtensions = listOf("jpg", "jpeg", "png", "gif")
    val extension = file.extension.lowercase()
    
    if (extension !in allowedExtensions) {
        throw Exception("Formato no permitido. Usa: ${allowedExtensions.joinToString()}")
    }
    
    return true
}
```

---

## 🔄 Estados y Flujos

### Flujo de Incidencia de PC

```
1. OPEN (Abierta)
   ↓
   Usuario reporta incidencia
   ↓
2. IN_PROGRESS (En progreso)
   ↓
   Técnico asigna y trabaja en ella
   ↓
3. RESOLVED (Resuelta)
   ↓
   Técnico marca como resuelta con notas
   ↓
4. CLOSED (Cerrada)
   ↓
   Admin cierra definitivamente
```

### Flujo de Incidencia de Asset

```
1. OPEN (Abierta)
   ↓
   Usuario reporta incidencia
   ↓
2. IN_PROGRESS (En progreso)
   ↓
   Técnico asigna y trabaja en ella
   ↓
3. RESOLVED (Resuelta)
   ↓
   Técnico marca como resuelta con resolución
   ↓
4. CLOSED (Cerrada)
   ↓
   Admin cierra definitivamente
```

---

## 🔒 Permisos en Firestore

### Reglas para Incidencias de PC

```javascript
match /pcs/{pcId}/incidents/{incidentId} {
  // Lectura: Cualquier usuario autenticado
  allow read: if request.auth != null;
  
  // Creación: Cualquier usuario autenticado
  allow create: if request.auth != null && 
    request.resource.data.keys().hasAll(['description', 'createdBy', 'createdAt']) &&
    request.resource.data.createdBy == request.auth.uid;
  
  // Actualización: Admin, Teacher, o el creador
  allow update: if request.auth != null && (
    request.auth.token.role in ['admin', 'teacher'] ||
    (resource.data.createdBy == request.auth.uid && 
     ['status', 'description'].hasAll(request.resource.data.diff(resource.data).affectedKeys()))
  );
  
  // Eliminación: Solo Admin
  allow delete: if request.auth != null && 
    request.auth.token.role == 'admin';
}
```

### Reglas para Incidencias de Assets

```javascript
match /asset_incidents/{incidentId} {
  // Lectura: Cualquier usuario autenticado
  allow read: if request.auth != null;
  
  // Creación: Cualquier usuario autenticado
  allow create: if request.auth != null &&
    request.resource.data.reportedBy == request.auth.uid;
  
  // Actualización: Admin, Teacher, Intern
  allow update: if request.auth != null &&
    request.auth.token.role in ['admin', 'teacher', 'intern'];
  
  // Eliminación: Solo Admin
  allow delete: if request.auth != null &&
    request.auth.token.role == 'admin';
}
```

---

## 📊 Resumen de Diferencias

| Característica | Incidencias de PC | Incidencias de Asset |
|----------------|-------------------|----------------------|
| **Ubicación** | `pcs/{pcId}/incidents/{id}` | `asset_incidents/{id}` |
| **Referencia** | `pcId` | `assetId` |
| **Estados** | `open`, `in_progress`, `resolved`, `closed` | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` |
| **Prioridades** | `low`, `medium`, `high`, `critical` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| **Campos extras** | `category`, `type`, `tags`, `estimatedTime` | - |
| **Comentarios** | Dentro del documento (array) | Subcolección separada |
| **Contador** | No | Sí (`commentsCount`) |
| **Afecta contador** | No | Sí (`openIncidentsCount` en asset) |

---

## 🔌 Sistema de Incidencias para Dispositivos (Assets)

### ¿Qué son los Assets/Dispositivos?

Los **Assets** son todos los dispositivos de red e infraestructura del instituto:

- 🖥️ **Monitores** - Pantallas adicionales, pizarras digitales
- 🌐 **Routers** - Equipos de enrutamiento de red
- 🔌 **Switches** - Conmutadores de red
- 🖨️ **Impresoras** - Impresoras y multifunciones
- 📽️ **Proyectores** - Proyectores de aula
- 📡 **Puntos de Acceso WiFi** - APs para red inalámbrica
- 💾 **NAS** - Almacenamiento en red
- 📦 **Otros** - Cualquier otro dispositivo

### Diferencias clave con PCs

| Aspecto | PCs | Assets (Dispositivos) |
|---------|-----|----------------------|
| **Ubicación en Firestore** | Subcolección `pcs/{id}/incidents/` | Colección principal `asset_incidents/` |
| **Contador de incidencias** | ❌ No tiene | ✅ Sí, en el campo `openIncidentsCount` del asset |
| **Estados** | Minúsculas (`open`, `resolved`) | Mayúsculas (`OPEN`, `RESOLVED`) |
| **Prioridades** | `low`, `medium`, `high`, `critical` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| **Comentarios** | Array dentro del documento | Subcolección separada |
| **Campos de clasificación** | `category`, `type`, `tags` | Solo prioridad y estado |

---

### 📋 Flujo Completo de Incidencia de Asset

#### 1. Usuario reporta problema en un router

**Escenario:** El router del aula A14 no da acceso a internet.

```kotlin
// 1. Buscar el dispositivo (router)
val db = FirebaseFirestore.getInstance()
val routerQuery = db.collection("assets")
    .whereEqualTo("deviceType", "ROUTER")
    .whereEqualTo("room", "A14")
    .get()
    .await()

val router = routerQuery.documents.firstOrNull()
val routerId = router?.id ?: throw Exception("Router no encontrado")

// 2. Verificar contador actual de incidencias
val currentCount = router.getLong("openIncidentsCount") ?: 0
println("El router tiene $currentCount incidencias abiertas")
```

#### 2. Crear la incidencia con foto

```kotlin
suspend fun reportRouterIssue(
    routerId: String,
    problemPhoto: File,
    currentUserId: String
): String {
    val db = FirebaseFirestore.getInstance()
    
    // 1. Subir foto del problema a Google Drive
    val uploadResult = driveUploadService.uploadIncidentImage(
        imageFile = problemPhoto,
        pcId = routerId, // Usar routerId como "pcId" para la carpeta
        incidentId = ""
    )
    
    // 2. Crear attachment
    val attachment = mapOf(
        "id" to UUID.randomUUID().toString(),
        "incidentId" to "", // Se llenará después
        "fileId" to uploadResult.fileId,
        "fileUrl" to uploadResult.fileUrl,
        "webViewLink" to uploadResult.webViewLink,
        "fileName" to uploadResult.fileName,
        "uploadedBy" to currentUserId,
        "uploadedAt" to FieldValue.serverTimestamp()
    )
    
    // 3. Crear documento de incidencia
    val incidentData = hashMapOf(
        "assetId" to routerId,
        "title" to "Sin acceso a internet en Aula A14",
        "description" to "El router no proporciona acceso a internet. Las luces del dispositivo parpadean en rojo.",
        "state" to "OPEN",
        "priority" to "HIGH", // Alta prioridad porque afecta a toda un aula
        "reportedBy" to currentUserId,
        "attachments" to listOf(attachment),
        "commentsCount" to 0,
        "createdAt" to FieldValue.serverTimestamp(),
        "updatedAt" to FieldValue.serverTimestamp()
    )
    
    // 4. Guardar en colección asset_incidents
    val incidentRef = db.collection("asset_incidents")
        .add(incidentData)
        .await()
    
    // 5. ⭐ IMPORTANTE: Incrementar contador en el asset
    db.collection("assets")
        .document(routerId)
        .update("openIncidentsCount", FieldValue.increment(1))
        .await()
    
    Log.d("Incident", "Incidencia de router creada: ${incidentRef.id}")
    Log.d("Incident", "Contador incrementado para router: $routerId")
    
    return incidentRef.id
}
```

#### 3. Visualización en la Web

La web mostrará automáticamente:

```
┌─────────────────────────────────────────┐
│ 🌐 Router Cisco RV340                  │
│ SACE: 212334233                         │
│ Aula: A14                               │
│ Estado: ⚠️ Con problema                 │
│ Incidencias: 🔴 1 abierta               │  ← Contador actualizado
├─────────────────────────────────────────┤
│ Incidencia #1 (ABIERTA - ALTA)          │
│ "Sin acceso a internet en Aula A14"    │
│ Reportada por: Juan Pérez               │
│ Hace 5 minutos                          │
│ 📸 [Ver foto del problema]              │
└─────────────────────────────────────────┘
```

#### 4. Técnico asigna y añade comentario

```kotlin
suspend fun assignAndComment(
    incidentId: String,
    technicianId: String,
    comment: String
) {
    val db = FirebaseFirestore.getInstance()
    
    // 1. Asignar técnico y cambiar estado
    db.collection("asset_incidents")
        .document(incidentId)
        .update(
            mapOf(
                "assignedTo" to technicianId,
                "state" to "IN_PROGRESS",
                "updatedAt" to FieldValue.serverTimestamp()
            )
        )
        .await()
    
    // 2. Añadir comentario (en subcolección)
    val commentData = hashMapOf(
        "incidentId" to incidentId,
        "text" to comment,
        "createdBy" to technicianId,
        "createdAt" to FieldValue.serverTimestamp()
    )
    
    db.collection("asset_incidents")
        .document(incidentId)
        .collection("comments")
        .add(commentData)
        .await()
    
    // 3. Incrementar contador de comentarios
    db.collection("asset_incidents")
        .document(incidentId)
        .update("commentsCount", FieldValue.increment(1))
        .await()
}
```

#### 5. Técnico resuelve la incidencia

```kotlin
suspend fun resolveIncident(
    incidentId: String,
    assetId: String,
    technicianId: String,
    solution: String
) {
    val db = FirebaseFirestore.getInstance()
    
    // 1. Marcar como resuelta
    db.collection("asset_incidents")
        .document(incidentId)
        .update(
            mapOf(
                "state" to "RESOLVED",
                "resolution" to solution,
                "resolvedBy" to technicianId,
                "resolvedAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp()
            )
        )
        .await()
    
    // 2. ⭐ IMPORTANTE: Decrementar contador en el asset
    db.collection("assets")
        .document(assetId)
        .update("openIncidentsCount", FieldValue.increment(-1))
        .await()
    
    Log.d("Incident", "Incidencia resuelta: $incidentId")
    Log.d("Incident", "Contador decrementado para asset: $assetId")
}
```

---

### 🔄 Contador de Incidencias Abiertas

Este es **el campo más importante** para el sistema de Assets:

#### Campo en el Asset (Router, Switch, etc.)
```typescript
{
  id: "router_a14",
  deviceType: "ROUTER",
  saceId: "212334233",
  room: "A14",
  status: "OK",  // o "ISSUE" si tiene incidencias
  openIncidentsCount: 2,  // ⭐ ESTE CAMPO
  // ... otros campos
}
```

#### Cuándo se actualiza

| Acción | Operación | Resultado |
|--------|-----------|-----------|
| Se crea incidencia | `increment(1)` | +1 |
| Se resuelve incidencia | `increment(-1)` | -1 |
| Se reabre incidencia | `increment(1)` | +1 |
| Se cierra incidencia | No cambia | 0 (ya estaba decrementado) |

#### Código para mantener sincronizado

```kotlin
class IncidentCounterManager {
    
    private val db = FirebaseFirestore.getInstance()
    
    /**
     * Incrementar contador al crear incidencia
     */
    suspend fun incrementCounter(assetId: String) {
        db.collection("assets")
            .document(assetId)
            .update("openIncidentsCount", FieldValue.increment(1))
            .await()
    }
    
    /**
     * Decrementar contador al resolver incidencia
     */
    suspend fun decrementCounter(assetId: String) {
        db.collection("assets")
            .document(assetId)
            .update("openIncidentsCount", FieldValue.increment(-1))
            .await()
    }
    
    /**
     * Recalcular contador (por si se desincroniza)
     */
    suspend fun recalculateCounter(assetId: String) {
        // Contar incidencias abiertas
        val openIncidents = db.collection("asset_incidents")
            .whereEqualTo("assetId", assetId)
            .whereIn("state", listOf("OPEN", "IN_PROGRESS"))
            .get()
            .await()
        
        val count = openIncidents.size()
        
        // Actualizar contador
        db.collection("assets")
            .document(assetId)
            .update("openIncidentsCount", count)
            .await()
        
        Log.d("Counter", "Contador recalculado para $assetId: $count")
    }
}
```

---

### 📸 Gestión de Imágenes en Assets

#### Estructura de carpetas en Google Drive

```
Google Drive Root (ID: 1PJrCEVF36emP6VwxNye2xj9CxHLs083I)
│
├── PC_pc123_Incidencias/           ← PCs
│   ├── 1699876543_problema1.jpg
│   └── 1699876789_problema2.jpg
│
├── PC_router_a14_Incidencias/      ← Router (usa "PC_" por compatibilidad)
│   ├── 1699876999_sin_internet.jpg
│   └── 1699877111_luces_rojas.jpg
│
├── PC_switch_a14_Incidencias/      ← Switch
│   └── 1699877333_puerto_roto.jpg
│
└── PC_impresora_profes_Incidencias/ ← Impresora
    └── 1699877555_atasco_papel.jpg
```

⚠️ **Nota:** Aunque se llamen "Assets" en la base de datos, las carpetas en Google Drive usan el prefijo `PC_` por compatibilidad con el código existente.

#### Múltiples imágenes por incidencia

```kotlin
suspend fun addPhotoToIncident(
    incidentId: String,
    assetId: String,
    photoFile: File,
    currentUserId: String
) {
    // 1. Subir nueva foto
    val uploadResult = driveUploadService.uploadIncidentImage(
        imageFile = photoFile,
        pcId = assetId, // Nombre de carpeta
        incidentId = incidentId
    )
    
    // 2. Crear nuevo attachment
    val newAttachment = mapOf(
        "id" to UUID.randomUUID().toString(),
        "incidentId" to incidentId,
        "fileId" to uploadResult.fileId,
        "fileUrl" to uploadResult.fileUrl,
        "webViewLink" to uploadResult.webViewLink,
        "fileName" to uploadResult.fileName,
        "uploadedBy" to currentUserId,
        "uploadedAt" to FieldValue.serverTimestamp()
    )
    
    // 3. Añadir al array de attachments
    db.collection("asset_incidents")
        .document(incidentId)
        .update(
            mapOf(
                "attachments" to FieldValue.arrayUnion(newAttachment),
                "updatedAt" to FieldValue.serverTimestamp()
            )
        )
        .await()
}
```

---

### 🔍 Consultas Comunes

#### Listar incidencias de un dispositivo específico

```kotlin
suspend fun getDeviceIncidents(assetId: String): List<AssetIncident> {
    val incidents = db.collection("asset_incidents")
        .whereEqualTo("assetId", assetId)
        .orderBy("createdAt", Query.Direction.DESCENDING)
        .get()
        .await()
    
    return incidents.documents.mapNotNull { doc ->
        doc.toObject(AssetIncident::class.java)?.copy(id = doc.id)
    }
}
```

#### Listar dispositivos con incidencias abiertas

```kotlin
suspend fun getDevicesWithOpenIncidents(): List<Asset> {
    val devices = db.collection("assets")
        .whereGreaterThan("openIncidentsCount", 0)
        .orderBy("openIncidentsCount", Query.Direction.DESCENDING)
        .get()
        .await()
    
    return devices.documents.mapNotNull { doc ->
        doc.toObject(Asset::class.java)?.copy(id = doc.id)
    }
}
```

#### Listar incidencias urgentes de routers

```kotlin
suspend fun getUrgentRouterIncidents(): List<AssetIncident> {
    // 1. Obtener IDs de todos los routers
    val routers = db.collection("assets")
        .whereEqualTo("deviceType", "ROUTER")
        .get()
        .await()
    
    val routerIds = routers.documents.map { it.id }
    
    if (routerIds.isEmpty()) return emptyList()
    
    // 2. Buscar incidencias urgentes de esos routers
    val incidents = db.collection("asset_incidents")
        .whereIn("assetId", routerIds)
        .whereEqualTo("priority", "URGENT")
        .whereIn("state", listOf("OPEN", "IN_PROGRESS"))
        .orderBy("createdAt", Query.Direction.DESCENDING)
        .get()
        .await()
    
    return incidents.documents.mapNotNull { doc ->
        doc.toObject(AssetIncident::class.java)?.copy(id = doc.id)
    }
}
```

---

### 💡 Casos de Uso Específicos

#### Caso 1: Impresora sin papel

```kotlin
val incident = CreateAssetIncidentRequest(
    assetId = "impresora_profes_id",
    title = "Impresora sin papel",
    description = "La impresora de la sala de profesores se ha quedado sin papel. Necesita reposición urgente.",
    priority = "MEDIUM",
    imageFile = null, // No hace falta foto
    currentUserId = currentUser.uid
)

createAssetIncident(incident)
```

#### Caso 2: Switch con puerto dañado

```kotlin
val photoFile = File("/storage/emulated/0/Pictures/puerto_roto.jpg")

val incident = CreateAssetIncidentRequest(
    assetId = "switch_a14_id",
    title = "Puerto Ethernet dañado",
    description = "El puerto 8 del switch del aula A14 está físicamente dañado. No se puede conectar ningún cable.",
    priority = "HIGH",
    imageFile = photoFile, // ⭐ Foto del puerto dañado
    currentUserId = currentUser.uid
)

createAssetIncident(incident)
```

#### Caso 3: Proyector con lámpara fundida

```kotlin
val incident = CreateAssetIncidentRequest(
    assetId = "proyector_a15_id",
    title = "Lámpara del proyector fundida",
    description = "El proyector se enciende pero no proyecta imagen. Aparece mensaje de error indicando que la lámpara ha superado su vida útil (${lampHours}h de ${maxHours}h).",
    priority = "URGENT", // Urgente porque impide dar clase
    imageFile = errorMessagePhoto,
    currentUserId = currentUser.uid
)

createAssetIncident(incident)
```

---

### 🎨 UI Recomendada para la App

#### Pantalla de Detalle del Dispositivo

```
┌─────────────────────────────────────────┐
│ ← Router Cisco RV340                    │
├─────────────────────────────────────────┤
│ 📍 Ubicación: Aula A14                  │
│ 🏷️ SACE: 212334233                      │
│ ✅ Estado: Correcto                     │
│                                         │
│ � Red                                  │
│ IP: 192.168.1.1                         │
│ MAC: 00:1A:2B:3C:4D:5E                  │
│                                         │
│ ⚠️ Incidencias Abiertas: 2              │ ← Badge destacado
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ 🔴 ALTA - Sin acceso a internet     │ │
│ │ Reportada hace 2 horas              │ │
│ │ Por: Juan Pérez                     │ │
│ │ 📸 1 foto                            │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ 🟡 MEDIA - Velocidad lenta          │ │
│ │ Reportada hace 1 día                │ │
│ │ Por: María García                   │ │
│ │ 💬 3 comentarios                     │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ [+ Reportar Problema]                   │
└─────────────────────────────────────────┘
```

#### Formulario de Nueva Incidencia

```
┌─────────────────────────────────────────┐
│ ← Reportar Problema                     │
├─────────────────────────────────────────┤
│ Dispositivo:                            │
│ 🌐 Router Cisco RV340 (A14)             │
│                                         │
│ Título: *                               │
│ ┌─────────────────────────────────────┐ │
│ │ Sin acceso a internet               │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ Descripción: *                          │
│ ┌─────────────────────────────────────┐ │
│ │ El router no proporciona acceso a   │ │
│ │ internet. Las luces del dispositivo │ │
│ │ parpadean en rojo.                  │ │
│ │                                     │ │
│ │                                     │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ Prioridad: *                            │
│ ○ Baja  ○ Media  ● Alta  ○ Urgente     │
│                                         │
│ Foto del problema:                      │
│ ┌─────────────────────────────────────┐ │
│ │     [📷 Tomar foto]                 │ │
│ │     [🖼️ Seleccionar imagen]        │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ [Cancelar]              [Reportar] ✓    │
└─────────────────────────────────────────┘
```

---

## �🎯 Recomendaciones para la App

1. **Usa Google Drive API** para las imágenes (consistencia con la web)
2. **Comprime las imágenes** antes de subirlas (máx 10 MB)
3. **Muestra progreso** durante la subida
4. **Maneja errores de red** con reintentos
5. **Guarda borrador local** antes de subir
6. **Valida campos** antes de enviar a Firestore
7. **Usa FieldValue.serverTimestamp()** para las fechas
8. **⭐ Actualiza SIEMPRE el contador** de incidencias abiertas en assets
9. **Muestra badge visual** cuando un dispositivo tiene incidencias
10. **Permite filtrar** dispositivos por tipo y por incidencias abiertas

---

**Fecha de creación:** 10 de noviembre de 2025  
**Versión:** 1.1  
**Autor:** Sistema de Inventari INS La Ferreria  
**Contacto:** Desarrollador de la app Android
