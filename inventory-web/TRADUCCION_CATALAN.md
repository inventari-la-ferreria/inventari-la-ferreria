# Guía de Traducción al Catalán - Inventario IES La Ferreria

## Estado de la Traducción

### ✅ Archivos ya traducidos:
- `src/modules/auth/LoginPage.tsx`
- `src/modules/auth/LogoutButton.tsx`
- `src/modules/auth/ProfilePage.tsx`
- `src/modules/auth/NotRegistered.tsx`
- `src/modules/auth/InviteUserDialog.tsx`
- `src/shared/ui/Layout.tsx`
- `src/shared/ui/CacheResetDialog.tsx`
- `src/modules/inventory/pages/DashboardPage.tsx`
- `src/modules/inventory/components/StatsCards.tsx`
- `src/modules/inventory/pages/PcsListPage.tsx` (parcial)

### ⏳ Archivos pendientes de traducción:

#### Páginas de Inventario:
- `src/modules/inventory/pages/AccessoriesPage.tsx`
- `src/modules/inventory/pages/AdminPage.tsx`
- `src/modules/inventory/pages/AnalyticsPage.tsx`
- `src/modules/inventory/pages/ComponentsPage.tsx`
- `src/modules/inventory/pages/PcDetailPage.tsx`
- `src/modules/inventory/pages/AllIncidentsPage.tsx`
- `src/modules/inventory/pages/ActionHistoryGlobalPage.tsx`
- `src/modules/inventory/pages/ScannerPage.tsx`

#### Componentes de Inventario:
- `src/modules/inventory/components/PcFormDialog.tsx` (y variantes)
- `src/modules/inventory/components/AccessoryFormDialog.tsx`
- `src/modules/inventory/components/ComponentFormDialog.tsx`
- `src/modules/inventory/components/IncidentDialog.tsx`
- `src/modules/inventory/components/IncidentsList.tsx`
- `src/modules/inventory/components/IncidentActions.tsx`
- `src/modules/inventory/components/IncidentComments.tsx`
- `src/modules/inventory/components/IncidentHistory.tsx`
- `src/modules/inventory/components/IncidentReportDialog.tsx`
- `src/modules/inventory/components/QrScanner.tsx`
- `src/modules/inventory/components/QrViewerDialog.tsx`
- `src/modules/inventory/components/ActionHistory.tsx`
- `src/modules/inventory/components/UpgradeDialog.tsx`
- `src/modules/inventory/components/AssignAccessoryDialog.tsx`
- `src/modules/inventory/components/DeletedAccessoriesDialog.tsx`
- `src/modules/inventory/components/DeletedComponentsDialog.tsx`
- `src/modules/inventory/components/ExportDatabaseButton.tsx`
- `src/modules/inventory/components/ImportDatabaseButton.tsx`
- `src/modules/inventory/components/ReportDialog.tsx`
- `src/modules/inventory/components/ReportPdfDialog.tsx`

#### Servicios:
- `src/services/csv.ts`
- `src/services/export.ts`
- `src/services/import.ts`
- `src/services/incidentReport.ts`
- `src/services/pcReport.ts`
- `src/services/logs.ts`

#### Archivos de Documentación:
- `ANDROID_ACCESORIOS.md`
- `DOCUMENTACION_ANDROID.md`
- `MEJORAS_UI.md`
- `REQUISITOS_TECNICOS.md`
- `SISTEMA_INCIDENCIAS_FOTOS.md`
- `README.md`

## Diccionario de Traducción Español → Catalán

### Términos Generales:
| Español | Catalán |
|---------|---------|
| Guardar | Desar |
| Cancelar | Cancel·lar |
| Eliminar | Eliminar |
| Editar | Editar |
| Crear | Crear |
| Agregar | Afegir |
| Aceptar | Acceptar |
| Confirmar | Confirmar |
| Buscar | Cercar |
| Filtrar | Filtrar |
| Ver | Veure |
| Descargar | Descarregar |
| Imprimir | Imprimir |
| Exportar | Exportar |
| Importar | Importar |
| Subir | Pujar |
| Actualizar | Actualitzar |
| Nuevo | Nou |
| Nueva | Nova |
| Error | Error |
| Éxito | Èxit |
| Advertencia | Advertència |
| Información | Informació |

