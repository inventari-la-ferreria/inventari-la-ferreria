# Script de traducción automática al catalán
# Uso: .\traducciones-catalan.ps1

$ErrorActionPreference = "Continue"

# Definir las traducciones comunes
$traducciones = @{
    # Botones y acciones
    '"Guardar"' = '"Desar"'
    '"Cancelar"' = '"Cancel·lar"'
    '"Eliminar"' = '"Eliminar"'
    '"Editar"' = '"Editar"'
    '"Crear"' = '"Crear"'
    '"Agregar"' = '"Afegir"'
    '"Aceptar"' = '"Acceptar"'
    '"Confirmar"' = '"Confirmar"'
    '"Buscar"' = '"Cercar"'
    '"Ver"' = '"Veure"'
    '"Descargar"' = '"Descarregar"'
    '"Imprimir"' = '"Imprimir"'
    '"Exportar"' = '"Exportar"'
    '"Importar"' = '"Importar"'
    '"Subir"' = '"Pujar"'
    '"Actualizar"' = '"Actualitzar"'
    '"Nuevo"' = '"Nou"'
    '"Nueva"' = '"Nova"'
    
    # Estados
    '"Funcionando"' = '"Funcionant"'
    '"En Mantenimiento"' = '"En Manteniment"'
    '"Fuera de Servicio"' = '"Fora de Servei"'
    '"Activo"' = '"Actiu"'
    '"Repuesto"' = '"Recanvi"'
    '"Roto"' = '"Trencat"'
    '"Perdido"' = '"Perdut"'
    
    # Mensajes comunes
    '"Error al "' = '"Error en "'
    '"No se pudo"' = '"No s''ha pogut"'
    '"No se encontr"' = '"No s''ha trobat"'
    '"¿Estás seguro"' = '"Estàs segur"'
    '"Esta acción no se puede deshacer"' = '"Aquesta acció no es pot desfer"'
    '"Cargando..."' = '"Carregant..."'
    '"Sin datos"' = '"Sense dades"'
    '"No hay datos"' = '"No hi ha dades"'
    
    # Etiquetas de formulario
    '"Nombre"' = '"Nom"'
    '"Tipo"' = '"Tipus"'
    '"Estado"' = '"Estat"'
    '"Cantidad"' = '"Quantitat"'
    '"Marca"' = '"Marca"'
    '"Modelo"' = '"Model"'
    '"Precio"' = '"Preu"'
    '"Ubicación"' = '"Ubicació"'
    '"Ubicacion"' = '"Ubicació"'
    '"Responsable"' = '"Responsable"'
    '"Descripción"' = '"Descripció"'
    '"Fecha"' = '"Data"'
}

# Ruta base del proyecto
$basePath = "d:\Insti\Proyecto\Proecto 1 web\inventory-web\src"

# Buscar archivos TypeScript/TSX
$archivos = Get-ChildItem -Path $basePath -Recurse -Include *.tsx,*.ts | Where-Object { $_.FullName -notmatch "node_modules" }

$totalArchivos = $archivos.Count
$archivosProcesados = 0
$cambiosRealizados = 0

Write-Host "Iniciando traducción de $totalArchivos archivos..." -ForegroundColor Green

foreach ($archivo in $archivos) {
    $archivosProcesados++
    $contenido = Get-Content -Path $archivo.FullName -Raw -Encoding UTF8
    $contenidoOriginal = $contenido
    
    foreach ($clave in $traducciones.Keys) {
        $valor = $traducciones[$clave]
        $contenido = $contenido -replace [regex]::Escape($clave), $valor
    }
    
    if ($contenido -ne $contenidoOriginal) {
        Set-Content -Path $archivo.FullName -Value $contenido -Encoding UTF8 -NoNewline
        $cambiosRealizados++
        Write-Host "✓ Traducido: $($archivo.Name)" -ForegroundColor Cyan
    }
    
    # Mostrar progreso cada 10 archivos
    if ($archivosProcesados % 10 -eq 0) {
        Write-Host "Progreso: $archivosProcesados/$totalArchivos archivos procesados..." -ForegroundColor Yellow
    }
}

Write-Host "`n==================================" -ForegroundColor Green
Write-Host "Traducción completada!" -ForegroundColor Green
Write-Host "Archivos procesados: $totalArchivos" -ForegroundColor White
Write-Host "Archivos modificados: $cambiosRealizados" -ForegroundColor White
Write-Host "==================================" -ForegroundColor Green
