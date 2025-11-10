# Guía de Base de Datos - Sistema de Dispositivos

## 📚 Índice
1. [Estructura de la Base de Datos](#estructura-de-la-base-de-datos)
2. [Tipos de Dispositivos](#tipos-de-dispositivos)
3. [Formularios de Creación](#formularios-de-creación)
4. [Sistema de Incidencias](#sistema-de-incidencias)

---

## 🗄️ Estructura de la Base de Datos

### Colecciones en Firestore

El sistema utiliza **3 colecciones principales**:

```
firestore/
├── assets/                          # Dispositivos
│   └── {assetId}/
│       └── (documento Asset)
│
├── asset_incidents/                 # Incidencias de dispositivos
│   └── {incidentId}/
│       ├── (documento AssetIncident)
│       └── comments/                # Subcolección de comentarios
│           └── {commentId}/
│
└── actions_log_assets/              # Registro de acciones (auditoría)
    └── {logId}/
        └── (documento AssetActionLog)
```

---

## 📦 Colección: `assets`

### Estructura del Documento

```javascript
{
  // === IDENTIFICACIÓN ===
  id: "auto-generado",              // ID del documento (Firestore)
  saceId: "212334231",               // ⭐ ÚNICO - Identificador SACE
  deviceType: "MONITOR",             // Tipo de dispositivo
  
  // === INFORMACIÓN BÁSICA ===
  brand: "HP",                       // Marca
  model: "EliteDisplay E243",        // Modelo
  serialNumber: "CN123456789",       // Número de serie del fabricante
  
  // === UBICACIÓN ===
  room: "A14",                       // Aula/Sala
  building: "Edifici Principal",     // Edificio (opcional)
  owner: "uid_del_responsable",      // UID del responsable
  
  // === ESTADO ===
  status: "OK",                      // "OK" | "ISSUE" | "MAINTENANCE" | "RETIRED"
  tags: ["pissarra", "multimedia"],  // Etiquetas libres (array)
  notes: "Monitor de la pizarra",    // Notas adicionales
  
  // === ESPECIFICACIONES (según deviceType) ===
  specs: {
    // Ver sección "Especificaciones por Tipo"
  },
  
  // === CONFIGURACIÓN DE RED (opcional) ===
  network: {
    ip: "192.168.1.100",
    mac: "00:1A:2B:3C:4D:5E",
    hostname: "monitor-a14",
    vlan: "10",
    subnet: "255.255.255.0",
    gateway: "192.168.1.1",
    dns: ["8.8.8.8", "8.8.4.4"]
  },
  
  // === CONTADORES ===
  openIncidentsCount: 2,             // Número de incidencias abiertas
  
  // === QR (opcional) ===
  qrPath: "qr_codes/asset_xyz.png",  // Ruta en Firebase Storage
  
  // === TRAZABILIDAD ===
  createdAt: Timestamp,              // Fecha de creación
  updatedAt: Timestamp,              // Última actualización
  createdBy: "uid_creador",          // UID del creador
  updatedBy: "uid_editor"            // UID del último editor
}
```

### Estados Posibles (status)

| Estado | Valor | Descripción | Color UI |
|--------|-------|-------------|----------|
| Correcto | `OK` | Funcionando correctamente | 🟢 Verde |
| Con problema | `ISSUE` | Requiere atención técnica | 🔴 Rojo |
| Mantenimiento | `MAINTENANCE` | En mantenimiento programado | 🟡 Amarillo |
| Retirado | `RETIRED` | Fuera de servicio | ⚫ Gris |

---

## 🖥️ Tipos de Dispositivos

### Lista de DeviceTypes

El sistema soporta **9 tipos de dispositivos**:

| DeviceType | Nombre | Icono | Descripción |
|------------|--------|-------|-------------|
| `PC` | Ordenador | 💻 | Ordenador de sobremesa o portátil |
| `MONITOR` | Monitor | 🖥️ | Pantallas y monitores |
| `ROUTER` | Router | 🌐 | Router de red |
| `SWITCH` | Switch | 🔌 | Conmutador de red |
| `PRINTER` | Impresora | 🖨️ | Impresoras y multifunciones |
| `PROJECTOR` | Proyector | 📽️ | Proyectores |
| `AP` | Punto de Accés | 📡 | Puntos de acceso WiFi |
| `NAS` | NAS | 💾 | Almacenamiento en red |
| `OTHER` | Otros | 📦 | Otros dispositivos |

---

## 📝 Formularios de Creación

### Campos Comunes (Todos los Dispositivos)

Estos campos son **obligatorios** para todos los tipos:

```typescript
{
  saceId: string,        // ⭐ OBLIGATORIO - Debe ser único
  deviceType: string,    // ⭐ OBLIGATORIO - Seleccionar de la lista
  status: string,        // ⭐ OBLIGATORIO - Por defecto "OK"
  brand?: string,        // OPCIONAL - Marca
  model?: string,        // OPCIONAL - Modelo
  serialNumber?: string, // OPCIONAL - Número de serie
  room?: string,         // OPCIONAL - Aula/Ubicación
  building?: string,     // OPCIONAL - Edificio
  tags?: string[],       // OPCIONAL - Etiquetas
  notes?: string         // OPCIONAL - Notas
}
```

### Configuración de Red (Opcional para todos)

```typescript
network: {
  ip?: string,          // Dirección IP
  mac?: string,         // Dirección MAC
  hostname?: string,    // Nombre del host
  vlan?: string,        // VLAN
  subnet?: string,      // Subred
  gateway?: string,     // Puerta de enlace
  dns?: string[]        // Servidores DNS
}
```

---

## 1️⃣ Formulario: PC (Ordenador)

### Especificaciones (specs)

```typescript
specs: {
  cpu: string,          // ⭐ OBLIGATORIO - Procesador
  ram: string,          // ⭐ OBLIGATORIO - Memoria RAM
  storage: string,      // ⭐ OBLIGATORIO - Almacenamiento
  gpu?: string,         // OPCIONAL - Tarjeta gráfica
  os: string,           // ⭐ OBLIGATORIO - Sistema operativo
  model: string         // ⭐ OBLIGATORIO - Modelo del PC
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear PC                                │
├─────────────────────────────────────────┤
│ SACE ID: *                              │
│ [212334231____________]                 │
│                                         │
│ Marca:                                  │
│ [HP____________________]                │
│                                         │
│ Modelo:                                 │
│ [EliteDesk 800 G5______]                │
│                                         │
│ Número de serie:                        │
│ [SN123456789___________]                │
│                                         │
│ Ubicación (aula):                       │
│ [A14___________________]                │
│                                         │
│ Estado: *                               │
│ ● OK  ○ ISSUE  ○ MAINTENANCE  ○ RETIRED│
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Procesador (CPU): *                     │
│ [Intel Core i5-10400___]                │
│                                         │
│ RAM: *                                  │
│ [16GB DDR4_____________]                │
│                                         │
│ Almacenamiento: *                       │
│ [512GB SSD_____________]                │
│                                         │
│ Tarjeta gráfica:                        │
│ [Intel UHD Graphics 630_]               │
│                                         │
│ Sistema operativo: *                    │
│ [Windows 11 Pro________]                │
│                                         │
│ [Cancelar]               [Crear PC]     │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334231",
  "deviceType": "PC",
  "brand": "HP",
  "model": "EliteDesk 800 G5",
  "serialNumber": "SN123456789",
  "room": "A14",
  "status": "OK",
  "specs": {
    "cpu": "Intel Core i5-10400",
    "ram": "16GB DDR4",
    "storage": "512GB SSD",
    "gpu": "Intel UHD Graphics 630",
    "os": "Windows 11 Pro",
    "model": "EliteDesk 800 G5"
  }
}
```

---

## 2️⃣ Formulario: MONITOR

### Especificaciones (specs)

```typescript
specs: {
  sizeInches: number,      // ⭐ OBLIGATORIO - Tamaño en pulgadas
  resolution: string,      // ⭐ OBLIGATORIO - Resolución
  inputs: string[],        // ⭐ OBLIGATORIO - Entradas (HDMI, VGA...)
  refreshRate?: number,    // OPCIONAL - Tasa de refresco (Hz)
  panelType?: string,      // OPCIONAL - Tipo de panel (IPS, TN, VA)
  linkedPcId?: string      // OPCIONAL - ID del PC vinculado
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear Monitor                           │
├─────────────────────────────────────────┤
│ SACE ID: * [212334232_______]           │
│ Marca: [HP___________________]          │
│ Modelo: [EliteDisplay E243___]          │
│ Ubicación: [A14______________]          │
│ Estado: ● OK                            │
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Tamaño (pulgadas): *                    │
│ [24_____]                               │
│                                         │
│ Resolución: *                           │
│ [1920x1080_____________]                │
│                                         │
│ Entradas: * (una por línea)            │
│ ┌─────────────────────┐                │
│ │ HDMI                │                │
│ │ DisplayPort         │                │
│ │ VGA                 │                │
│ └─────────────────────┘                │
│                                         │
│ Tasa de refresco (Hz):                  │
│ [60_____]                               │
│                                         │
│ Tipo de panel:                          │
│ [IPS____________________]               │
│                                         │
│ PC vinculado:                           │
│ [Seleccionar PC...      ▼]              │
│                                         │
│ [Cancelar]            [Crear Monitor]   │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334232",
  "deviceType": "MONITOR",
  "brand": "HP",
  "model": "EliteDisplay E243",
  "room": "A14",
  "status": "OK",
  "specs": {
    "sizeInches": 24,
    "resolution": "1920x1080",
    "inputs": ["HDMI", "DisplayPort", "VGA"],
    "refreshRate": 60,
    "panelType": "IPS",
    "linkedPcId": "pc_id_123"
  }
}
```

---

## 3️⃣ Formulario: ROUTER

### Especificaciones (specs)

```typescript
specs: {
  ports: number,         // ⭐ OBLIGATORIO - Número de puertos
  vlan: boolean,         // ⭐ OBLIGATORIO - Soporta VLAN
  managed: boolean,      // ⭐ OBLIGATORIO - Es gestionable
  firmware?: string,     // OPCIONAL - Versión del firmware
  maxSpeed?: string      // OPCIONAL - Velocidad máxima
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear Router                            │
├─────────────────────────────────────────┤
│ SACE ID: * [212334233_______]           │
│ Marca: [Cisco________________]          │
│ Modelo: [RV340_______________]          │
│ Ubicación: [Sala de Servidors]          │
│ Estado: ● OK                            │
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Número de puertos: *                    │
│ [4______]                               │
│                                         │
│ Soporta VLAN: *                         │
│ ● Sí  ○ No                              │
│                                         │
│ Es gestionable: *                       │
│ ● Sí  ○ No                              │
│                                         │
│ Firmware:                               │
│ [v1.0.03.24____________]                │
│                                         │
│ Velocidad máxima:                       │
│ [1Gbps_________________]                │
│                                         │
│ === RED (Opcional) ===                  │
│ IP: [192.168.1.1_______]                │
│ MAC: [00:1A:2B:3C:4D:5E]                │
│ Hostname: [router-principal]            │
│                                         │
│ [Cancelar]            [Crear Router]    │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334233",
  "deviceType": "ROUTER",
  "brand": "Cisco",
  "model": "RV340",
  "room": "Sala de Servidors",
  "status": "OK",
  "specs": {
    "ports": 4,
    "vlan": true,
    "managed": true,
    "firmware": "v1.0.03.24",
    "maxSpeed": "1Gbps"
  },
  "network": {
    "ip": "192.168.1.1",
    "mac": "00:1A:2B:3C:4D:5E",
    "hostname": "router-principal"
  }
}
```

---

## 4️⃣ Formulario: SWITCH

### Especificaciones (specs)

```typescript
specs: {
  ports: number,         // ⭐ OBLIGATORIO - Número de puertos
  vlan: boolean,         // ⭐ OBLIGATORIO - Soporta VLAN
  managed: boolean,      // ⭐ OBLIGATORIO - Es gestionable
  poe?: boolean,         // OPCIONAL - Soporta PoE
  firmware?: string,     // OPCIONAL - Versión del firmware
  maxSpeed?: string      // OPCIONAL - Velocidad máxima
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear Switch                            │
├─────────────────────────────────────────┤
│ SACE ID: * [212334234_______]           │
│ Marca: [Cisco________________]          │
│ Modelo: [SG350-28____________]          │
│ Ubicación: [Aula______________]         │
│ Estado: ● OK                            │
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Número de puertos: *                    │
│ [28_____]                               │
│                                         │
│ Soporta VLAN: *                         │
│ ● Sí  ○ No                              │
│                                         │
│ Es gestionable: *                       │
│ ● Sí  ○ No                              │
│                                         │
│ Soporta PoE (Power over Ethernet):      │
│ ● Sí  ○ No                              │
│                                         │
│ Firmware:                               │
│ [2.4.1.2_______________]                │
│                                         │
│ Velocidad máxima:                       │
│ [1Gbps_________________]                │
│                                         │
│ [Cancelar]            [Crear Switch]    │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334234",
  "deviceType": "SWITCH",
  "brand": "Cisco",
  "model": "SG350-28",
  "room": "Aula",
  "status": "OK",
  "specs": {
    "ports": 28,
    "vlan": true,
    "managed": true,
    "poe": true,
    "firmware": "2.4.1.2",
    "maxSpeed": "1Gbps"
  }
}
```

---

## 5️⃣ Formulario: PRINTER (Impresora)

### Especificaciones (specs)

```typescript
specs: {
  technology: string,    // ⭐ OBLIGATORIO - Tecnología (láser, tinta...)
  color: boolean,        // ⭐ OBLIGATORIO - Soporta color
  counter?: number,      // OPCIONAL - Contador de páginas
  toner?: string,        // OPCIONAL - Modelo de tóner
  scanner?: boolean      // OPCIONAL - Tiene escáner
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear Impresora                         │
├─────────────────────────────────────────┤
│ SACE ID: * [212334235_______]           │
│ Marca: [HP___________________]          │
│ Modelo: [LaserJet Pro M404n_]           │
│ Ubicación: [Sala de Professors]         │
│ Estado: ● OK                            │
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Tecnología: *                           │
│ ○ Láser  ○ Inyección de tinta           │
│                                         │
│ Soporta color: *                        │
│ ○ Sí  ● No (blanco y negro)             │
│                                         │
│ Contador de páginas:                    │
│ [15234__]                               │
│                                         │
│ Modelo de tóner:                        │
│ [CF259A (HP 59A)_______]                │
│                                         │
│ Tiene escáner integrado:                │
│ ○ Sí  ● No                              │
│                                         │
│ === RED (Opcional) ===                  │
│ IP: [192.168.1.50______]                │
│ MAC: [00:11:22:33:44:55]                │
│                                         │
│ [Cancelar]          [Crear Impresora]   │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334235",
  "deviceType": "PRINTER",
  "brand": "HP",
  "model": "LaserJet Pro M404n",
  "room": "Sala de Professors",
  "status": "OK",
  "specs": {
    "technology": "Láser",
    "color": false,
    "counter": 15234,
    "toner": "CF259A (HP 59A)",
    "scanner": false
  },
  "network": {
    "ip": "192.168.1.50",
    "mac": "00:11:22:33:44:55"
  }
}
```

---

## 6️⃣ Formulario: PROJECTOR (Proyector)

### Especificaciones (specs)

```typescript
specs: {
  brightness: number,      // ⭐ OBLIGATORIO - Brillo en lúmenes
  resolution: string,      // ⭐ OBLIGATORIO - Resolución
  lampHours?: number,      // OPCIONAL - Horas de lámpara usadas
  lampMaxHours?: number,   // OPCIONAL - Horas máximas de lámpara
  inputs: string[]         // ⭐ OBLIGATORIO - Entradas disponibles
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear Proyector                         │
├─────────────────────────────────────────┤
│ SACE ID: * [212334236_______]           │
│ Marca: [Epson________________]          │
│ Modelo: [EB-X06______________]          │
│ Ubicación: [A15______________]          │
│ Estado: ● OK                            │
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Brillo (lúmenes): *                     │
│ [3600___]                               │
│                                         │
│ Resolución: *                           │
│ [1024x768______________]                │
│                                         │
│ Entradas: * (una por línea)            │
│ ┌─────────────────────┐                │
│ │ HDMI                │                │
│ │ VGA                 │                │
│ │ USB                 │                │
│ └─────────────────────┘                │
│                                         │
│ Horas de lámpara usadas:                │
│ [1250___]                               │
│                                         │
│ Horas máximas de lámpara:               │
│ [6000___]                               │
│                                         │
│ [Cancelar]          [Crear Proyector]   │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334236",
  "deviceType": "PROJECTOR",
  "brand": "Epson",
  "model": "EB-X06",
  "room": "A15",
  "status": "OK",
  "specs": {
    "brightness": 3600,
    "resolution": "1024x768",
    "inputs": ["HDMI", "VGA", "USB"],
    "lampHours": 1250,
    "lampMaxHours": 6000
  }
}
```

---

## 7️⃣ Formulario: AP (Punto de Acceso WiFi)

### Especificaciones (specs)

```typescript
specs: {
  standard: string,      // ⭐ OBLIGATORIO - Estándar WiFi
  bands: string[],       // ⭐ OBLIGATORIO - Bandas soportadas
  maxDevices?: number,   // OPCIONAL - Dispositivos máximos
  poe: boolean,          // ⭐ OBLIGATORIO - Requiere PoE
  firmware?: string      // OPCIONAL - Versión del firmware
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear Punto de Acceso WiFi              │
├─────────────────────────────────────────┤
│ SACE ID: * [212334237_______]           │
│ Marca: [Ubiquiti_____________]          │
│ Modelo: [UniFi AP AC Pro____]           │
│ Ubicación: [Passadís principal]         │
│ Estado: ● OK                            │
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Estándar WiFi: *                        │
│ [802.11ac______________]                │
│                                         │
│ Bandas: * (marcar las que soporta)      │
│ ☑ 2.4GHz                                │
│ ☑ 5GHz                                  │
│ ☐ 6GHz                                  │
│                                         │
│ Dispositivos máximos:                   │
│ [50_____]                               │
│                                         │
│ Requiere PoE: *                         │
│ ● Sí  ○ No                              │
│                                         │
│ Firmware:                               │
│ [4.3.21.11402__________]                │
│                                         │
│ === RED (Opcional) ===                  │
│ IP: [192.168.1.20______]                │
│ MAC: [AA:BB:CC:DD:EE:FF]                │
│ Hostname: [ap-passadis_____]            │
│                                         │
│ [Cancelar]                 [Crear AP]   │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334237",
  "deviceType": "AP",
  "brand": "Ubiquiti",
  "model": "UniFi AP AC Pro",
  "room": "Passadís principal",
  "status": "OK",
  "specs": {
    "standard": "802.11ac",
    "bands": ["2.4GHz", "5GHz"],
    "maxDevices": 50,
    "poe": true,
    "firmware": "4.3.21.11402"
  },
  "network": {
    "ip": "192.168.1.20",
    "mac": "AA:BB:CC:DD:EE:FF",
    "hostname": "ap-passadis"
  }
}
```

---

## 8️⃣ Formulario: NAS (Almacenamiento en Red)

### Especificaciones (specs)

```typescript
specs: {
  capacityTotalGB: number,   // ⭐ OBLIGATORIO - Capacidad total en GB
  capacityUsedGB?: number,   // OPCIONAL - Capacidad utilizada
  raid?: string,             // OPCIONAL - Configuración RAID
  disks?: number,            // OPCIONAL - Número de discos
  firmware?: string          // OPCIONAL - Versión del firmware
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear NAS                               │
├─────────────────────────────────────────┤
│ SACE ID: * [212334238_______]           │
│ Marca: [Synology_____________]          │
│ Modelo: [DS920+______________]          │
│ Ubicación: [Sala de Servidors]          │
│ Estado: ● OK                            │
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Capacidad total (GB): *                 │
│ [8000___] (8 TB)                        │
│                                         │
│ Capacidad utilizada (GB):               │
│ [3250___] (3.25 TB)                     │
│                                         │
│ Configuración RAID:                     │
│ [RAID5_________________]                │
│                                         │
│ Número de discos:                       │
│ [4______]                               │
│                                         │
│ Firmware:                               │
│ [DSM 7.1.1-42962_______]                │
│                                         │
│ === RED (Opcional) ===                  │
│ IP: [192.168.1.10______]                │
│ MAC: [11:22:33:44:55:66]                │
│ Hostname: [nas-principal___]            │
│                                         │
│ [Cancelar]              [Crear NAS]     │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334238",
  "deviceType": "NAS",
  "brand": "Synology",
  "model": "DS920+",
  "room": "Sala de Servidors",
  "status": "OK",
  "specs": {
    "capacityTotalGB": 8000,
    "capacityUsedGB": 3250,
    "raid": "RAID5",
    "disks": 4,
    "firmware": "DSM 7.1.1-42962"
  },
  "network": {
    "ip": "192.168.1.10",
    "mac": "11:22:33:44:55:66",
    "hostname": "nas-principal"
  }
}
```

---

## 9️⃣ Formulario: OTHER (Otros Dispositivos)

### Especificaciones (specs)

```typescript
specs: {
  description: string,   // ⭐ OBLIGATORIO - Descripción del dispositivo
  [key: string]: any     // OPCIONAL - Campos personalizados
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ Crear Otro Dispositivo                  │
├─────────────────────────────────────────┤
│ SACE ID: * [212334239_______]           │
│ Marca: [Logitech_____________]          │
│ Modelo: [MeetUp______________]          │
│ Ubicación: [Sala de Reunions]           │
│ Estado: ● OK                            │
│                                         │
│ === ESPECIFICACIONES ===                │
│                                         │
│ Descripción: *                          │
│ ┌─────────────────────┐                │
│ │ Cámara de           │                │
│ │ videoconferencia con│                │
│ │ micrófono integrado │                │
│ └─────────────────────┘                │
│                                         │
│ Campos personalizados:                  │
│ ┌─────────────────────┐                │
│ │ Campo: Resolución   │                │
│ │ Valor: 4K           │                │
│ │ ──────────────────  │                │
│ │ Campo: Conexión     │                │
│ │ Valor: USB 3.0      │                │
│ └─────────────────────┘                │
│                                         │
│ [Cancelar]              [Crear]         │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "saceId": "212334239",
  "deviceType": "OTHER",
  "brand": "Logitech",
  "model": "MeetUp",
  "room": "Sala de Reunions",
  "status": "OK",
  "specs": {
    "description": "Cámara de videoconferencia con micrófono integrado",
    "resolution": "4K",
    "connection": "USB 3.0"
  }
}
```

---

## 🔧 Sistema de Incidencias

### Colección: `asset_incidents`

Las incidencias son **documentos independientes** vinculados a los dispositivos mediante `assetId`.

### Estructura del Documento

```javascript
{
  // === IDENTIFICACIÓN ===
  id: "auto-generado",              // ID del documento (Firestore)
  assetId: "id_del_dispositivo",    // ⭐ Referencia al dispositivo
  
  // === DATOS DE LA INCIDENCIA ===
  title: "Pantalla parpadeando",    // ⭐ Título breve
  description: "La pantalla...",    // ⭐ Descripción detallada
  state: "OPEN",                    // ⭐ Estado actual
  priority: "MEDIUM",               // ⭐ Prioridad
  
  // === RESPONSABLES ===
  reportedBy: "uid_usuario",        // ⭐ UID del reporter
  assignedTo: "uid_tecnico",        // UID del técnico asignado (opcional)
  
  // === RESOLUCIÓN ===
  resolution: "Se cambió el cable",  // Descripción de la solución
  resolvedAt: Timestamp,             // Fecha de resolución
  resolvedBy: "uid_tecnico",         // UID de quien resolvió
  
  // === ADJUNTOS Y COMENTARIOS ===
  attachments: [                     // Array de adjuntos (fotos)
    {
      id: "att_123",
      fileId: "gdrive_file_id",
      fileUrl: "https://...",
      fileName: "foto_problema.jpg",
      uploadedBy: "uid_usuario",
      uploadedAt: Timestamp
    }
  ],
  commentsCount: 3,                  // Contador de comentarios
  
  // === TRAZABILIDAD ===
  createdAt: Timestamp,              // Fecha de creación
  updatedAt: Timestamp               // Última actualización
}
```

---

## 📋 Estados de Incidencia

| Estado | Valor | Descripción | Color |
|--------|-------|-------------|-------|
| Abierta | `OPEN` | Recién creada, pendiente | 🔴 Rojo |
| En progreso | `IN_PROGRESS` | Asignada a técnico, trabajando | 🟡 Amarillo |
| Resuelta | `RESOLVED` | Solución aplicada | 🟢 Verde |
| Cerrada | `CLOSED` | Finalizada y cerrada | ⚫ Gris |

---

## 🎯 Prioridades de Incidencia

| Prioridad | Valor | Descripción | Icono |
|-----------|-------|-------------|-------|
| Baja | `LOW` | No urgente, puede esperar | 🔵 |
| Media | `MEDIUM` | Atención normal | 🟡 |
| Alta | `HIGH` | Requiere atención pronto | 🟠 |
| Urgente | `URGENT` | Atención inmediata | 🔴 |

---

## 📝 Formulario de Creación de Incidencia

### Campos del Formulario

```typescript
{
  assetId: string,       // ⭐ OBLIGATORIO - Dispositivo afectado
  title: string,         // ⭐ OBLIGATORIO - Mínimo 3 caracteres
  description: string,   // ⭐ OBLIGATORIO - Mínimo 10 caracteres
  priority: string       // ⭐ OBLIGATORIO - LOW|MEDIUM|HIGH|URGENT
}
```

### Ejemplo de Formulario

```
┌─────────────────────────────────────────┐
│ ← Nueva Incidencia                      │
├─────────────────────────────────────────┤
│ Dispositivo: *                          │
│ ┌─────────────────────────────────────┐ │
│ │ Monitor HP 24" (212334232)    [✓]  │ │
│ │ SACE: 212334232                     │ │
│ │ Aula: A14                           │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ Título: *                               │
│ ┌─────────────────────┐                │
│ │ Pantalla parpadeando│                │
│ └─────────────────────┘                │
│                                         │
│ Descripción: *                          │
│ ┌─────────────────────────────────────┐ │
│ │ La pantalla del monitor parpadea    │ │
│ │ constantemente cuando se enciende   │ │
│ │ el ordenador. El problema empezó    │ │
│ │ esta mañana después de un apagón.   │ │
│ │                                     │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ Prioridad: *                            │
│ ○ Baja  ● Media  ○ Alta  ○ Urgente     │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ 📸 Añadir Foto                      │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ [Cancelar]              [Crear]         │
└─────────────────────────────────────────┘
```

### Ejemplo de Datos

```json
{
  "assetId": "asset_monitor_xyz",
  "title": "Pantalla parpadeando",
  "description": "La pantalla del monitor parpadea constantemente cuando se enciende el ordenador. El problema empezó esta mañana después de un apagón.",
  "priority": "MEDIUM",
  "state": "OPEN",
  "reportedBy": "uid_usuario",
  "commentsCount": 0,
  "createdAt": "2025-11-10T10:30:00Z",
  "updatedAt": "2025-11-10T10:30:00Z"
}
```

---

## 💬 Comentarios en Incidencias

### Subcolección: `asset_incidents/{incidentId}/comments`

Los comentarios se almacenan como **subcolección** de cada incidencia.

### Estructura del Comentario

```javascript
{
  id: "comment_123",            // ID del documento
  incidentId: "incident_xyz",   // ID de la incidencia
  text: "He revisado el cable", // ⭐ Contenido del comentario
  createdBy: "uid_tecnico",     // ⭐ UID del autor
  createdAt: Timestamp          // Fecha de creación
}
```

### Ejemplo de Formulario de Comentario

```
┌─────────────────────────────────────────┐
│ Añadir Comentario                       │
├─────────────────────────────────────────┤
│ ┌─────────────────────────────────────┐ │
│ │ He revisado el cable HDMI y está   │ │
│ │ en buen estado. Voy a probar con   │ │
│ │ otro cable para descartar que sea  │ │
│ │ el problema.                        │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ [Cancelar]              [Añadir]        │
└─────────────────────────────────────────┘
```

---

## 🔄 Flujo Completo de una Incidencia

### 1. Creación (Usuario cualquiera)

```
Estado: OPEN
Prioridad: MEDIUM
Reporter: Usuario que la crea
```

### 2. Asignación (Técnico admin/teacher)

```
Estado: IN_PROGRESS
AssignedTo: UID del técnico
```

### 3. Proceso (Técnico añade comentarios)

```
Comentarios: "Revisando el problema..."
Comentarios: "Cable HDMI defectuoso"
```

### 4. Resolución (Técnico)

```
Estado: RESOLVED
Resolution: "Se cambió el cable HDMI por uno nuevo"
ResolvedAt: Timestamp
ResolvedBy: UID del técnico
```

### 5. Cierre (Opcional)

```
Estado: CLOSED
```

---

## 🔔 Contador de Incidencias Abiertas

El campo `openIncidentsCount` en el dispositivo se actualiza **automáticamente**:

### Al crear incidencia
```javascript
openIncidentsCount = openIncidentsCount + 1
```

### Al resolver incidencia
```javascript
openIncidentsCount = openIncidentsCount - 1
```

### Ejemplo en la UI

```
┌─────────────────────────────┐
│ 🖥️ Monitor HP 24"           │
│ SACE: 212334231              │
│ Aula: A14                    │
│ Estado: ✅ OK                │
│ Incidencias: ⚠️ 2 abiertas  │  ← Contador
└─────────────────────────────┘
```

---

## 📊 Resumen de Validaciones

### SACE ID
- ✅ Obligatorio
- ✅ Único en toda la colección
- ✅ Mínimo 1 carácter

### DeviceType
- ✅ Obligatorio
- ✅ Debe ser uno de los 9 tipos válidos
- ⚠️ **No se puede cambiar** después de crear

### Status
- ✅ Obligatorio
- ✅ Debe ser: OK | ISSUE | MAINTENANCE | RETIRED

### Specs
- ✅ Validado según deviceType
- ✅ Campos obligatorios según tipo

### Incidencias
- ✅ title: mínimo 3 caracteres
- ✅ description: mínimo 10 caracteres
- ✅ priority: LOW | MEDIUM | HIGH | URGENT
- ✅ state: OPEN al crear (automático)

---

## 📚 Ejemplos de Consultas Firestore

### Obtener todos los monitores del aula A14

```javascript
db.collection('assets')
  .where('deviceType', '==', 'MONITOR')
  .where('room', '==', 'A14')
  .get()
```

### Obtener incidencias abiertas de un dispositivo

```javascript
db.collection('asset_incidents')
  .where('assetId', '==', 'asset_id_123')
  .where('state', 'in', ['OPEN', 'IN_PROGRESS'])
  .orderBy('priority', 'desc')
  .get()
```

### Obtener dispositivos con incidencias abiertas

```javascript
db.collection('assets')
  .where('openIncidentsCount', '>', 0)
  .orderBy('openIncidentsCount', 'desc')
  .get()
```

---

**Fecha de creación:** 10 de noviembre de 2025  
**Versión:** 1.0  
**Autor:** Sistema de Inventari INS La Ferreria
