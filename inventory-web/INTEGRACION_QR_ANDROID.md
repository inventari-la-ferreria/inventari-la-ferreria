# 📱 Integración del Sistema QR en Android

## Descripción General

El sistema de códigos QR utiliza **dos formatos** para compatibilidad:
- **Legacy LFI://** → Para PCs y componentes (compatibilidad con app Android existente)
- **URN moderno** → Para assets nuevos

---

## 🔍 Formato del QR

### Formatos soportados

| Formato | Ejemplo | Uso |
|---------|---------|-----|
| **Legacy LFI** | `LFI://pc/PC001` | PCs y componentes (app Android) |
| **URN Asset** | `inv:v1:asset:ABC123` | Assets (sistema nuevo) |
| **ID directo** | `PC001` | Fallback a PC |

### Estructura Legacy LFI

```
LFI://{tipo}/{id}
```

**Componentes:**
- `LFI://` → Prefijo legacy de La Ferreria Inventory
- `{tipo}` → `pc`, `component`, o `asset`
- `{id}` → ID único del documento en Firestore

### Estructura URN moderna (solo assets)

```
inv:v1:asset:{id}
```

**Componentes:**
- `inv` → Prefijo del inventario
- `v1` → Versión del formato
- `asset` → Tipo de recurso
- `{id}` → ID único del documento

### Ejemplos

```
LFI://pc/PC001
LFI://component/COMP123
inv:v1:asset:ABC123
inv:v1:asset:5f3a9b2c1d4e
```

---

## 📖 Lógica de Parsing (Kotlin/Java)

### Clase de modelo

```kotlin
data class QrPayload(
    val type: ResourceType,
    val id: String,
    val meta: Map<String, String> = emptyMap()
)

enum class ResourceType {
    PC,
    COMPONENT,
    ASSET
}
```

### Parser principal

```kotlin
object QrParser {
    
    fun parseQrPayload(text: String): QrPayload? {
        val raw = text.trim()
        
        // 1. Formato Legacy LFI: LFI://pc/PC001 (PRIORITARIO - app Android)
        if (raw.startsWith("LFI://", ignoreCase = true)) {
            try {
                val withoutScheme = raw.substring(6) // Quitar "LFI://"
                val parts = withoutScheme.split("/").filter { it.isNotEmpty() }
                
                if (parts.size >= 2) {
                    val type = when (parts[0].lowercase()) {
                        "pc" -> ResourceType.PC
                        "component" -> ResourceType.COMPONENT
                        "asset" -> ResourceType.ASSET
                        else -> return null
                    }
                    val id = parts.drop(1).joinToString("/").trim()
                    
                    return QrPayload(
                        type = type,
                        id = id,
                        meta = mapOf("src" to "lfi-legacy")
                    )
                }
            } catch (e: Exception) {
                // Formato LFI inválido, continuar con otros parsers
            }
        }
        
        // 2. Formato URN moderno: inv:v1:asset:ABC123 (solo para assets nuevos)
        if (raw.matches(Regex("^inv:v1:(pc|component|asset):.+", RegexOption.IGNORE_CASE))) {
            val parts = raw.split(":")
            if (parts.size >= 4) {
                val type = when (parts[2].lowercase()) {
                    "pc" -> ResourceType.PC
                    "component" -> ResourceType.COMPONENT
                    "asset" -> ResourceType.ASSET
                    else -> return null
                }
                val id = parts.drop(3).joinToString(":").trim()
                return QrPayload(
                    type = type,
                    id = id,
                    meta = mapOf("src" to "urn", "version" to parts[1])
                )
            }
        }
        
        // 3. Formato URL legacy: https://domain.com/assets/ID?src=qr
        if (raw.startsWith("http://", ignoreCase = true) || 
            raw.startsWith("https://", ignoreCase = true)) {
            try {
                val uri = android.net.Uri.parse(raw)
                val pathSegments = uri.pathSegments
                
                // Buscar segmento de tipo (pc, component, assets)
                val typeIndex = pathSegments.indexOfFirst { 
                    it in listOf("pc", "component", "assets") 
                }
                
                if (typeIndex >= 0 && typeIndex + 1 < pathSegments.size) {
                    val typeSegment = pathSegments[typeIndex]
                    val type = when (typeSegment) {
                        "pc" -> ResourceType.PC
                        "component" -> ResourceType.COMPONENT
                        "assets", "asset" -> ResourceType.ASSET
                        else -> return null
                    }
                    val id = pathSegments[typeIndex + 1]
                    val version = uri.getQueryParameter("v")
                    
                    return QrPayload(
                        type = type,
                        id = id,
                        meta = buildMap {
                            put("src", "url")
                            version?.let { put("v", it) }
                        }
                    )
                }
            } catch (e: Exception) {
                // Formato URL inválido, continuar con otros parsers
            }
        }
        
        // 4. Formato JSON: {"type":"pc","id":"PC001","v":1}
        if (raw.startsWith("{") && raw.endsWith("}")) {
            try {
                val json = org.json.JSONObject(raw)
                val typeStr = json.optString("type")
                val id = json.optString("id")
                
                if (typeStr.isNotEmpty() && id.isNotEmpty()) {
                    val type = when (typeStr.lowercase()) {
                        "pc" -> ResourceType.PC
                        "component" -> ResourceType.COMPONENT
                        "asset" -> ResourceType.ASSET
                        else -> return null
                    }
                    
                    return QrPayload(
                        type = type,
                        id = id,
                        meta = buildMap {
                            put("src", "json")
                            json.optString("v").takeIf { it.isNotEmpty() }?.let { put("v", it) }
                        }
                    )
                }
            } catch (e: Exception) {
                // JSON inválido, continuar
            }
        }
        
        // 5. Fallback: ID directo → asumir PC
        return if (raw.isNotEmpty()) {
            QrPayload(
                type = ResourceType.PC,
                id = raw,
                meta = mapOf("src" to "direct-id")
            )
        } else {
            null
        }
    }
    
    fun generateQrPayload(type: ResourceType, id: String): String {
        // PCs y components usan formato legacy LFI:// para compatibilidad
        // Assets usan URN moderno
        return when (type) {
            ResourceType.ASSET -> "inv:v1:asset:$id"
            ResourceType.PC -> "LFI://pc/$id"
            ResourceType.COMPONENT -> "LFI://component/$id"
        }
    }
}
```

