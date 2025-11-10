# Guía de Base de Datos - Sistema de PCs (Servicio Windows)

> **Audiencia:** Desarrollador del servicio de Windows para gestión automática de inventario de PCs

---

## 📚 Índice
1. [Introducción](#introducción)
2. [Estructura de la Base de Datos](#estructura-de-la-base-de-datos)
3. [Colección: `pcs`](#colección-pcs)
4. [Campos de Red (Network)](#campos-de-red-network)
5. [Operaciones CRUD](#operaciones-crud)
6. [Reglas de Seguridad](#reglas-de-seguridad)
7. [Ejemplos de Código](#ejemplos-de-código)
8. [Casos de Uso](#casos-de-uso)

---

## 🎯 Introducción

Este documento describe la estructura de la base de datos Firestore utilizada para almacenar información de ordenadores (PCs) en el sistema de inventario del **INS La Ferreria**.

### Objetivo del Servicio Windows

El servicio de Windows debe:
- ✅ Detectar automáticamente información del PC (CPU, RAM, IP, MAC, etc.)
- ✅ Registrar/actualizar PCs en Firestore
- ✅ Mantener sincronizada la información de red
- ✅ Reportar cambios de hardware o configuración

---

## 🗄️ Estructura de la Base de Datos

### Base de Datos: Firestore

```
firestore/
└── pcs/                              # Colección principal de PCs
    └── {pcId}/                       # Documento de cada PC
        ├── (datos del PC)
        └── incidents/                # Subcolección de incidencias
            └── {incidentId}/
```

### Tecnología

- **Base de datos:** Cloud Firestore (NoSQL)
- **Autenticación:** Firebase Authentication
- **Endpoint:** `https://firestore.googleapis.com/v1/projects/laferreria-inventari/databases/(default)/documents`

---

## 📦 Colección: `pcs`

### Estructura del Documento

```typescript
{
  // === IDENTIFICACIÓN ===
  id: string,                        // ID del documento (Firestore auto-generado)
  tag: string,                       // ⭐ OBLIGATORIO - Etiqueta única del PC (ej: "PC-A14-01")
  
  // === INFORMACIÓN BÁSICA ===
  saceNumber?: string,               // Número de serie SACE (Generalitat de Catalunya)
  brand_model?: string,              // OBSOLETO - Usar specs.model
  
  // === UBICACIÓN Y ESTADO ===
  location: string,                  // ⭐ OBLIGATORIO - Ubicación física (ej: "Aula A14")
  status: "ok" | "maintenance" | "down", // ⭐ OBLIGATORIO - Estado del PC
  owner?: string,                    // UID del responsable (opcional)
  
  // === ESPECIFICACIONES HARDWARE ===
  specs: {
    cpu: string,                     // ⭐ OBLIGATORIO - Procesador (ej: "Intel Core i5-10400")
    ram: string,                     // ⭐ OBLIGATORIO - Memoria RAM (ej: "16GB DDR4")
    storage: string,                 // ⭐ OBLIGATORIO - Almacenamiento (ej: "512GB SSD")
    gpu?: string,                    // OPCIONAL - Tarjeta gráfica (ej: "NVIDIA GTX 1650")
    os: string,                      // ⭐ OBLIGATORIO - Sistema operativo (ej: "Windows 11 Pro")
    model: string                    // ⭐ OBLIGATORIO - Modelo del PC (ej: "HP EliteDesk 800 G5")
  },
  
  // === CONFIGURACIÓN DE RED ===
  network?: {
    ipAddress?: string,              // Dirección IP (ej: "192.168.1.100")
    macAddress?: string,             // Dirección MAC (ej: "00:1A:2B:3C:4D:5E")
    hostname?: string                // Nombre del equipo (ej: "PC-AULA-14-01")
  },
  
  // === CAMPOS OBSOLETOS (LEGACY) ===
  cpu?: string,                      // OBSOLETO - Usar specs.cpu
  gpu?: string,                      // OBSOLETO - Usar specs.gpu
  ram_gb?: number,                   // OBSOLETO - Usar specs.ram
  storage_capacity_gb?: number,      // OBSOLETO - Usar specs.storage
  storage_type?: string,             // OBSOLETO - Incluir en specs.storage
  
  // === QR CODE ===
  qrPath?: string,                   // Ruta en Firebase Storage del código QR
  
  // === TRAZABILIDAD ===
  createdAt?: Timestamp,             // Fecha de creación
  updatedAt?: Timestamp,             // Última actualización
  createdBy?: string,                // UID del creador
  updatedBy?: string                 // UID del último editor
}
```

---

## 🌐 Campos de Red (Network)

### Estructura del Objeto `network`

```typescript
network: {
  ipAddress?: string,      // Dirección IP
  macAddress?: string,     // Dirección MAC
  hostname?: string        // Nombre del equipo Windows
}
```

### Cómo Obtener Estos Valores en Windows

#### 1. Dirección IP (`ipAddress`)

**PowerShell:**
```powershell
# Obtener IP principal (adaptador Ethernet/WiFi)
(Get-NetIPAddress -AddressFamily IPv4 | 
  Where-Object {$_.InterfaceAlias -notlike "*Loopback*"} | 
  Select-Object -First 1).IPAddress
```

**C#:**
```csharp
using System.Net;
using System.Net.Sockets;

string GetLocalIPAddress()
{
    var host = Dns.GetHostEntry(Dns.GetHostName());
    foreach (var ip in host.AddressList)
    {
        if (ip.AddressFamily == AddressFamily.InterNetwork)
        {
            return ip.ToString();
        }
    }
    return "127.0.0.1";
}
```

**WMI (Windows Management Instrumentation):**
```csharp
using System.Management;

string GetIPAddressWMI()
{
    ManagementObjectSearcher searcher = new ManagementObjectSearcher(
        "SELECT * FROM Win32_NetworkAdapterConfiguration WHERE IPEnabled = True");
    
    foreach (ManagementObject obj in searcher.Get())
    {
        string[] addresses = (string[])obj["IPAddress"];
        if (addresses != null && addresses.Length > 0)
        {
            return addresses[0]; // Primera IP
        }
    }
    return null;
}
```

---

#### 2. Dirección MAC (`macAddress`)

**PowerShell:**
```powershell
# Obtener MAC del adaptador principal
(Get-NetAdapter | Where-Object {$_.Status -eq "Up"} | 
  Select-Object -First 1).MacAddress
```

**C#:**
```csharp
using System.Net.NetworkInformation;

string GetMacAddress()
{
    foreach (NetworkInterface nic in NetworkInterface.GetAllNetworkInterfaces())
    {
        if (nic.OperationalStatus == OperationalStatus.Up &&
            nic.NetworkInterfaceType != NetworkInterfaceType.Loopback)
        {
            return nic.GetPhysicalAddress().ToString();
        }
    }
    return string.Empty;
}
```

**Formato recomendado:** `00:1A:2B:3C:4D:5E` (con dos puntos)

**Conversión de formato:**
```csharp
string FormatMacAddress(string mac)
{
    // Convierte "001A2B3C4D5E" a "00:1A:2B:3C:4D:5E"
    return string.Join(":", 
        Enumerable.Range(0, mac.Length / 2)
        .Select(i => mac.Substring(i * 2, 2)));
}
```

---

#### 3. Nombre del Equipo (`hostname`)

**PowerShell:**
```powershell
$env:COMPUTERNAME
```

**C#:**
```csharp
using System;

string hostname = Environment.MachineName;
```

**WMI:**
```csharp
using System.Management;

string GetHostnameWMI()
{
    ManagementObjectSearcher searcher = new ManagementObjectSearcher(
        "SELECT * FROM Win32_ComputerSystem");
    
    foreach (ManagementObject obj in searcher.Get())
    {
        return obj["Name"].ToString();
    }
    return null;
}
```

---

## 🔧 Especificaciones Hardware (specs)

### Estructura del Objeto `specs`

```typescript
specs: {
  cpu: string,        // Procesador
  ram: string,        // Memoria RAM
  storage: string,    // Almacenamiento
  gpu?: string,       // Tarjeta gráfica (opcional)
  os: string,         // Sistema operativo
  model: string       // Modelo del PC
}
```

### Cómo Obtener Estos Valores en Windows

#### 1. Procesador (`cpu`)

**PowerShell:**
```powershell
(Get-WmiObject Win32_Processor).Name
# Output: "Intel(R) Core(TM) i5-10400 CPU @ 2.90GHz"
```

**C#:**
```csharp
using System.Management;

string GetCPU()
{
    ManagementObjectSearcher searcher = new ManagementObjectSearcher(
        "SELECT Name FROM Win32_Processor");
    
    foreach (ManagementObject obj in searcher.Get())
    {
        return obj["Name"].ToString();
    }
    return "Unknown";
}
```

---

#### 2. Memoria RAM (`ram`)

**PowerShell:**
```powershell
$totalRAM = (Get-CimInstance Win32_PhysicalMemory | 
  Measure-Object -Property Capacity -Sum).Sum / 1GB
"${totalRAM}GB DDR4"
```

**C#:**
```csharp
using System.Management;

string GetRAM()
{
    ManagementObjectSearcher searcher = new ManagementObjectSearcher(
        "SELECT Capacity, MemoryType FROM Win32_PhysicalMemory");
    
    long totalBytes = 0;
    string memoryType = "DDR4";
    
    foreach (ManagementObject obj in searcher.Get())
    {
        totalBytes += Convert.ToInt64(obj["Capacity"]);
        
        // Tipos de memoria: 24=DDR3, 26=DDR4
        int type = Convert.ToInt32(obj["MemoryType"]);
        memoryType = type == 26 ? "DDR4" : "DDR3";
    }
    
    long totalGB = totalBytes / (1024 * 1024 * 1024);
    return $"{totalGB}GB {memoryType}";
}
```

---

#### 3. Almacenamiento (`storage`)

**PowerShell:**
```powershell
$disk = Get-PhysicalDisk | Select-Object -First 1
$sizeGB = [math]::Round($disk.Size / 1GB)
$mediaType = if ($disk.MediaType -eq "SSD") { "SSD" } else { "HDD" }
"${sizeGB}GB ${mediaType}"
```

**C#:**
```csharp
using System.Management;

string GetStorage()
{
    ManagementObjectSearcher searcher = new ManagementObjectSearcher(
        "SELECT Size, MediaType FROM Win32_DiskDrive WHERE MediaType LIKE '%fixed%'");
    
    foreach (ManagementObject obj in searcher.Get())
    {
        long sizeBytes = Convert.ToInt64(obj["Size"]);
        long sizeGB = sizeBytes / (1024 * 1024 * 1024);
        
        string mediaType = obj["MediaType"].ToString().Contains("SSD") ? "SSD" : "HDD";
        
        return $"{sizeGB}GB {mediaType}";
    }
    return "Unknown";
}
```

---

#### 4. Tarjeta Gráfica (`gpu`)

**PowerShell:**
```powershell
(Get-WmiObject Win32_VideoController | 
  Where-Object {$_.Name -notlike "*Basic*"} | 
  Select-Object -First 1).Name
```

**C#:**
```csharp
using System.Management;

string GetGPU()
{
    ManagementObjectSearcher searcher = new ManagementObjectSearcher(
        "SELECT Name FROM Win32_VideoController");
    
    foreach (ManagementObject obj in searcher.Get())
    {
        string name = obj["Name"].ToString();
        if (!name.Contains("Basic"))
        {
            return name;
        }
    }
    return null; // Opcional
}
```

---

#### 5. Sistema Operativo (`os`)

**PowerShell:**
```powershell
$os = Get-CimInstance Win32_OperatingSystem
"$($os.Caption) $($os.Version)"
# Output: "Microsoft Windows 11 Pro 10.0.22621"
```

**C#:**
```csharp
using System.Management;

string GetOS()
{
    ManagementObjectSearcher searcher = new ManagementObjectSearcher(
        "SELECT Caption, Version FROM Win32_OperatingSystem");
    
    foreach (ManagementObject obj in searcher.Get())
    {
        string caption = obj["Caption"].ToString();
        string version = obj["Version"].ToString();
        return $"{caption} {version}";
    }
    return "Unknown";
}
```

---

#### 6. Modelo del PC (`model`)

**PowerShell:**
```powershell
$cs = Get-CimInstance Win32_ComputerSystem
"$($cs.Manufacturer) $($cs.Model)"
# Output: "HP EliteDesk 800 G5 Desktop Mini"
```

**C#:**
```csharp
using System.Management;

string GetModel()
{
    ManagementObjectSearcher searcher = new ManagementObjectSearcher(
        "SELECT Manufacturer, Model FROM Win32_ComputerSystem");
    
    foreach (ManagementObject obj in searcher.Get())
    {
        string manufacturer = obj["Manufacturer"].ToString();
        string model = obj["Model"].ToString();
        return $"{manufacturer} {model}";
    }
    return "Unknown";
}
```

---

## 📝 Operaciones CRUD

### 1. Crear un PC

**Endpoint:** `POST /v1/projects/laferreria-inventari/databases/(default)/documents/pcs`

**Payload mínimo:**
```json
{
  "fields": {
    "tag": {"stringValue": "PC-A14-01"},
    "status": {"stringValue": "ok"},
    "location": {"stringValue": "Aula A14"},
    "specs": {
      "mapValue": {
        "fields": {
          "cpu": {"stringValue": "Intel Core i5-10400"},
          "ram": {"stringValue": "16GB DDR4"},
          "storage": {"stringValue": "512GB SSD"},
          "os": {"stringValue": "Windows 11 Pro"},
          "model": {"stringValue": "HP EliteDesk 800 G5"}
        }
      }
    },
    "network": {
      "mapValue": {
        "fields": {
          "ipAddress": {"stringValue": "192.168.1.100"},
          "macAddress": {"stringValue": "00:1A:2B:3C:4D:5E"},
          "hostname": {"stringValue": "PC-AULA-14-01"}
        }
      }
    },
    "createdAt": {"timestampValue": "2025-11-10T10:00:00Z"},
    "updatedAt": {"timestampValue": "2025-11-10T10:00:00Z"}
  }
}
```

---

### 2. Actualizar un PC

**Endpoint:** `PATCH /v1/projects/laferreria-inventari/databases/(default)/documents/pcs/{pcId}`

**Payload (solo campos a actualizar):**
```json
{
  "fields": {
    "network": {
      "mapValue": {
        "fields": {
          "ipAddress": {"stringValue": "192.168.1.105"}
        }
      }
    },
    "updatedAt": {"timestampValue": "2025-11-10T15:30:00Z"}
  },
  "updateMask": {
    "fieldPaths": ["network.ipAddress", "updatedAt"]
  }
}
```

---

### 3. Buscar PC por MAC Address

**Query Firestore:**
```json
{
  "structuredQuery": {
    "from": [{"collectionId": "pcs"}],
    "where": {
      "fieldFilter": {
        "field": {"fieldPath": "network.macAddress"},
        "op": "EQUAL",
        "value": {"stringValue": "00:1A:2B:3C:4D:5E"}
      }
    }
  }
}
```

---

## 🔒 Reglas de Seguridad

### Firestore Rules (`firestore.rules`)

```javascript
match /pcs/{pcId} {
  // Lectura: Cualquier usuario autenticado
  allow read: if request.auth != null;
  
  // Creación/Actualización: Admin, Teacher, Intern
  allow create, update: if request.auth != null && 
    (request.auth.token.role == 'admin' ||
     request.auth.token.role == 'teacher' ||
     request.auth.token.role == 'intern');
  
  // Eliminación: Solo Admin
  allow delete: if request.auth != null && 
    request.auth.token.role == 'admin';
}
```

### Autenticación del Servicio

El servicio de Windows debe autenticarse usando:
- **Service Account** (recomendado para servicios)
- **Custom Token** generado desde el backend

**Ejemplo con Firebase Admin SDK (.NET):**
```csharp
using FirebaseAdmin;
using Google.Apis.Auth.OAuth2;

// Inicializar con Service Account
FirebaseApp.Create(new AppOptions()
{
    Credential = GoogleCredential.FromFile("path/to/serviceAccountKey.json")
});
```

---

## 💻 Ejemplos de Código

### Ejemplo Completo en C# (.NET)

```csharp
using System;
using System.Management;
using System.Net.NetworkInformation;
using Google.Cloud.Firestore;

public class PCInventoryService
{
    private FirestoreDb db;

    public PCInventoryService(string projectId)
    {
        db = FirestoreDb.Create(projectId);
    }

    public async Task RegisterOrUpdatePC(string pcTag, string location)
    {
        // 1. Recopilar información del sistema
        var pcData = new
        {
            tag = pcTag,
            status = "ok",
            location = location,
            specs = new
            {
                cpu = GetCPU(),
                ram = GetRAM(),
                storage = GetStorage(),
                gpu = GetGPU(),
                os = GetOS(),
                model = GetModel()
            },
            network = new
            {
                ipAddress = GetIPAddress(),
                macAddress = GetMacAddress(),
                hostname = Environment.MachineName
            },
            updatedAt = Timestamp.GetCurrentTimestamp()
        };

        // 2. Buscar si el PC ya existe (por MAC address)
        Query query = db.Collection("pcs")
            .WhereEqualTo("network.macAddress", pcData.network.macAddress);
        
        QuerySnapshot snapshot = await query.GetSnapshotAsync();

        if (snapshot.Count > 0)
        {
            // PC existe - Actualizar
            DocumentSnapshot existingDoc = snapshot.Documents[0];
            await existingDoc.Reference.SetAsync(pcData, SetOptions.MergeAll);
            Console.WriteLine($"PC actualizado: {existingDoc.Id}");
        }
        else
        {
            // PC nuevo - Crear
            pcData.createdAt = Timestamp.GetCurrentTimestamp();
            DocumentReference docRef = await db.Collection("pcs").AddAsync(pcData);
            Console.WriteLine($"PC creado: {docRef.Id}");
        }
    }

    // Métodos auxiliares de detección de hardware
    private string GetCPU()
    {
        using var searcher = new ManagementObjectSearcher("SELECT Name FROM Win32_Processor");
        foreach (ManagementObject obj in searcher.Get())
        {
            return obj["Name"].ToString();
        }
        return "Unknown";
    }

    private string GetRAM()
    {
        using var searcher = new ManagementObjectSearcher("SELECT Capacity FROM Win32_PhysicalMemory");
        long totalBytes = 0;
        foreach (ManagementObject obj in searcher.Get())
        {
            totalBytes += Convert.ToInt64(obj["Capacity"]);
        }
        long totalGB = totalBytes / (1024 * 1024 * 1024);
        return $"{totalGB}GB DDR4";
    }

    private string GetStorage()
    {
        using var searcher = new ManagementObjectSearcher(
            "SELECT Size FROM Win32_DiskDrive WHERE MediaType LIKE '%fixed%'");
        foreach (ManagementObject obj in searcher.Get())
        {
            long sizeBytes = Convert.ToInt64(obj["Size"]);
            long sizeGB = sizeBytes / (1024 * 1024 * 1024);
            return $"{sizeGB}GB SSD";
        }
        return "Unknown";
    }

    private string GetGPU()
    {
        using var searcher = new ManagementObjectSearcher("SELECT Name FROM Win32_VideoController");
        foreach (ManagementObject obj in searcher.Get())
        {
            string name = obj["Name"].ToString();
            if (!name.Contains("Basic"))
                return name;
        }
        return null;
    }

    private string GetOS()
    {
        using var searcher = new ManagementObjectSearcher("SELECT Caption FROM Win32_OperatingSystem");
        foreach (ManagementObject obj in searcher.Get())
        {
            return obj["Caption"].ToString();
        }
        return "Unknown";
    }

    private string GetModel()
    {
        using var searcher = new ManagementObjectSearcher(
            "SELECT Manufacturer, Model FROM Win32_ComputerSystem");
        foreach (ManagementObject obj in searcher.Get())
        {
            return $"{obj["Manufacturer"]} {obj["Model"]}";
        }
        return "Unknown";
    }

    private string GetIPAddress()
    {
        foreach (NetworkInterface nic in NetworkInterface.GetAllNetworkInterfaces())
        {
            if (nic.OperationalStatus == OperationalStatus.Up &&
                nic.NetworkInterfaceType != NetworkInterfaceType.Loopback)
            {
                foreach (UnicastIPAddressInformation ip in nic.GetIPProperties().UnicastAddresses)
                {
                    if (ip.Address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork)
                    {
                        return ip.Address.ToString();
                    }
                }
            }
        }
        return "127.0.0.1";
    }

    private string GetMacAddress()
    {
        foreach (NetworkInterface nic in NetworkInterface.GetAllNetworkInterfaces())
        {
            if (nic.OperationalStatus == OperationalStatus.Up &&
                nic.NetworkInterfaceType != NetworkInterfaceType.Loopback)
            {
                byte[] mac = nic.GetPhysicalAddress().GetAddressBytes();
                return string.Join(":", mac.Select(b => b.ToString("X2")));
            }
        }
        return string.Empty;
    }
}
```

---

## 🎯 Casos de Uso

### 1. Registro Automático al Iniciar Windows

**Escenario:** El servicio se ejecuta al inicio de Windows y registra el PC automáticamente.

**Flujo:**
1. Servicio detecta que Windows ha iniciado
2. Recopila información del sistema (CPU, RAM, IP, MAC, etc.)
3. Busca si el PC ya existe en Firestore (por MAC address)
4. Si existe → Actualiza solo `network.ipAddress` y `updatedAt`
5. Si no existe → Crea nuevo documento con toda la información

---

### 2. Actualización Periódica de Red

**Escenario:** El servicio revisa cada 15 minutos si la IP ha cambiado.

**Flujo:**
1. Timer ejecuta cada 15 minutos
2. Obtiene IP actual
3. Compara con IP almacenada en caché local
4. Si cambió → Actualiza Firestore
5. Si no cambió → No hace nada

```csharp
public class NetworkMonitor
{
    private System.Timers.Timer timer;
    private string lastKnownIP;

    public void StartMonitoring()
    {
        timer = new System.Timers.Timer(15 * 60 * 1000); // 15 minutos
        timer.Elapsed += async (sender, e) => await CheckNetworkChanges();
        timer.Start();
    }

    private async Task CheckNetworkChanges()
    {
        string currentIP = GetIPAddress();
        
        if (currentIP != lastKnownIP)
        {
            lastKnownIP = currentIP;
            await UpdateNetworkInfo(currentIP);
        }
    }
}
```

---

### 3. Detección de Cambios de Hardware

**Escenario:** Detectar cuando se añade/cambia RAM o almacenamiento.

**Flujo:**
1. Al iniciar, obtiene specs actuales
2. Compara con specs almacenadas en Firestore
3. Si hay diferencias → Actualiza y registra en log de acciones

---

## 📊 Resumen de Campos Importantes

| Campo | Tipo | Obligatorio | Descripción | Ejemplo |
|-------|------|-------------|-------------|---------|
| `tag` | string | ✅ | Etiqueta única del PC | `"PC-A14-01"` |
| `status` | string | ✅ | Estado del PC | `"ok"` |
| `location` | string | ✅ | Ubicación física | `"Aula A14"` |
| `specs.cpu` | string | ✅ | Procesador | `"Intel Core i5-10400"` |
| `specs.ram` | string | ✅ | Memoria RAM | `"16GB DDR4"` |
| `specs.storage` | string | ✅ | Almacenamiento | `"512GB SSD"` |
| `specs.os` | string | ✅ | Sistema operativo | `"Windows 11 Pro"` |
| `specs.model` | string | ✅ | Modelo del PC | `"HP EliteDesk 800 G5"` |
| `network.ipAddress` | string | ⚠️ | Dirección IP | `"192.168.1.100"` |
| `network.macAddress` | string | ⚠️ | Dirección MAC | `"00:1A:2B:3C:4D:5E"` |
| `network.hostname` | string | ⚠️ | Nombre del equipo | `"PC-AULA-14-01"` |

⚠️ **Importante:** Los campos de `network` son opcionales pero **altamente recomendados** para identificación única del PC.

---

## 🔗 Enlaces Útiles

- **Firebase Admin SDK (.NET):** https://firebase.google.com/docs/admin/setup#dotnet
- **Google Cloud Firestore Client Library:** https://cloud.google.com/dotnet/docs/reference/Google.Cloud.Firestore/latest
- **WMI Classes Reference:** https://learn.microsoft.com/en-us/windows/win32/cimwin32prov/computer-system-hardware-classes

---

**Fecha de creación:** 10 de noviembre de 2025  
**Versión:** 1.0  
**Autor:** Sistema de Inventari INS La Ferreria  
**Contacto:** Desarrollador del servicio Windows
