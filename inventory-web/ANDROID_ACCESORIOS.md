# Accessoris a Android — Guia d'implementació

Regla clau: la creació d'accessoris es realitza únicament des de la web. A Android, l'app només ha de llistar, seleccionar i assignar o desassignar accessoris a un PC.

---

## Model de dades (Firestore → Kotlin)

```kotlin
data class Accessory(
    val id: String = "",
    val type: String = "accessory_generic", // cable|adapter|converter|charger|accessory_generic
    val name: String = "",
    val serialNumber: String? = null,
    val status: String = "spare",           // active|spare|broken|lost
    val pcId: String? = null,                // null cuando está libre
    val specs: Map<String, String> = emptyMap(),
    val price: Double? = null,
    val vendor: String? = null
    // Si los necesitas: purchaseDate, installDate, removalDate, warrantyUntil, createdAt, updatedAt
)
```

Notes de negoci:
- Cada documento en `accessories` representa UNA unidad física (la web ya desglosa por unidad, estableciendo `quantity = 1`).
- Accesorio disponible = `status == "spare"` y `pcId == null`.
- No asignar accesorios con `status` en `["broken", "lost"]`.

---

## Consultes típiques

```kotlin
val db = Firebase.firestore

// 1) Accesorios asignados a un PC (operativos)
fun accessoriesForPc(
    pcId: String,
    onResult: (List<Accessory>) -> Unit,
    onError: (Exception) -> Unit
) {
    db.collection("accessories")
        .whereEqualTo("pcId", pcId)
        .whereEqualTo("status", "active")
        .get()
        .addOnSuccessListener { snap ->
            onResult(snap.documents.map { it.toObject(Accessory::class.java)!!.copy(id = it.id) })
        }
        .addOnFailureListener(onError)
}

// 2) Accesorios disponibles (stock)
fun availableAccessories(
    onResult: (List<Accessory>) -> Unit,
    onError: (Exception) -> Unit
) {
    db.collection("accessories")
        .whereEqualTo("pcId", null)     // Firestore admite igualdad con null
        .whereEqualTo("status", "spare")
        .get()
        .addOnSuccessListener { snap ->
            onResult(snap.documents.map { it.toObject(Accessory::class.java)!!.copy(id = it.id) })
        }
        .addOnFailureListener(onError)
}
```

Consell UI: agrupa en memoria por `name` para mostrar títulos tipo “Cable HDMI (x3)”.

Índices: para `pcId + status` Firestore puede requerir índice compuesto; el proyecto web ya lo usa. Si aparece un error con enlace, créalo.

---

## Assignar accessori a un PC (transacción)

Evita condiciones de carrera validando que el accesorio siga libre en el momento de asignar.

```kotlin
fun assignAccessoryToPc(
    accessoryId: String,
    pcId: String,
    onDone: (Boolean) -> Unit
) {
    val accRef = db.collection("accessories").document(accessoryId)
    db.runTransaction { tx ->
        val snap = tx.get(accRef)
        val status = snap.getString("status") ?: "spare"
        val currentPc = snap.getString("pcId")

        // Debe estar libre y utilizable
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

---

## Desassignar accessori (volver a repuesto)

Misma semántica que la web: `pcId = null`, `status = "spare"`, fijar `removalDate` y actualizar `updatedAt`.

```kotlin
fun unassignAccessory(
    accessoryId: String,
    onDone: (Boolean) -> Unit
) {
    val accRef = db.collection("accessories").document(accessoryId)
    db.runTransaction { tx ->
        val snap = tx.get(accRef)
        val currentPc = snap.getString("pcId")
        val status = snap.getString("status") ?: "active"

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

---

## Rols i UI

- Lectura: cualquier usuario autenticado.
- Asignar/desasignar: habilitar solo para `admin`, `teacher` e `intern`.
- Crear/eliminar accesorios: NO mostrar en Android (política del proyecto: creación solo desde la web).

---

## Errors i casos límite

- Concurrencia: usar transacciones; si falla, mostrar “Este accesorio ya fue asignado”.
- Estados inválidos: bloquear asignación si `status` ∈ {`broken`, `lost`}.
- Offline: habilitar persistencia offline; deshabilitar botones o encolar operaciones con feedback.
- Datos legacy: si aparece `spare` con `pcId` no nulo, prioriza `status` y no lo muestres como disponible (o filtra en cliente).
- Índices: `pcId + status` puede requerir índice compuesto (seguir el enlace que ofrece Firestore si lo pide).

---

## Notes de consistència con la web

- La web crea N documentos cuando se indica una cantidad N; cada doc representa **1 unidad** (`quantity = 1`).
- Desasignar en web pasa el accesorio a `spare`, pone `pcId = null` y fija `removalDate`.
- Si implementas logs en Android para paridad con web, registra tipos como `ACCESSORY_EDIT` o `ACCESSORY_REMOVE` tras asignar/desasignar (incluye `performedBy`, `pcId` y `serverTimestamp()`).