---

## 🎯 Implementación en Android

### 1. Escanear QR con ZXing

```kotlin
// En tu Activity o Fragment
class QrScannerActivity : AppCompatActivity() {
    
    private lateinit var qrCodeScanner: IntentIntegrator
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        qrCodeScanner = IntentIntegrator(this)
        qrCodeScanner.setDesiredBarcodeFormats(IntentIntegrator.QR_CODE)
        qrCodeScanner.setPrompt("Escanea el código QR del equipo")
        qrCodeScanner.setBeepEnabled(true)
        qrCodeScanner.setBarcodeImageEnabled(true)
        qrCodeScanner.initiateScan()
    }
    
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        val result = IntentIntegrator.parseActivityResult(requestCode, resultCode, data)
        
        if (result != null && result.contents != null) {
            val qrText = result.contents
            handleQrScanned(qrText)
        } else {
            super.onActivityResult(requestCode, resultCode, data)
        }
    }
    
    private fun handleQrScanned(text: String) {
        val payload = QrParser.parseQrPayload(text)
        
        if (payload != null) {
            when (payload.type) {
                ResourceType.PC -> navigateToPc(payload.id)
                ResourceType.COMPONENT -> navigateToComponent(payload.id)
                ResourceType.ASSET -> navigateToAsset(payload.id)
            }
        } else {
            Toast.makeText(this, "Código QR no válido", Toast.LENGTH_SHORT).show()
        }
    }
    
    private fun navigateToAsset(assetId: String) {
        // Navegar a la pantalla de detalle del asset
        val intent = Intent(this, AssetDetailActivity::class.java)
        intent.putExtra("ASSET_ID", assetId)
        startActivity(intent)
    }
}
```

### 2. Generar QR desde Android

