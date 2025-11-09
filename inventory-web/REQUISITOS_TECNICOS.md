# Requisitos Técnicos - Sistema de Inventario

## 📊 Base de Datos del Inventario

### ✅ Requisitos Implementados

#### 1. Identificación del dispositivo de forma unívoca
- **Campo `id`**: Identificador único generado automáticamente por Firestore
- **Campo `tag`**: Etiqueta única visible (ej: "PC-LAB-001")
- **Validación**: El sistema no permite duplicados en el campo `tag`

#### 2. Tipo de dispositivo
- **Tipos soportados**: 
  - PC (equipo completo)
  - Componentes: CPU, GPU, RAM, Storage, Motherboard, PSU, Case, Cooling, Peripheral
  - Accesorios: Cable, Adapter, Converter, Charger
- **Campo `type`**: Enum con tipos predefinidos
- **Categorización**: Sistema de filtrado por tipo de dispositivo

#### 3. Estado general
- **Estados de PC**:
  - `ok`: Funcionamiento correcto
  - `maintenance`: En mantenimiento
  - `down`: Averiado/No funcional
- **Estados de Componentes/Accesorios**:
  - `active`: En uso
  - `spare`: Repuesto disponible
  - `broken`: Averiado
  - `lost`: Perdido
- **Sistema de incidencias**: Registro detallado de problemas y resoluciones

#### 4. Componentes/módulos principales
- **Especificaciones integradas en PC**:
  - `cpu`: Procesador
  - `gpu`: Tarjeta gráfica (opcional)
  - `ram_gb`: Memoria RAM en GB
  - `storage_capacity_gb`: Capacidad de almacenamiento
  - `storage_type`: Tipo de almacenamiento (SSD/HDD)
  - `brand_model`: Marca y modelo
- **Componentes separados**:
  - Tabla `components` con relación a PC mediante `pcId`
  - Especificaciones detalladas en campo `specs`
  - Historial de instalación y garantía

#### 5. Posibles mejoras o actualizaciones
- **Sistema de incidencias** con campo `type`:
  - `improvement`: Mejoras sugeridas
  - `maintenance`: Mantenimientos programados
  - `request`: Solicitudes de actualización
- **Campo `notes`**: Notas sobre mejoras futuras
- **Historial de cambios**: Registro de modificaciones en componentes

### ✅ Sistema de Informes y Consultas

#### Informes Implementados
1. **Informe individual de PC (PDF)**:
   - Datos generales del equipo
   - Especificaciones técnicas completas
   - Lista de accesorios instalados
   - Historial completo de incidencias
   - Generación y descarga automática en PDF

2. **Panel de estadísticas** (Dashboard):
   - Total de equipos por estado
   - Distribución por ubicación
   - Gráficos de estado general
   - **Ubicación**: `/analytics`

#### 🔄 Informes Pendientes
- [ ] Reporte global de distribución de equipos
- [ ] Informe de componentes disponibles/en uso
- [ ] Estadísticas de incidencias por período
- [ ] Exportación masiva a CSV/Excel

### 💡 Recomendaciones para Mejoras
```typescript
// Agregar campo 'deviceType' para clasificación más amplia
export interface Pc {
  deviceType: 'desktop' | 'laptop' | 'server' | 'workstation';
  // ... campos existentes
}

// Agregar tabla de actualizaciones planificadas
export interface PlannedUpgrade {
  pcId: string;
  componentType: ComponentType;
  description: string;
  priority: 'low' | 'medium' | 'high';
  estimatedDate?: Date;
  estimatedCost?: number;
}
```

---

## 🏷️ Sistema de Etiquetado

### ✅ Requisitos Implementados

#### 1. Etiqueta única por equipo
- **Campo `tag`**: Identificador único visible
- **Validación**: No se permiten duplicados
- **Formato sugerido**: `PC-[UBICACION]-[NUMERO]`

#### 2. Relación dispositivo físico - registro digital
- **Campo `qrPath`**: URL del código QR generado
- **Almacenamiento**: Google Drive con backup en Firebase Storage
- **Relación**: QR contiene el ID único del equipo

#### 3. Acceso rápido al registro digital
- **Escaneo QR**: 
  - Acceso directo desde `/scanner`
  - Redirección automática a `/pcs/{id}`
  - Funciona con cámara o subida de imagen
- **Búsqueda por TAG**: Campo de búsqueda en listado de equipos

#### 4. Diseño claro y resistente
- **Formato**: Código QR con TAG visible
- **Tamaño**: Optimizado para impresión en etiquetas estándar
- **Descarga**: Botón de descarga individual o masiva
- **Formato de exportación**: PNG de alta calidad

#### 5. Identificación unívoca
- **QR contiene**: 
  - ID único del equipo
  - TAG visible
  - URL directa al registro
- **Sin duplicados**: Validación en base de datos

### 📱 Funcionalidades del Sistema QR

```typescript
// Generación de QR
- Biblioteca: qrcode
- Datos codificados: URL completa al equipo
- Almacenamiento: Google Drive + Firebase
- Descarga: Individual o masiva (ZIP)

// Escaneo de QR
- Métodos soportados:
  1. Escáner de cámara (html5-qrcode)
  2. Subida de imagen
  3. Entrada manual del TAG
- Redirección automática al equipo
```

---

## 🖥️ Máquina Modelo y Clonación

### 📋 Checklist para Preparación de Máquina Modelo

#### Software Base Requerido
- [ ] Sistema Operativo actualizado
- [ ] Drivers esenciales instalados
- [ ] Herramientas de mantenimiento
- [ ] Navegadores web
- [ ] **Software específico** (definir según necesidad)

