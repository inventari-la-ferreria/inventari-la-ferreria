# Script simple de traducción al catalán
$ErrorActionPreference = "Continue"

$basePath = "d:\Insti\Proyecto\Proecto 1 web\inventory-web\src"
$archivos = Get-ChildItem -Path $basePath -Recurse -Include *.tsx,*.ts | Where-Object { $_.FullName -notmatch "node_modules" }

Write-Host "Procesando $($archivos.Count) archivos..." -ForegroundColor Green

$cambios = 0

foreach ($archivo in $archivos) {
    try {
        $contenido = Get-Content -Path $archivo.FullName -Raw -Encoding UTF8
        $original = $contenido
        
        # Traducciones básicas
        $contenido = $contenido -replace 'Guardar', 'Desar'
        $contenido = $contenido -replace 'Cancelar', 'Cancel·lar'
        $contenido = $contenido -replace 'Agregar', 'Afegir'
        $contenido = $contenido -replace 'Aceptar', 'Acceptar'
        $contenido = $contenido -replace 'Confirmar', 'Confirmar'
        $contenido = $contenido -replace 'Buscar por', 'Cercar per'
        $contenido = $contenido -replace 'Ver detalles', 'Veure detalls'
        $contenido = $contenido -replace 'Ver QR', 'Veure QR'
        $contenido = $contenido -replace 'Descargar', 'Descarregar'
        $contenido = $contenido -replace 'Imprimir', 'Imprimir'
        $contenido = $contenido -replace 'Exportar', 'Exportar'
        $contenido = $contenido -replace 'Importar', 'Importar'
        $contenido = $contenido -replace 'Subir', 'Pujar'
        $contenido = $contenido -replace 'Actualizar', 'Actualitzar'
        $contenido = $contenido -replace 'Nuevo equipo', 'Nou equip'
        $contenido = $contenido -replace 'Nueva incidencia', 'Nova incidència'
        
        # Mensajes
        $contenido = $contenido -replace 'No se encontr', 'No s''ha trobat'
        $contenido = $contenido -replace 'No se pudo', 'No s''ha pogut'
        $contenido = $contenido -replace 'Cargando...', 'Carregant...'
        $contenido = $contenido -replace 'No hay datos', 'No hi ha dades'
        
        if ($contenido -ne $original) {
            Set-Content -Path $archivo.FullName -Value $contenido -Encoding UTF8 -NoNewline
            $cambios++
            Write-Host "Traducido: $($archivo.Name)" -ForegroundColor Cyan
        }
    }
    catch {
        Write-Host "Error en $($archivo.Name): $_" -ForegroundColor Red
    }
}

Write-Host "Completado. Archivos modificados: $cambios" -ForegroundColor Green