### Interfaz de Usuario:
| Español | Catalán |
|---------|---------|
| Iniciar sesión | Iniciar sessió |
| Cerrar sesión | Tancar sessió |
| Perfil | Perfil |
| Dashboard / Tauler | Tauler |
| Equipos | Equips |
| Accesorios | Accessoris |
| Analítica | Analítica |
| Administración | Administració |
| Historial Global | Historial Global |
| Todas las Incidencias | Totes les Incidències |
| Usuario | Usuari |
| Correo electrónico | Correu electrònic |
| Contraseña | Contrasenya |
| Buscar por... | Cercar per... |
| Sin datos | Sense dades |
| Cargando... | Carregant... |
| No hay datos | No hi ha dades |

### Estados y Etiquetas:
| Español | Catalán |
|---------|---------|
| Funcionando | Funcionant |
| En Mantenimiento | En Manteniment |
| Fuera de Servicio | Fora de Servei |
| Activo | Actiu |
| Inactivo | Inactiu |
| Repuesto | Recanvi / Reposició |
| Roto | Trencat |
| Perdido | Perdut |
| Disponible | Disponible |
| Asignado | Assignat |
| Pendiente | Pendent |
| Resuelto | Resolt |

### Roles:
| Español | Catalán |
|---------|---------|
| Administrador | Administrador |
| Profesor | Professor |
| Becario / Interno | Becari |
| Estudiante | Estudiant |

### Términos del Inventario:
| Español | Catalán |
|---------|---------|
| Equipo | Equip |
| PC / Ordenador | PC / Ordinador |
| Accesorio | Accessori |
| Cable | Cable |
| Adaptador | Adaptador |
| Conversor | Convertidor |
| Cargador | Carregador |
| Ubicación | Ubicació |
| Responsable | Responsable |
| Tag / Etiqueta | Etiqueta |
| Número de serie | Número de sèrie |
| Marca | Marca |
| Modelo | Model |
| Precio | Preu |
| Proveedor | Proveïdor |
| Garantía | Garantia |
| Fecha de compra | Data de compra |
| Fecha de instalación | Data d'instal·lació |
| Especificaciones | Especificacions |

### Incidencias:
| Español | Catalán |
|---------|---------|
| Incidencia | Incidència |
| Tipo de incidencia | Tipus d'incidència |
| Error | Error |
| Mejora | Millora |
| Solicitud | Sol·licitud |
| Mantenimiento | Manteniment |
| Prioridad | Prioritat |
| Alta | Alta |
| Media | Mitjana |
| Baja | Baixa |
| Descripción | Descripció |
| Resolución | Resolució |
| Comentarios | Comentaris |
| Archivo adjunto | Fitxer adjunt |
| Foto | Foto |

### Mensajes Comunes:
| Español | Catalán |
|---------|---------|
| ¿Estás seguro? | N'estàs segur? / Estàs segur? |
| Esta acción no se puede deshacer | Aquesta acció no es pot desfer |
| Operación exitosa | Operació exitosa |
| Ha ocurrido un error | Hi ha hagut un error |
| Campo requerido | Camp obligatori |
| Campo opcional | Camp opcional |
| Formato inválido | Format no vàlid |
| No se encontró | No s'ha trobat |
| Acceso denegado | Accés denegat |
| Sin permisos | Sense permisos |
| Cargando datos... | Carregant dades... |
| No hay resultados | No hi ha resultats |

### Acciones y Botones:
| Español | Catalán |
|---------|---------|
| Ver detalles | Veure detalls |
| Ver QR | Veure QR |
| Escanear QR | Escanejar QR |
| Descargar QR | Descarregar QR |
| Imprimir informe | Imprimir informe |
| Generar informe | Generar informe |
| Exportar datos | Exportar dades |
| Importar datos | Importar dades |
| Limpiar caché | Netejar memòria cau |
| Restablecer | Restablir |
| Aplicar filtros | Aplicar filtres |
| Limpiar filtros | Netejar filtres |
| Siguiente | Següent |
| Anterior | Anterior |
| Volver | Tornar |
| Ir a inicio | Anar a l'inici |

### Notificaciones:
| Español | Catalán |
|---------|---------|
| Guardado correctamente | Desat correctament |
| Eliminado correctamente | Eliminat correctament |
| Actualizado correctamente | Actualitzat correctament |
| Error al guardar | Error en desar |
| Error al eliminar | Error en eliminar |
| Error al cargar | Error en carregar |
| ¿Seguro que quieres eliminar...? | Segur que vols eliminar...? |
| Cambios guardados | Canvis desats |
| No se pudo completar la operación | No s'ha pogut completar l'operació |

