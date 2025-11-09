# Sistema de Incidencias con Adjuntar Fotos a Google Drive

## Arquitectura General

Las incidencias permiten reportar problemas en PCs, componentes o accesorios. Cada incidencia puede tener fotos adjuntas que se suben automáticamente a Google Drive y se organizan en carpetas específicas por elemento.

---

## 1. Estructura de Datos en Firestore

### Ubicación de las Incidencias

Las incidencias son **subcolecciones** dentro de cada documento de inventario:

```
/pcs/{pcId}/incidents/{incidentId}
/components/{componentId}/incidents/{incidentId}
/accessories/{accessoryId}/incidents/{incidentId}
```

### Campos del Documento de Incidencia

```javascript
{
  id: "incident_abc123",
  pcId: "pc456",  // ID del elemento padre
  title: "Pantalla rota",
  description: "La pantalla no enciende correctamente",
  status: "pending",  // pending, in_progress, resolved
  priority: "high",   // low, medium, high
  createdBy: "uid_usuario",
  createdAt: Timestamp,
  updatedAt: Timestamp,
  
  // Campos de imagen (si hay foto adjunta)
  imageUrl: "https://drive.google.com/file/d/FILEID/view",
  driveFileId: "FILEID",
  
  // Opcional: múltiples adjuntos
  attachments: [
    {
      fileId: "FILEID1",
      fileUrl: "https://drive.google.com/file/d/FILEID1/view",
      fileName: "foto1.jpg",
      uploadedAt: Timestamp
    }
  ]
}
```

---

## 2. Estructura de Almacenamiento en Google Drive

### Carpeta Raíz
- **ID fijo:** `1PJrCEVF36emP6VwxNye2xj9CxHLs083I`
- Esta carpeta es común para toda la aplicación

### Organización de Carpetas

```
Drive Raíz (1PJrCEVF36emP6VwxNye2xj9CxHLs083I)
├── PC_pc001_Incidencias/
│   ├── incident_abc123_imagen1.jpg
│   ├── incident_def456_imagen2.png
│   └── ...
├── PC_pc002_Incidencias/
│   └── ...
└── Component_comp001_Incidencias/
    └── ...
```

### Nomenclatura de Archivos
- Formato: `{incidentId}_{nombre_original}` o `{timestamp}_{nombre_original}`
- Ejemplo: `incident_abc123_pantalla_rota.jpg`

---

## 3. Flujo Completo de Crear Incidencia con Foto

### Paso 1: Usuario Selecciona una Foto
- El formulario tiene un input de tipo `file` que acepta imágenes
- Formatos aceptados: JPG, PNG, GIF, WEBP
- El usuario selecciona una imagen de su dispositivo

### Paso 2: Crear la Incidencia en Firestore
```javascript
const incidentData = {
  title: "Título de la incidencia",
  description: "Descripción detallada",
  status: "pending",
  priority: "medium",
  createdBy: currentUser.uid,
  createdAt: serverTimestamp(),
  attachments: []
};

const docRef = await addDoc(
  collection(db, `pcs/${pcId}/incidents`), 
  incidentData
);
```

### Paso 3: Subir la Foto a Google Drive
```javascript
if (file) {
  const { fileId, fileUrl } = await uploadToDrive(
    file, 
    pcId, 
    docRef.id  // ID de la incidencia
  );
}
```

### Paso 4: Actualizar la Incidencia con los Datos de la Imagen
```javascript
await updateDoc(doc(db, `pcs/${pcId}/incidents/${docRef.id}`), {
  imageUrl: fileUrl,
  driveFileId: fileId,
  updatedAt: serverTimestamp()
});
```

---

## 4. Autenticación con Google Drive API

### Configuración Necesaria

**Client ID OAuth:**
- Obtener de Google Cloud Console
- Proyecto: Mismo proyecto de Firebase

**Scopes necesarios:**
```javascript
const SCOPES = 'https://www.googleapis.com/auth/drive.file';
```

**Scripts necesarios (Web):**
```html
<script src="https://apis.google.com/js/api.js"></script>
<script src="https://accounts.google.com/gsi/client"></script>
```

### Flujo de Autenticación