#### Limpieza Pre-Clonación
- [ ] Eliminar archivos temporales
- [ ] Limpiar caché de navegadores
- [ ] Eliminar archivos personales
- [ ] Ejecutar limpieza de disco
- [ ] Verificar que no hay información sensible

#### Preparación para Clonación
- [ ] Ejecutar Sysprep (Windows) o herramienta equivalente
- [ ] Verificar que no hay identificadores únicos duplicables
- [ ] Comprobar configuración de red (DHCP recomendado)
- [ ] Documentar configuraciones especiales

### 🔧 Proceso de Clonación Sugerido

```markdown
## Guía de Clonación de Equipos

### Herramientas Recomendadas
- Clonezilla (open source)
- FOG Project (gestión centralizada)
- Windows Deployment Services (WDS)

### Pasos del Proceso

1. **Preparación de la Máquina Modelo**
   - Instalar todo el software necesario
   - Configurar el sistema base
   - Ejecutar limpieza y optimización
   - Ejecutar Sysprep (importante para evitar duplicados de red)

2. **Creación de la Imagen**
   - Herramienta: Clonezilla
   - Tipo: Imagen de disco completo
   - Compresión: Nivel medio (balance velocidad/tamaño)
   - Verificación: Comprobar integridad de la imagen

3. **Almacenamiento de la Imagen**
   - Ubicación: Servidor de red aislado
   - Backup: Copia en disco externo
   - Documentación: Fecha de creación y versión

4. **Restauración en Equipos**
   - Arranque desde USB/PXE con Clonezilla
   - Seleccionar imagen correcta
   - Restaurar a disco destino
   - Verificar que arranca correctamente

5. **Post-Clonación**
   - Asignar TAG único al equipo
   - Generar etiqueta QR
   - Registrar en inventario web
   - Actualizar ubicación y responsable
   - Verificar conectividad de red (no debe haber conflictos)

### Script de Verificación Post-Clonación

```bash
#!/bin/bash
# Verificación de equipo clonado

echo "Verificando equipo clonado..."

# 1. Verificar hostname único
hostname

# 2. Verificar MAC address (debe ser única)
ip link show | grep ether

# 3. Verificar SID único (Windows)
# wmic useraccount get name,sid

# 4. Test de red
ping -c 3 8.8.8.8

echo "Verificación completada"
```

### ⚠️ Problemas Comunes y Soluciones

| Problema | Causa | Solución |
|----------|-------|----------|
| Conflicto de IP | IP estática duplicada | Configurar DHCP o cambiar IP |
| Conflicto de nombre | Hostname duplicado | Renombrar equipo post-clonación |
| Conflicto de SID | No se ejecutó Sysprep | Ejecutar Sysprep antes de clonar |
| Drivers no funcionan | Hardware diferente | Instalar drivers específicos |

---

## 📝 Sección de Documentación en la Web

### Propuesta de Nueva Página: "Documentación"

Ubicación sugerida: `/docs` o `/documentation`

#### Contenido Recomendado:

1. **Guía de Clonación**
   - Paso a paso con capturas
   - Scripts de automatización
   - Troubleshooting

2. **Guía de Etiquetado**
   - Cómo generar etiquetas
   - Cómo aplicarlas físicamente
   - Cómo escanearlas

3. **Manual de Usuario**
   - Cómo registrar nuevo equipo
   - Cómo reportar incidencia
   - Cómo generar informes

4. **Políticas de Inventario**
   - Nomenclatura de TAGs
   - Proceso de baja de equipos
   - Gestión de repuestos

### Implementación Sugerida:

```typescript
// Crear nueva ruta en router.tsx
{
  path: '/docs',
  element: <DocsPage />,
}

// Estructura de DocsPage.tsx
- Sidebar con categorías
- Contenido en Markdown
- Búsqueda de documentos
- Descarga de guías en PDF
```

---

## ✅ Resumen de Cumplimiento

| Requisito | Estado | Notas |
|-----------|--------|-------|
| BD con identificación única | ✅ Completo | Campo `id` + `tag` |
| Tipo de dispositivo | ✅ Completo | Enum con tipos |
| Estado general | ✅ Completo | Estados múltiples |
| Componentes principales | ✅ Completo | Tabla relacionada |
| Mejoras/actualizaciones | ✅ Completo | Sistema de incidencias |
| Informes individuales | ✅ Completo | PDF por equipo |
| Informes globales | ⚠️ Parcial | Falta exportación masiva |
| Etiqueta única | ✅ Completo | TAG + validación |
| QR funcionando | ✅ Completo | Generación + escaneo |
| Acceso rápido | ✅ Completo | QR + búsqueda |
| Diseño de etiqueta | ✅ Completo | PNG descargable |
| Doc. de clonación | ❌ Pendiente | Crear sección web |

### Próximos Pasos Recomendados:

1. ✅ Crear página de documentación (`/docs`)
2. ✅ Agregar guía de clonación con scripts
3. ✅ Implementar exportación masiva de informes
4. ✅ Agregar campo de actualizaciones planificadas
5. ✅ Crear plantillas de etiquetas para impresión

---

## 🔗 Enlaces Útiles

- [Clonezilla](https://clonezilla.org/) - Software de clonación gratuito
- [FOG Project](https://fogproject.org/) - Gestión centralizada de imágenes
- [Sysprep](https://learn.microsoft.com/es-es/windows-hardware/manufacture/desktop/sysprep--system-preparation--overview) - Preparación de Windows para clonación