```kotlin
// Biblioteca recomendada: com.google.zxing:core:3.5.1
class QrGenerator {
    
    fun generateQrBitmap(
        type: ResourceType,
        id: String,
        label: String? = null,
        size: Int = 512
    ): Bitmap {
        // 1. Generar el texto del QR
        val qrContent = QrParser.generateQrPayload(type, id)
        
        // 2. Crear el QR usando ZXing
        val hints = hashMapOf<EncodeHintType, Any>(
            EncodeHintType.ERROR_CORRECTION to ErrorCorrectionLevel.H,
            EncodeHintType.MARGIN to 2
        )
        
        val bitMatrix = MultiFormatWriter().encode(
            qrContent,
            BarcodeFormat.QR_CODE,
            size,
            size,
            hints
        )
        
        val qrBitmap = Bitmap.createBitmap(size, size, Bitmap.Config.RGB_565)
        for (x in 0 until size) {
            for (y in 0 until size) {
                qrBitmap.setPixel(
                    x, y, 
                    if (bitMatrix[x, y]) Color.BLACK else Color.WHITE
                )
            }
        }
        
        // 3. Si hay etiqueta, añadirla al QR
        return if (label != null) {
            addLabelToQr(qrBitmap, label)
        } else {
            qrBitmap
        }
    }
    
    private fun addLabelToQr(qrBitmap: Bitmap, label: String): Bitmap {
        val qrWidth = qrBitmap.width
        val qrHeight = qrBitmap.height
        val textHeight = 80 // Altura del área de texto
        
        // Crear bitmap combinado (QR + texto)
        val combinedBitmap = Bitmap.createBitmap(
            qrWidth,
            qrHeight + textHeight,
            Bitmap.Config.RGB_565
        )
        
        val canvas = Canvas(combinedBitmap)
        
        // Fondo blanco
        canvas.drawColor(Color.WHITE)
        
        // Dibujar el QR
        canvas.drawBitmap(qrBitmap, 0f, 0f, null)
        
        // Dibujar la etiqueta
        val textPaint = Paint().apply {
            color = Color.BLACK
            textSize = 48f
            typeface = Typeface.DEFAULT_BOLD
            textAlign = Paint.Align.CENTER
        }
        
        canvas.drawText(
            label,
            (qrWidth / 2).toFloat(),
            qrHeight + (textHeight / 2).toFloat() + 16f,
            textPaint
        )
        
        return combinedBitmap
    }
    
    fun saveQrToFile(bitmap: Bitmap, fileName: String): File? {
        return try {
            val file = File(
                Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
                "QR_$fileName.png"
            )
            
            FileOutputStream(file).use { out ->
                bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
            }
            
            file
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }
}
```

---

## 🔄 Flujo de Integración Completo

### Caso de Uso: Escanear QR de Asset y mostrar detalle

```kotlin
// ViewModel
class AssetDetailViewModel(
    private val assetRepository: AssetRepository
) : ViewModel() {
    
    private val _assetState = MutableLiveData<UiState<Asset>>()
    val assetState: LiveData<UiState<Asset>> = _assetState
    
    fun loadAssetFromQr(qrText: String) {
        viewModelScope.launch {
            _assetState.value = UiState.Loading
            
            val payload = QrParser.parseQrPayload(qrText)
            
            if (payload == null) {
                _assetState.value = UiState.Error("Código QR no válido")
                return@launch
            }
            
            try {
                val asset = when (payload.type) {
                    ResourceType.ASSET -> assetRepository.getAssetById(payload.id)
                    ResourceType.PC -> assetRepository.getPcById(payload.id)
                    ResourceType.COMPONENT -> assetRepository.getComponentById(payload.id)
                }
                
                if (asset != null) {
                    _assetState.value = UiState.Success(asset)
                } else {
                    _assetState.value = UiState.Error("Recurso no encontrado: ${payload.id}")
                }
            } catch (e: Exception) {
                _assetState.value = UiState.Error("Error al cargar: ${e.message}")
            }
        }
    }
}

// Repository (ejemplo con Firestore)
class AssetRepository(private val firestore: FirebaseFirestore) {
    
    suspend fun getAssetById(assetId: String): Asset? = withContext(Dispatchers.IO) {
        try {
            val document = firestore.collection("assets")
                .document(assetId)
                .get()
                .await()
            
            document.toObject(Asset::class.java)?.copy(id = document.id)
        } catch (e: Exception) {
            null
        }
    }
    
    suspend fun getPcById(pcId: String): Asset? = withContext(Dispatchers.IO) {
        try {
            val document = firestore.collection("pcs")
                .document(pcId)
                .get()
                .await()
            
            // Convertir PC a Asset si es necesario
            document.toObject(Pc::class.java)?.toAsset()
        } catch (e: Exception) {
            null
        }
    }
}
```