1. **Al intentar subir un archivo:** Se verifica si hay un token de acceso válido
2. **Si no hay token:** Se solicita al usuario que autorice el acceso a Drive mediante popup OAuth
3. **El token se guarda:** Se almacena en memoria para usarlo en todas las llamadas a la API
4. **Token expira:** Si el token expira, se solicita renovación automáticamente

---

## 5. Implementación de Subida a Google Drive

### Función Principal: uploadToDrive()

```javascript
async function uploadToDrive(file, pcId, fileName) {
  // 1. Verificar autenticación
  await authenticate();
  
  // 2. Obtener o crear la carpeta del PC
  const folderName = `PC_${pcId}_Incidencias`;
  const folderId = await findOrCreateFolder(folderName, ROOT_FOLDER_ID);
  
  // 3. Preparar metadata del archivo
  const metadata = {
    name: fileName || `${Date.now()}_${file.name}`,
    parents: [folderId]
  };
  
  // 4. Crear FormData multipart
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { 
    type: 'application/json' 
  }));
  form.append('file', file);
  
  // 5. Subir archivo a Drive
  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form
    }
  );
  
  const result = await response.json();
  
  // 6. Configurar permisos públicos (cualquiera con el enlace puede ver)
  await fetch(
    `https://www.googleapis.com/drive/v3/files/${result.id}/permissions`,
    {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json' 
      },
      body: JSON.stringify({ 
        role: 'reader', 
        type: 'anyone' 
      })
    }
  );
  
  // 7. Retornar ID y URL
  return { 
    fileId: result.id, 
    fileUrl: result.webViewLink 
  };
}
```

### Función Auxiliar: findOrCreateFolder()

```javascript
async function findOrCreateFolder(folderName, parentId) {
  // 1. Buscar si la carpeta ya existe
  const query = `name='${folderName}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );
  
  const data = await response.json();
  
  // 2. Si existe, retornar su ID
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }
  
  // 3. Si no existe, crearla
  const folderMetadata = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
    parents: [parentId]
  };
  
  const createResponse = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(folderMetadata)
    }
  );
  
  const folder = await createResponse.json();
  return folder.id;
}
```

---

## 6. Visualización de Imágenes

### En la Lista de Incidencias
```javascript
// Mostrar miniatura o icono si hay imagen
{incident.imageUrl && (
  <IconButton onClick={() => window.open(incident.imageUrl, '_blank')}>
    <ImageIcon />
  </IconButton>
)}
```

### En el Detalle de la Incidencia

**Opción 1: Preview de Google Drive (iframe)**
```html
<iframe 
  src="https://drive.google.com/file/d/{fileId}/preview" 
  width="100%" 
  height="400"
  frameborder="0"
  allowfullscreen>
</iframe>
```

**Opción 2: Enlace directo**
```html
<a href="https://drive.google.com/file/d/{fileId}/view" target="_blank">
  <img src="https://drive.google.com/thumbnail?id={fileId}&sz=w400" alt="Imagen incidencia" />
</a>
```

**Opción 3: Descargar imagen**
```javascript
const downloadUrl = `https://drive.google.com/uc?export=download&id=${driveFileId}`;
```

---

## 7. Reglas de Seguridad en Firestore

Las incidencias tienen reglas específicas en `firestore.rules`:

```javascript
// Dentro de pcs/{pcId}
match /incidents/{incidentId} {
  allow read: if isSignedIn();
  
  allow create: if isSignedIn() 
    && request.resource.data.createdBy == request.auth.uid
    && request.resource.data.keys().hasAll(['description', 'createdBy', 'createdAt']);
  
  allow update: if isSignedIn() && (
    // El creador solo puede actualizar status y description
    (resource.data.createdBy == request.auth.uid 
      && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'description', 'updatedAt', 'imageUrl', 'driveFileId']))
    // Admin y teacher pueden actualizar todo
    || isAdmin() 
    || isTeacher()
  );
  
  allow delete: if isAdmin();
}
```

---

## 8. Implementación en Android

### Dependencias (build.gradle)

```gradle
dependencies {
    // Firebase
    implementation 'com.google.firebase:firebase-firestore-ktx:24.9.1'
    implementation 'com.google.firebase:firebase-auth-ktx:22.3.0'
    
    // Google Drive API
    implementation 'com.google.android.gms:play-services-auth:20.7.0'
    implementation 'com.google.api-client:google-api-client-android:2.2.0'
    implementation 'com.google.apis:google-api-services-drive:v3-rev20220815-2.0.0'
    implementation 'com.google.http-client:google-http-client-gson:1.43.3'
}
```

### Modelo de Datos

```kotlin
data class Incident(
    val id: String = "",
    val pcId: String = "",
    val title: String = "",
    val description: String = "",
    val status: String = "pending",
    val priority: String = "medium",
    val createdBy: String = "",
    val createdAt: Timestamp? = null,
    val updatedAt: Timestamp? = null,
    val imageUrl: String? = null,
    val driveFileId: String? = null
)
```

### Autenticación con Google Drive

```kotlin
// En tu Activity o Fragment
fun authenticateGoogleDrive() {
    val signInOptions = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
        .requestEmail()
        .requestScopes(Scope(DriveScopes.DRIVE_FILE))
        .build()
    
    val client = GoogleSignIn.getClient(requireContext(), signInOptions)
    startActivityForResult(client.signInIntent, REQUEST_CODE_SIGN_IN)
}