### Fechas y Tiempo:
| Español | Catalán |
|---------|---------|
| Fecha | Data |
| Hora | Hora |
| Creado el | Creat el |
| Actualizado el | Actualitzat el |
| Última actualización | Última actualització |
| Fecha de creación | Data de creació |
| Hoy | Avui |
| Ayer | Ahir |
| Hace... | Fa... |

### Validaciones y Errores:
| Español | Catalán |
|---------|---------|
| El campo no puede estar vacío | El camp no pot estar buit |
| Debe ser un email válido | Ha de ser un correu electrònic vàlid |
| La contraseña es demasiado corta | La contrasenya és massa curta |
| Los campos no coinciden | Els camps no coincideixen |
| Valor fuera de rango | Valor fora de rang |
| Formato incorrecto | Format incorrecte |
| Este campo es obligatorio | Aquest camp és obligatori |
| Debe contener solo números | Ha de contenir només números |
| Debe contener solo letras | Ha de contenir només lletres |

## Patrones de Traducción en Código

### 1. Mensajes de Consola
```typescript
// Español
console.error('Error al cargar datos:', error);
console.log('Datos guardados correctamente');

// Catalán
console.error('Error en carregar dades:', error);
console.log('Dades desades correctament');
```

### 2. Mensajes Alert
```typescript
// Español
alert('Operación completada');
alert('Error al procesar');

// Catalán
alert('Operació completada');
alert('Error en processar');
```

### 3. Confirmaciones
```typescript
// Español
if (!confirm('¿Estás seguro de eliminar?')) return;

// Catalán
if (!confirm('Estàs segur d\'eliminar?')) return;
```

### 4. Placeholders y Labels
```tsx
// Español
<TextField label="Nombre" placeholder="Ingrese el nombre" />

// Catalán
<TextField label="Nom" placeholder="Introduïu el nom" />
```

### 5. Mensajes de Estado
```tsx
// Español
{isLoading ? 'Cargando...' : 'Cargar más'}

// Catalán
{isLoading ? 'Carregant...' : 'Carregar més'}
```

### 6. Títulos de Diálogo
```tsx
// Español
<DialogTitle>Confirmar eliminación</DialogTitle>

// Catalán
<DialogTitle>Confirmar eliminació</DialogTitle>
```

### 7. Mensajes de Validación (Zod)
```typescript
// Español
z.string().min(1, 'El campo es requerido')

// Catalán
z.string().min(1, 'El camp és obligatori')
```

## Herramientas Recomendadas

### Búsqueda de Textos en Español
```bash
# PowerShell
Get-ChildItem -Recurse -Filter *.tsx | Select-String -Pattern "(Guardar|Cancelar|Eliminar|Crear|Error)"
```

### Reemplazo Global (con cuidado)
```bash
# Usar un editor como VS Code con búsqueda y reemplazo en múltiples archivos
# Buscar: "Guardar"
# Reemplazar: "Desar"
# (Revisar cada caso individualmente)
```

## Notas Importantes

1. **Apóstrofos en Catalán**: Usar `'` cuando sea necesario (ej: `l'equip`, `d'error`)
2. **Artículos**: `el` → `el`, `la` → `la`, `los` → `els`, `las` → `les`
3. **Contracciones**: `del` → `del`, `al` → `al`
4. **Plurales**: `-os` → `-s`, `-as` → `-es` (generalmente)
5. **Género**: Mantener concordancia de género en adjetivos

## Checklist de Verificación

- [ ] Todos los textos visibles en la UI están en catalán
- [ ] Mensajes de error y éxito traducidos
- [ ] Placeholders y labels de formularios traducidos
- [ ] Títulos de páginas y diálogos traducidos
- [ ] Mensajes de confirmación traducidos
- [ ] Botones y acciones traducidos
- [ ] Tooltips y ayudas traducidos
- [ ] Notificaciones traducidas
- [ ] Mensajes de consola traducidos (opcional pero recomendado)
- [ ] Comentarios en código traducidos (opcional)
- [ ] Documentación markdown traducida

## Proceso Recomendado

1. **Fase 1**: Completar páginas principales (✅ parcialmente hecho)
2. **Fase 2**: Traducir componentes de formularios y diálogos
3. **Fase 3**: Traducir servicios y utilidades
4. **Fase 4**: Traducir documentación
5. **Fase 5**: Revisión y pruebas exhaustivas
6. **Fase 6**: Corrección de errores y ajustes finales

## Contacto

Para dudas sobre traducciones específicas o términos técnicos, consultar con el equipo docente del IES La Ferreria.