---

## 📦 Dependencias Necesarias (build.gradle)

```gradle
dependencies {
    // ZXing para escanear y generar QR
    implementation 'com.google.zxing:core:3.5.1'
    implementation 'com.journeyapps:zxing-android-embedded:4.3.0'
    
    // Firebase Firestore
    implementation 'com.google.firebase:firebase-firestore-ktx:24.10.0'
    
    // Coroutines para operaciones asíncronas
    implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3'
    implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.7.3'
    
    // Lifecycle ViewModel
    implementation 'androidx.lifecycle:lifecycle-viewmodel-ktx:2.7.0'
    implementation 'androidx.lifecycle:lifecycle-livedata-ktx:2.7.0'
}
```

---

## ✅ Casos de Prueba

### Tests unitarios para el parser

```kotlin
class QrParserTest {
    
    @Test
    fun `parse Legacy LFI format for PC`() {
        val result = QrParser.parseQrPayload("LFI://pc/PC001")
        
        assertNotNull(result)
        assertEquals(ResourceType.PC, result?.type)
        assertEquals("PC001", result?.id)
        assertEquals("lfi-legacy", result?.meta?.get("src"))
    }
    
    @Test
    fun `parse Legacy LFI format for asset`() {
        val result = QrParser.parseQrPayload("LFI://asset/ABC123")
        
        assertNotNull(result)
        assertEquals(ResourceType.ASSET, result?.type)
        assertEquals("ABC123", result?.id)
        assertEquals("lfi-legacy", result?.meta?.get("src"))
    }
    
    @Test
    fun `parse URN format for asset`() {
        val result = QrParser.parseQrPayload("inv:v1:asset:ABC123")
        
        assertNotNull(result)
        assertEquals(ResourceType.ASSET, result?.type)
        assertEquals("ABC123", result?.id)
        assertEquals("urn", result?.meta?.get("src"))
    }
    
    @Test
    fun `generate Legacy LFI payload for PC`() {
        val payload = QrParser.generateQrPayload(ResourceType.PC, "PC001")
        assertEquals("LFI://pc/PC001", payload)
    }
    
    @Test
    fun `generate URN payload for asset`() {
        val payload = QrParser.generateQrPayload(ResourceType.ASSET, "ABC123")
        assertEquals("inv:v1:asset:ABC123", payload)
    }
    
    @Test
    fun `parse legacy URL format`() {
        val result = QrParser.parseQrPayload(
            "https://laferreria-inventari.web.app/assets/ABC123?src=qr&v=1"
        )
        
        assertNotNull(result)
        assertEquals(ResourceType.ASSET, result?.type)
        assertEquals("ABC123", result?.id)
        assertEquals("url", result?.meta?.get("src"))
        assertEquals("1", result?.meta?.get("v"))
    }
    
    @Test
    fun `parse JSON format`() {
        val json = """{"type":"asset","id":"ABC123","v":"2"}"""
        val result = QrParser.parseQrPayload(json)
        
        assertNotNull(result)
        assertEquals(ResourceType.ASSET, result?.type)
        assertEquals("ABC123", result?.id)
    }
    
    @Test
    fun `fallback to PC for direct ID`() {
        val result = QrParser.parseQrPayload("DIRECT_ID_001")
        
        assertNotNull(result)
        assertEquals(ResourceType.PC, result?.type)
        assertEquals("DIRECT_ID_001", result?.id)
        assertEquals("direct-id", result?.meta?.get("src"))
    }
}
```

---

## 🔄 Compatibilidad entre Web y Android

