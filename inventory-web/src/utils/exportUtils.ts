import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { Asset, AssetSpecs } from '../shared/types';

// Helper to safely get specs properties
const getSpecValue = (specs: AssetSpecs | undefined, key: string): string | number => {
    if (!specs) return '';
    return (specs as any)[key] || '';
};

// Helper para determinar si es un PC
const isPc = (item: any) => 'isPc' in item && item.isPc;

// Helper para formatear estado
const formatStatus = (status: string) => {
    const statusMap: Record<string, string> = {
        'ok': 'OK',
        'down': 'Avariat',
        'maintenance': 'Manteniment',
        'retired': 'Baixa',
        'OK': 'OK',
        'BROKEN': 'Avariat',
        'REPAIR': 'Reparació',
        'MISSING': 'Desaparegut',
        'OBSOLETE': 'Obsolet'
    };
    return statusMap[status] || status;
};

export const exportToPDF = (assets: Asset[], filters?: any) => {
    const doc = new jsPDF('landscape'); // Modo horizontal para más espacio

    // Título
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Informe d\'Inventari', 14, 15);
    
    // Fecha
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Data: ${new Date().toLocaleDateString('ca-ES', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    })}`, 14, 22);

    // Filtros aplicados
    let startY = 28;
    if (filters && Object.keys(filters).length > 0) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('Filtres aplicats:', 14, startY);
        doc.setFont('helvetica', 'normal');
        startY += 5;

        const filterLines: string[] = [];
        if (filters.deviceType) filterLines.push(`Tipus: ${filters.deviceType}`);
        if (filters.status) filterLines.push(`Estat: ${formatStatus(filters.status)}`);
        if (filters.room) filterLines.push(`Aula/Espai: ${filters.room}`);
        if (filters.responsible) filterLines.push(`Responsable: ${filters.responsible}`);
        if (filters.ram) filterLines.push(`RAM: ${filters.ram} GB`);
        if (filters.os) filterLines.push(`SO: ${filters.os}`);
        if (filters.startDate) filterLines.push(`Des de: ${new Date(filters.startDate).toLocaleDateString('ca-ES')}`);
        if (filters.endDate) filterLines.push(`Fins a: ${new Date(filters.endDate).toLocaleDateString('ca-ES')}`);

        filterLines.forEach((line, index) => {
            doc.text(`  • ${line}`, 14, startY + (index * 5));
        });
        startY += filterLines.length * 5 + 3;
    }

    // Resumen estadístico
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total d'elements: ${assets.length}`, 14, startY);
    startY += 7;

    // Preparar datos de la tabla
    const tableColumn = [
        "ID SACE", 
        "Tipus", 
        "Marca / Model", 
        "Ubicació", 
        "Responsable", 
        "Estat",
        "Data Alta"
    ];
    
    const tableRows = assets.map(asset => {
        const isPC = isPc(asset);
        const item = asset as any;
        
        return [
            isPC ? (item.saceNumber || item.tag || '-') : (item.saceId || '-'),
            isPC ? 'PC' : (item.deviceType || '-'),
            isPC ? (item.brand_model || '-') : `${item.brand || ''} ${item.model || ''}`.trim() || '-',
            isPC ? (item.location || '-') : (item.room || '-'),
            item.owner || '-',
            formatStatus(item.status || '-'),
            item.createdAt ? new Date(item.createdAt).toLocaleDateString('ca-ES') : '-'
        ];
    });

    // Generar tabla
    autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: startY,
        styles: { 
            fontSize: 8,
            cellPadding: 2,
        },
        headStyles: { 
            fillColor: [66, 66, 66],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            halign: 'center'
        },
        alternateRowStyles: {
            fillColor: [245, 245, 245]
        },
        columnStyles: {
            0: { cellWidth: 30, halign: 'left' },
            1: { cellWidth: 25, halign: 'center' },
            2: { cellWidth: 60 },
            3: { cellWidth: 45 },
            4: { cellWidth: 45 },
            5: { cellWidth: 30, halign: 'center' },
            6: { cellWidth: 30, halign: 'center' }
        },
        margin: { left: 14, right: 14 },
        didDrawPage: function (data) {
            // Footer con número de página
            const pageCount = (doc as any).internal.getNumberOfPages();
            doc.setFontSize(8);
            doc.setFont('helvetica', 'normal');
            doc.text(
                `Pàgina ${data.pageNumber} de ${pageCount}`,
                doc.internal.pageSize.getWidth() / 2,
                doc.internal.pageSize.getHeight() - 10,
                { align: 'center' }
            );
        }
    });

    doc.save(`inventari_report_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportToExcel = (assets: Asset[]) => {
    const worksheet = XLSX.utils.json_to_sheet(assets.map(asset => {
        const isPC = isPc(asset);
        const item = asset as any;
        
        if (isPC) {
            return {
                'ID SACE': item.saceNumber || item.tag || '',
                'Tipus': 'PC',
                'Marca/Model': item.brand_model || '',
                'Ubicació': item.location || '',
                'Responsable': item.owner || '',
                'Estat': formatStatus(item.status),
                'CPU': item.cpu || '',
                'GPU': item.gpu || '',
                'RAM (GB)': item.ram_gb || '',
                'Emmagatzematge': `${item.storage_capacity_gb || ''}GB ${item.storage_type || ''}`.trim(),
                'Data Alta': item.createdAt ? new Date(item.createdAt).toLocaleDateString('ca-ES') : '',
                'Última Actualització': item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('ca-ES') : ''
            };
        } else {
            return {
                'ID SACE': item.saceId || '',
                'Tipus': item.deviceType || '',
                'Marca': item.brand || '',
                'Model': item.model || '',
                'N/S': item.serialNumber || '',
                'Aula': item.room || '',
                'Edifici': item.building || '',
                'Responsable': item.owner || '',
                'Estat': formatStatus(item.status),
                'RAM (GB)': getSpecValue(item.specs, 'ramGB'),
                'Emmagatzematge': getSpecValue(item.specs, 'storage'),
                'Processador': getSpecValue(item.specs, 'cpu'),
                'GPU': getSpecValue(item.specs, 'gpu'),
                'SO': getSpecValue(item.specs, 'os'),
                'Data Alta': item.createdAt ? new Date(item.createdAt).toLocaleDateString('ca-ES') : '',
                'Última Actualització': item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('ca-ES') : ''
            };
        }
    }));

    // Ajustar ancho de columnas
    const cols = [
        { wch: 15 }, // ID SACE
        { wch: 12 }, // Tipus
        { wch: 25 }, // Marca/Model
        { wch: 20 }, // Ubicació
        { wch: 20 }, // Responsable
        { wch: 12 }, // Estat
        { wch: 30 }, // CPU/Processador
        { wch: 15 }, // GPU
        { wch: 10 }, // RAM
        { wch: 20 }, // Emmagatzematge
        { wch: 15 }, // SO
        { wch: 15 }, // Data Alta
        { wch: 15 }  // Última Actualització
    ];
    worksheet['!cols'] = cols;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Inventari");
    XLSX.writeFile(workbook, `inventari_report_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const exportToCSV = (assets: Asset[]) => {
    const headers = ['ID SACE', 'Tipus', 'Marca/Model', 'Ubicació', 'Responsable', 'Estat', 'CPU', 'GPU', 'RAM (GB)', 'Emmagatzematge', 'SO', 'N/S', 'Data Alta', 'Última Actualització'];

    const csvContent = [
        headers.join(','),
        ...assets.map(asset => {
            const isPC = isPc(asset);
            const item = asset as any;
            
            if (isPC) {
                return [
                    item.saceNumber || item.tag || '',
                    'PC',
                    item.brand_model || '',
                    item.location || '',
                    item.owner || '',
                    formatStatus(item.status),
                    item.cpu || '',
                    item.gpu || '',
                    item.ram_gb || '',
                    `${item.storage_capacity_gb || ''}GB ${item.storage_type || ''}`.trim(),
                    '',
                    '',
                    item.createdAt ? new Date(item.createdAt).toLocaleDateString('ca-ES') : '',
                    item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('ca-ES') : ''
                ];
            } else {
                return [
                    item.saceId || '',
                    item.deviceType || '',
                    `${item.brand || ''} ${item.model || ''}`.trim(),
                    item.room || '',
                    item.owner || '',
                    formatStatus(item.status),
                    getSpecValue(item.specs, 'cpu'),
                    getSpecValue(item.specs, 'gpu'),
                    getSpecValue(item.specs, 'ramGB'),
                    getSpecValue(item.specs, 'storage'),
                    getSpecValue(item.specs, 'os'),
                    item.serialNumber || '',
                    item.createdAt ? new Date(item.createdAt).toLocaleDateString('ca-ES') : '',
                    item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('ca-ES') : ''
                ];
            }
        }).map(row => row.map(field => `"${String(field || '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' }); // BOM para Excel
    const link = document.createElement('a');
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `inventari_report_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};
