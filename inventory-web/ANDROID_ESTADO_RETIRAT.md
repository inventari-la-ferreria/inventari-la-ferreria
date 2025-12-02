# Documentación: Nuevo Estado "RETIRED" (Retirat) para PCs

## 📋 Resumen
Se ha añadido un nuevo estado `retired` para los PCs en el sistema de inventario. Este estado indica que un PC ha sido retirado del servicio activo.

---

## 🔧 Cambios en la Base de Datos (Firestore)

### Colección: `pcs`

#### Campo: `status`
**Tipo**: `string`  
**Valores permitidos**:
- `"ok"` - PC funcionando correctamente
- `"maintenance"` - PC en mantenimiento
- `"down"` - PC averiado/fuera de servicio
- `"retired"` ⭐ **NUEVO** - PC retirado

#### Ejemplo de documento:
```json
{
  "id": "abc123",
  "tag": "PC-001",
  "status": "retired",
  "location": "Almacén",
  "owner": "Gerard",
  "specs": {
    "cpu": "Intel Core i5",
    "ram": "8GB",
    "storage": "256GB SSD",
    "os": "Windows 10",
    "model": "HP EliteDesk"
  },
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2025-11-12T15:30:00Z"
}
```

---

## 🎨 Representación Visual

### Colores sugeridos para Android:
```kotlin
// Definir en colors.xml o theme
val colorOk = Color(0xFF4CAF50)        // Verde
val colorMaintenance = Color(0xFFFF9800) // Naranja
val colorDown = Color(0xFFF44336)      // Rojo
val colorRetired = Color(0xFF757575)   // Gris
```

### Etiquetas de texto (strings.xml):
```xml
<resources>
    <string name="status_ok">Correcte</string>
    <string name="status_maintenance">Manteniment</string>
    <string name="status_down">Avariat</string>
    <string name="status_retired">Retirat</string> <!-- NUEVO -->
</resources>
```

### Iconos sugeridos (Material Icons):
- **OK**: `Icons.Filled.CheckCircle`
- **Maintenance**: `Icons.Filled.Warning`
- **Down**: `Icons.Filled.Error`
- **Retired**: `Icons.Filled.Archive` ⭐ **NUEVO**

---

## 📊 Estadísticas

### Modelo de datos (Kotlin):
```kotlin
data class PcStats(
    val total: Int,
    val ok: Int,
    val maintenance: Int,
    val down: Int,
    val retired: Int  // ⭐ NUEVO CAMPO
)
```

### Query Firestore (actualizado):
```kotlin
suspend fun getStats(): PcStats {
    val pcs = db.collection("pcs").get().await()
    
    return PcStats(
        total = pcs.size(),
        ok = pcs.count { it.getString("status") == "ok" },
        maintenance = pcs.count { it.getString("status") == "maintenance" },
        down = pcs.count { it.getString("status") == "down" },
        retired = pcs.count { it.getString("status") == "retired" }  // ⭐ NUEVO
    )
}
```

---

## 🔐 Reglas de Firestore (NO cambios necesarios)

Las reglas actuales de Firestore **NO necesitan actualización** porque validan el campo `status` dinámicamente. El nuevo valor `"retired"` ya está permitido.

Sin embargo, si tienes validación en el lado de Android, actualiza:

```kotlin
enum class PcStatus {
    OK,
    MAINTENANCE,
    DOWN,
    RETIRED;  // ⭐ NUEVO

    companion object {
        fun fromString(value: String): PcStatus {
            return when (value.lowercase()) {
                "ok" -> OK
                "maintenance" -> MAINTENANCE
                "down" -> DOWN
                "retired" -> RETIRED  // ⭐ NUEVO
                else -> throw IllegalArgumentException("Unknown status: $value")
            }
        }
    }

    fun toFirestore(): String {
        return name.lowercase()
    }
}
```

---

## 🔄 Migración de Datos

**No se requiere migración de datos existentes.** Los PCs actuales mantendrán sus estados (`ok`, `maintenance`, `down`).

El nuevo estado `retired` solo se aplicará cuando:
1. Un admin/teacher edite un PC y seleccione "Retirat"
2. Se cree un nuevo PC directamente con estado "retired"

---

## 📱 Actualización en la App Android