### Generación desde Web → Escaneo en Android

| Recurso | Web genera | Android parsea | ✅ Compatible |
|---------|------------|----------------|---------------|
| PC | `LFI://pc/PC001` | ✓ PcDetailFragment | ✅ Sí |
| Component | `LFI://component/COMP123` | ✓ ComponentFragment | ✅ Sí |
| Asset | `inv:v1:asset:ABC123` | ✓ AssetDetailFragment | ✅ Sí |

### Generación desde Android → Escaneo en Web

| Recurso | Android genera | Web parsea | ✅ Compatible |
|---------|----------------|------------|---------------|
| PC | `LFI://pc/PC001` | ✓ Navega a /pcs/PC001 | ✅ Sí |
| Asset | `inv:v1:asset:ABC123` | ✓ Navega a /assets/ABC123 | ✅ Sí |

---

## 🎨 UI de Ejemplo (Jetpack Compose)

```kotlin
@Composable
fun QrScannerScreen(
    onQrScanned: (String) -> Unit,
    onNavigateBack: () -> Unit
) {
    var hasPermission by remember { 
        mutableStateOf(
            ContextCompat.checkSelfPermission(
                LocalContext.current,
                Manifest.permission.CAMERA
            ) == PackageManager.PERMISSION_GRANTED
        )
    }
    
    if (hasPermission) {
        AndroidView(
            factory = { context ->
                CompoundBarcodeView(context).apply {
                    decodeContinuous { result ->
                        result.text?.let { qrText ->
                            onQrScanned(qrText)
                        }
                    }
                    resume()
                }
            },
            modifier = Modifier.fillMaxSize()
        )
    } else {
        RequestCameraPermission { granted ->
            hasPermission = granted
        }
    }
}

@Composable
fun AssetDetailFromQr(qrText: String) {
    val viewModel: AssetDetailViewModel = viewModel()
    val assetState by viewModel.assetState.observeAsState()
    
    LaunchedEffect(qrText) {
        viewModel.loadAssetFromQr(qrText)
    }
    
    when (val state = assetState) {
        is UiState.Loading -> {
            CircularProgressIndicator()
        }
        is UiState.Success -> {
            AssetDetailContent(asset = state.data)
        }
        is UiState.Error -> {
            ErrorMessage(message = state.message)
        }
        else -> {}
    }
}
```

---

## 📋 Resumen de Integración

1. **Parsing**: Usar `QrParser.parseQrPayload(scannedText)` para extraer tipo e ID
2. **Validación**: Verificar que el payload no sea null
3. **Navegación**: Según el tipo (PC/Component/Asset), navegar a la pantalla correspondiente
4. **Firestore**: Consultar el documento usando el ID extraído
5. **UI**: Mostrar la información del recurso

### Formatos QR soportados (ordenados por prioridad)

| Formato | Ejemplo | Destino | Origen |
|---------|---------|---------|--------|
| **Legacy LFI (PC)** | `LFI://pc/PC001` | PcDetailFragment | App Android existente |
| **Legacy LFI (Asset)** | `LFI://asset/ABC123` | AssetDetailFragment | Web adaptada |
| **URN Asset** | `inv:v1:asset:ABC123` | AssetDetailFragment | Web moderna |
| **ID directo** | `PC001` | PcDetailFragment | Fallback |

### Ventajas del sistema

✅ **Compatibilidad**: Web genera QR que la app Android ya entiende (`LFI://`)  
✅ **Sin URLs**: No depende del dominio web  
✅ **Sin Storage**: No requiere Firebase Storage  
✅ **Versionado**: URN moderno para assets permite evolución futura  
✅ **Retrocompatibilidad**: Soporta todos los formatos legacy  
✅ **Simple**: Texto corto = QR más pequeño y legible  
✅ **Multiplataforma**: Web y Android usan el mismo esquema  

---

## 🔗 Referencias

- **ZXing Android**: https://github.com/journeyapps/zxing-android-embedded
- **Firebase Firestore**: https://firebase.google.com/docs/firestore
- **Formato URN**: https://en.wikipedia.org/wiki/Uniform_Resource_Name