override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode == REQUEST_CODE_SIGN_IN && resultCode == Activity.RESULT_OK) {
        val task = GoogleSignIn.getSignedInAccountFromIntent(data)
        handleSignInResult(task)
    }
}
```

### Subir Archivo a Drive (Android)

```kotlin
suspend fun uploadToDrive(
    file: File, 
    pcId: String, 
    fileName: String
): Pair<String, String> = withContext(Dispatchers.IO) {
    
    // 1. Obtener credenciales
    val account = GoogleSignIn.getLastSignedInAccount(context)
        ?: throw Exception("No hay sesión de Google activa")
    
    val credential = GoogleAccountCredential.usingOAuth2(
        context, 
        listOf(DriveScopes.DRIVE_FILE)
    )
    credential.selectedAccount = account.account
    
    // 2. Crear servicio de Drive
    val driveService = Drive.Builder(
        NetHttpTransport(),
        GsonFactory.getDefaultInstance(),
        credential
    ).setApplicationName("Inventory App").build()
    
    // 3. Buscar o crear carpeta
    val folderName = "PC_${pcId}_Incidencias"
    val folderId = findOrCreateFolder(driveService, folderName, ROOT_FOLDER_ID)
    
    // 4. Preparar metadata del archivo
    val fileMetadata = com.google.api.services.drive.model.File()
    fileMetadata.name = fileName
    fileMetadata.parents = listOf(folderId)
    
    // 5. Subir archivo
    val mediaContent = FileContent(getMimeType(file), file)
    val uploadedFile = driveService.files()
        .create(fileMetadata, mediaContent)
        .setFields("id, webViewLink")
        .execute()
    
    // 6. Configurar permisos públicos
    val permission = Permission()
    permission.type = "anyone"
    permission.role = "reader"
    driveService.permissions()
        .create(uploadedFile.id, permission)
        .execute()
    
    // 7. Retornar ID y URL
    Pair(uploadedFile.id, uploadedFile.webViewLink)
}

private fun getMimeType(file: File): String {
    val extension = file.extension.lowercase()
    return when (extension) {
        "jpg", "jpeg" -> "image/jpeg"
        "png" -> "image/png"
        "gif" -> "image/gif"
        "webp" -> "image/webp"
        else -> "application/octet-stream"
    }
}