### 1. Actualizar modelo de datos
```kotlin
// PcModel.kt
data class Pc(
    val id: String = "",
    val tag: String = "",
    val status: PcStatus = PcStatus.OK,
    val location: String = "",
    val owner: String = "",
    val specs: PcSpecs,
    val createdAt: Timestamp? = null,
    val updatedAt: Timestamp? = null
)

enum class PcStatus {
    OK,
    MAINTENANCE,
    DOWN,
    RETIRED  // ⭐ AÑADIR
}
```

### 2. Actualizar UI de selector de estado
```kotlin
// En tu Composable de formulario de PC
@Composable
fun StatusDropdown(
    selectedStatus: PcStatus,
    onStatusSelected: (PcStatus) -> Unit
) {
    val statuses = listOf(
        PcStatus.OK to "Correcte",
        PcStatus.MAINTENANCE to "Manteniment",
        PcStatus.DOWN to "Avariat",
        PcStatus.RETIRED to "Retirat"  // ⭐ AÑADIR
    )
    
    ExposedDropdownMenuBox(
        expanded = expanded,
        onExpandedChange = { expanded = !expanded }
    ) {
        statuses.forEach { (status, label) ->
            DropdownMenuItem(
                text = { Text(label) },
                onClick = { 
                    onStatusSelected(status)
                    expanded = false
                }
            )
        }
    }
}
```

### 3. Actualizar chips de estado
```kotlin
@Composable
fun StatusChip(status: PcStatus) {
    val (color, icon, text) = when (status) {
        PcStatus.OK -> Triple(Color(0xFF4CAF50), Icons.Filled.CheckCircle, "Correcte")
        PcStatus.MAINTENANCE -> Triple(Color(0xFFFF9800), Icons.Filled.Warning, "Manteniment")
        PcStatus.DOWN -> Triple(Color(0xFFF44336), Icons.Filled.Error, "Avariat")
        PcStatus.RETIRED -> Triple(Color(0xFF757575), Icons.Filled.Archive, "Retirat")  // ⭐ AÑADIR
    }
    
    AssistChip(
        onClick = { },
        label = { Text(text) },
        leadingIcon = { Icon(icon, contentDescription = null) },
        colors = AssistChipDefaults.assistChipColors(
            containerColor = color.copy(alpha = 0.1f),
            labelColor = color
        )
    )
}
```

### 4. Actualizar tarjetas de estadísticas
```kotlin
@Composable
fun StatsCards(stats: PcStats) {
    LazyRow(
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            StatCard(
                title = "Total",
                value = stats.total,
                icon = Icons.Filled.Computer,
                color = Color(0xFF1565C0)
            )
        }
        item {
            StatCard(
                title = "Funcionant",
                value = stats.ok,
                icon = Icons.Filled.CheckCircle,
                color = Color(0xFF2E7D32)
            )
        }
        item {
            StatCard(
                title = "En Manteniment",
                value = stats.maintenance,
                icon = Icons.Filled.Warning,
                color = Color(0xFFED6C02)
            )
        }
        item {
            StatCard(
                title = "Fora de Servei",
                value = stats.down,
                icon = Icons.Filled.Error,
                color = Color(0xFFD32F2F)
            )
        }
        item {  // ⭐ NUEVO
            StatCard(
                title = "Retirats",
                value = stats.retired,
                icon = Icons.Filled.Archive,
                color = Color(0xFF757575)
            )
        }
    }
}
```

---

## ✅ Testing

### Casos de prueba:
1. ✅ Crear un PC nuevo con estado "Retirat"
2. ✅ Editar un PC existente y cambiar su estado a "Retirat"
3. ✅ Verificar que las estadísticas reflejen los PCs retirados
4. ✅ Filtrar PCs por estado "Retirat"
5. ✅ Verificar que el color gris se muestra correctamente
6. ✅ Verificar sincronización con la web

---

## 🔄 Compatibilidad

- ✅ **Compatible con versiones anteriores**: Sí
- ✅ **Requiere actualización de base de datos**: No
- ✅ **Requiere actualización de reglas**: No
- ⚠️ **Requiere actualización de app Android**: Sí (para mostrar correctamente)

---

## 📞 Soporte

Si tienes dudas sobre la implementación, contacta al equipo de desarrollo web.

**Fecha de implementación web**: 12 de noviembre de 2025  
**Versión web**: 1.5.0  
**Estado**: ✅ Desplegado en producción

---

## 🌐 URL de producción
https://laferreria-inventari.web.app