private suspend fun findOrCreateFolder(
    driveService: Drive,
    folderName: String,
    parentId: String
): String = withContext(Dispatchers.IO) {
    
    // Buscar carpeta existente
    val query = "name='$folderName' and '$parentId' in parents " +
                "and mimeType='application/vnd.google-apps.folder' " +
                "and trashed=false"
    
    val result = driveService.files().list()
        .setQ(query)
        .setSpaces("drive")
        .setFields("files(id)")
        .execute()
    
    if (result.files.isNotEmpty()) {
        return@withContext result.files[0].id
    }
    
    // Crear carpeta si no existe
    val folderMetadata = com.google.api.services.drive.model.File()
    folderMetadata.name = folderName
    folderMetadata.mimeType = "application/vnd.google-apps.folder"
    folderMetadata.parents = listOf(parentId)
    
    val folder = driveService.files()
        .create(folderMetadata)
        .setFields("id")
        .execute()
    
    folder.id
}
```

### Crear Incidencia con Foto (Android)

```kotlin
suspend fun createIncidentWithPhoto(
    pcId: String,
    title: String,
    description: String,
    priority: String,
    photoFile: File?
) {
    val db = FirebaseFirestore.getInstance()
    val currentUser = FirebaseAuth.getInstance().currentUser
        ?: throw Exception("Usuario no autenticado")
    
    // 1. Crear incidencia básica
    val incident = hashMapOf(
        "title" to title,
        "description" to description,
        "status" to "pending",
        "priority" to priority,
        "createdBy" to currentUser.uid,
        "createdAt" to FieldValue.serverTimestamp()
    )
    
    val docRef = db.collection("pcs").document(pcId)
        .collection("incidents")
        .add(incident)
        .await()
    
    // 2. Si hay foto, subir a Drive
    if (photoFile != null) {
        try {
            val (fileId, fileUrl) = uploadToDrive(
                photoFile, 
                pcId, 
                "${docRef.id}_${photoFile.name}"
            )
            
            // 3. Actualizar incidencia con la imagen
            docRef.update(
                mapOf(
                    "imageUrl" to fileUrl,
                    "driveFileId" to fileId,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            
        } catch (e: Exception) {
            Log.e("Incident", "Error subiendo foto", e)
            // La incidencia se creó pero sin foto
        }
    }
}
```

### Seleccionar Foto desde Galería (Android)

```kotlin
// Launcher para seleccionar imagen
private val pickImageLauncher = registerForActivityResult(
    ActivityResultContracts.GetContent()
) { uri: Uri? ->
    uri?.let { handleImageSelected(it) }
}

// Abrir selector
fun selectImage() {
    pickImageLauncher.launch("image/*")
}

// Procesar imagen seleccionada
private fun handleImageSelected(uri: Uri) {
    // Convertir URI a File
    val file = uriToFile(uri)
    selectedPhotoFile = file
    
    // Mostrar preview
    binding.imagePreview.setImageURI(uri)
    binding.imagePreview.visibility = View.VISIBLE
}

private fun uriToFile(uri: Uri): File {
    val contentResolver = requireContext().contentResolver
    val file = File(requireContext().cacheDir, "temp_photo_${System.currentTimeMillis()}.jpg")
    
    contentResolver.openInputStream(uri)?.use { input ->
        file.outputStream().use { output ->
            input.copyTo(output)
        }
    }
    
    return file
}
```

---

## 9. Consideraciones Importantes

### Compatibilidad Web-Android
- Usar el mismo `ROOT_FOLDER_ID` en ambas plataformas
- Las fotos subidas desde Android deben verse en la web y viceversa
- Mantener la misma estructura de carpetas

### Permisos
- Configurar OAuth en Google Cloud Console para ambas plataformas
- Usar el mismo proyecto de Firebase
- Scopes: `https://www.googleapis.com/auth/drive.file`

### Offline
- En Android, guardar copia local temporal mientras se sube
- Implementar sistema de reintentos si falla la subida
- Marcar incidencias pendientes de subir foto

### Seguridad
- Los archivos en Drive son públicos (cualquiera con el enlace puede ver)
- Las reglas de Firestore controlan quién puede crear/editar incidencias
- Validar tipos de archivo permitidos en el cliente

### Optimización
- Comprimir imágenes antes de subir (reducir tamaño)
- Mostrar progress bar durante la subida
- Cachear tokens de autenticación

---

## 10. Resumen del Flujo Completo

1. **Usuario reporta incidencia** → Llena formulario y selecciona foto
2. **Se crea documento en Firestore** → Con datos básicos de la incidencia
3. **Se autentica con Google** → OAuth para acceder a Drive API
4. **Se busca/crea carpeta del PC** → Organización en Drive
5. **Se sube la foto** → API multipart de Google Drive
6. **Se configuran permisos** → Hacer archivo visible con el enlace
7. **Se actualiza la incidencia** → Guardar fileId y fileUrl en Firestore
8. **Usuario puede ver la foto** → Desde web o Android mediante el enlace

---

Este sistema permite una gestión completa de incidencias con evidencia fotográfica, almacenada de forma organizada y accesible desde cualquier plataforma.
