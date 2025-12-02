import pdfMake from 'pdfmake/build/pdfmake';
import type { TDocumentDefinitions, Content } from 'pdfmake/interfaces';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../app/firebase';
import type { Pc, Component, Incident, IncidentComment } from '../shared/types';
import { setupPdfMake } from '../lib/pdfMakeConfig';

// Inicializar pdfMake con las fuentes
let pdfMakeInitialized = false;
const initializePdfMake = async () => {
  if (!pdfMakeInitialized) {
    await setupPdfMake();
    pdfMakeInitialized = true;
  }
};

const formatDate = (date: Date | null | undefined): string => {
  if (!date) return 'Sense data';
  return new Date(date).toLocaleDateString('ca-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatDateTime = (date: Date | null | undefined): string => {
  if (!date) return 'Sense data';
  return new Date(date).toLocaleString('ca-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    ok: 'Funcionant',
    maintenance: 'En Manteniment',
    down: 'Fora de Servei',
  };
  return labels[status] || status;
};

const getStatusColor = (status: string): string => {
  const colors: Record<string, string> = {
    ok: '#4CAF50',
    maintenance: '#FF9800',
    down: '#F44336',
  };
  return colors[status] || '#757575';
};

const getComponentTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    cpu: 'Processador',
    gpu: 'Targeta Gràfica',
    ram: 'Memòria RAM',
    storage: 'Emmagatzematge',
    motherboard: 'Placa Base',
    psu: 'Font d\'Alimentació',
    case: 'Carcassa',
    cooling: 'Refrigeració',
    peripheral: 'Perifèric',
    other: 'Altre',
  };
  return labels[type] || type;
};

export const generatePcReport = async (pc: Pc) => {
  try {
    // Inicializar pdfMake con las fuentes
    await initializePdfMake();

    // Obtener componentes del PC desde la colección principal
    const componentsSnapshot = await getDocs(
      query(
        collection(db, 'components'),
        where('pcId', '==', pc.id),
        where('status', '==', 'active')
      )
    );
    const components = componentsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Component[];

    // Ordenar componentes por tipo
    components.sort((a, b) => a.type.localeCompare(b.type));

    // Obtener incidencias del PC desde la subcolección
    const incidentsSnapshot = await getDocs(
      query(
        collection(db, `pcs/${pc.id}/incidents`)
      )
    );
    const incidents = incidentsSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        pcId: pc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt) || null,
        updatedAt: data.updatedAt?.toDate?.() || new Date(data.updatedAt) || null,
        resolvedAt: data.resolvedAt?.toDate?.() || (data.resolvedAt ? new Date(data.resolvedAt) : null),
        // Normalizar fechas de comentarios si existen
        comments: Array.isArray(data.comments)
          ? (data.comments as any[]).map((c) => ({
            ...c,
            createdAt: c?.createdAt?.toDate?.() || (c?.createdAt ? new Date(c.createdAt) : null),
          })) as IncidentComment[]
          : [],
      };
    }) as Incident[];

    // Ordenar incidencias por fecha (más recientes primero)
    incidents.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });

    // Log para depuración
    console.log('PDF Report - PC:', pc.tag);
    console.log('PDF Report - Accesorios encontrados:', components.length);
    console.log('PDF Report - Incidencias encontradas:', incidents.length);

    const docDefinition: TDocumentDefinitions = {
      pageSize: 'A4',
      pageMargins: [40, 80, 40, 60],

      header: (currentPage, pageCount) => {
        return {
          margin: [40, 20, 40, 0],
          columns: [
            {
              width: '*',
              stack: [
                {
                  text: 'IES La Ferreria',
                  style: 'headerTitle',
                },
                {
                  text: 'Sistema d\'Inventari',
                  style: 'headerSubtitle',
                },
              ],
            },
            {
              width: 'auto',
              text: `Pàgina ${currentPage} de ${pageCount}`,
              style: 'pageNumber',
              alignment: 'right',
            },
          ],
        };
      },

      footer: () => {
        return {
          margin: [40, 10, 40, 0],
          columns: [
            {
              text: `Generat el ${formatDateTime(new Date())}`,
              fontSize: 8,
              color: '#666666',
            },
            {
              text: `laferreria-inventari`,
              fontSize: 8,
              color: '#666666',
              alignment: 'right',
            },
          ],
        };
      },

      content: [
        // Portada
        {
          text: 'INFORME D\'EQUIP',
          style: 'title',
          margin: [0, 0, 0, 10],
        },
        {
          canvas: [
            {
              type: 'line',
              x1: 0,
              y1: 0,
              x2: 515,
              y2: 0,
              lineWidth: 3,
              lineColor: '#6750A4',
            },
          ],
          margin: [0, 0, 0, 20],
        },

        // Información principal del PC
        {
          style: 'section',
          table: {
            widths: ['30%', '70%'],
            body: [
              [
                {
                  text: 'TAG:',
                  style: 'labelBold',
                  fillColor: '#EADDFF',
                },
                {
                  text: pc.tag || 'Sense TAG',
                  style: 'value',
                },
              ],
              [
                {
                  text: 'Estat:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: getStatusLabel(pc.status),
                  color: getStatusColor(pc.status),
                  bold: true,
                },
              ],
              [
                {
                  text: 'Ubicació:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: pc.location || 'Sense ubicació',
                  style: 'value',
                },
              ],
              [
                {
                  text: 'Responsable:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: pc.owner || 'Sense responsable',
                  style: 'value',
                },
              ],
              // ✨ Número SACE si existe
              ...((pc as any).saceNumber ? [[
                {
                  text: 'Número SACE:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: (pc as any).saceNumber,
                  style: 'value',
                  fontSize: 10,
                  characterSpacing: 1,
                },
              ]] : []),
              [
                {
                  text: 'Última actualització:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: formatDate(pc.updatedAt),
                  style: 'value',
                },
              ],
              // ✨ Versión del Agente
              ...((pc as any).updateStatus?.message ? [[
                {
                  text: 'Versió Agent:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: (() => {
                    const msg = (pc as any).updateStatus.message;
                    const match = msg.match(/v\d+\.\d+\.\d+/);
                    return match ? match[0] : msg;
                  })(),
                  style: 'value',
                },
              ]] : []),
              // ✨ Modo Examen
              [
                {
                  text: 'Mode Examen:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: (pc as any).examMode ? 'ACTIVAT' : 'Desactivat',
                  style: 'value',
                  color: (pc as any).examMode ? '#D32F2F' : '#388E3C',
                  bold: (pc as any).examMode,
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => '#E0E0E0',
            vLineColor: () => '#E0E0E0',
          },
          margin: [0, 0, 0, 20],
        } as Content,

        // Especificaciones técnicas
        {
          text: 'ESPECIFICACIONS TÈCNIQUES',
          style: 'sectionTitle',
          margin: [0, 10, 0, 10],
        },
        {
          style: 'section',
          table: {
            widths: ['30%', '70%'],
            body: [
              [
                {
                  text: 'CPU:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: pc.cpu || 'No especificat',
                  style: 'value',
                },
              ],
              [
                {
                  text: 'GPU:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: pc.gpu || 'No especificat',
                  style: 'value',
                },
              ],
              [
                {
                  text: 'RAM:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: pc.ram_gb ? `${pc.ram_gb} GB` : 'No especificat',
                  style: 'value',
                },
              ],
              [
                {
                  text: 'Emmagatzematge:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: pc.storage_capacity_gb && pc.storage_type
                    ? `${pc.storage_capacity_gb} GB (${pc.storage_type})`
                    : pc.storage_capacity_gb
                      ? `${pc.storage_capacity_gb} GB`
                      : 'No especificat',
                  style: 'value',
                },
              ],
              [
                {
                  text: 'Model:',
                  style: 'labelBold',
                  fillColor: '#F5F5F5',
                },
                {
                  text: pc.brand_model || 'No especificat',
                  style: 'value',
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => '#E0E0E0',
            vLineColor: () => '#E0E0E0',
          },
          margin: [0, 0, 0, 20],
        } as Content,

        // Accesorios
        {
          text: 'ACCESSORIS',
          style: 'sectionTitle',
          margin: [0, 10, 0, 10],
        },
        components.length > 0
          ? {
            style: 'section',
            table: {
              widths: ['25%', '40%', '20%', '15%'],
              headerRows: 1,
              body: [
                [
                  { text: 'Tipus', style: 'tableHeader', fillColor: '#6750A4', color: 'white' },
                  { text: 'Nom', style: 'tableHeader', fillColor: '#6750A4', color: 'white' },
                  { text: 'Marca', style: 'tableHeader', fillColor: '#6750A4', color: 'white' },
                  { text: 'Estat', style: 'tableHeader', fillColor: '#6750A4', color: 'white' },
                ],
                ...components.map((component, index) => [
                  {
                    text: getComponentTypeLabel(component.type),
                    fillColor: index % 2 === 0 ? '#F9F9F9' : 'white',
                  },
                  {
                    text: component.name || '-',
                    fillColor: index % 2 === 0 ? '#F9F9F9' : 'white',
                  },
                  {
                    text: component.vendor || '-',
                    fillColor: index % 2 === 0 ? '#F9F9F9' : 'white',
                  },
                  {
                    text: getStatusLabel(component.status || 'active'),
                    color: getStatusColor(component.status || 'ok'),
                    fillColor: index % 2 === 0 ? '#F9F9F9' : 'white',
                  },
                ]),
              ],
            },
            layout: {
              hLineWidth: () => 1,
              vLineWidth: () => 1,
              hLineColor: () => '#E0E0E0',
              vLineColor: () => '#E0E0E0',
            },
            margin: [0, 0, 0, 20],
          }
          : {
            text: 'No hi ha accessoris registrats',
            style: 'emptyState',
            margin: [0, 0, 0, 20],
          },

        // Incidencias
        {
          text: 'HISTORIAL D\'INCIDÈNCIES',
          style: 'sectionTitle',
          margin: [0, 10, 0, 10],
        },
        incidents.length > 0
          ? ({
            stack: incidents.map((incident, index) => ({
              stack: [
                {
                  columns: [
                    {
                      width: '*',
                      text: `Incidència #${incidents.length - index}`,
                      style: 'incidentTitle',
                    },
                    {
                      width: 'auto',
                      text: formatDate(incident.createdAt),
                      style: 'incidentDate',
                    },
                  ],
                  margin: [0, 0, 0, 5],
                },
                {
                  text: incident.description || 'Sense descripció',
                  style: 'incidentDescription',
                  margin: [0, 0, 0, 5],
                },
                {
                  columns: [
                    {
                      width: '50%',
                      text: [
                        { text: 'Reportat per: ', bold: true },
                        { text: incident.reportedByName || incident.createdBy || 'Desconegut' },
                      ],
                      fontSize: 9,
                    },
                    {
                      width: '50%',
                      text: [
                        { text: 'Estat: ', bold: true },
                        {
                          text: incident.resolvedAt ? 'Resolta' : 'Pendent',
                          color: incident.resolvedAt ? '#4CAF50' : '#FF9800',
                        },
                      ],
                      fontSize: 9,
                    },
                  ],
                },
                incident.resolvedAt
                  ? {
                    text: [
                      { text: 'Resuelta el: ', bold: true },
                      { text: formatDate(incident.resolvedAt) },
                      incident.resolvedBy ? ` por ${incident.resolvedBy}` : '',
                    ],
                    fontSize: 9,
                    color: '#666666',
                    margin: [0, 3, 0, 0],
                  }
                  : {},
                // Comentarios de la incidencia (si existen)
                (incident.comments && incident.comments.length > 0)
                  ? {
                    margin: [0, 8, 0, 0],
                    stack: [
                      { text: 'Comentaris', style: 'incidentTitle', margin: [0, 0, 0, 4] },
                      ...incident.comments.map((comment) => ({
                        margin: [0, 0, 0, 4],
                        table: {
                          widths: ['*'],
                          body: [[
                            {
                              margin: [6, 4, 6, 4],
                              stack: [
                                {
                                  text:
                                    `${(comment.createdByName || comment.createdBy || 'Anònim')} - ${formatDateTime(
                                      comment.createdAt || undefined,
                                    )}`,
                                  fontSize: 9,
                                  color: '#666',
                                  margin: [0, 0, 0, 2],
                                },
                                { text: comment.content || '', fontSize: 10 },
                              ],
                            },
                          ]],
                        },
                        layout: 'noBorders',
                      })),
                    ],
                  }
                  : {},
                {
                  canvas: [
                    {
                      type: 'line',
                      x1: 0,
                      y1: 5,
                      x2: 515,
                      y2: 5,
                      lineWidth: 1,
                      lineColor: '#E0E0E0',
                    },
                  ],
                  margin: [0, 10, 0, index < incidents.length - 1 ? 10 : 0],
                },
              ],
            })),
          } as Content)
          : {
            text: 'No hi ha incidències registrades',
            style: 'emptyState',
          },
      ],

      styles: {
        title: {
          fontSize: 24,
          bold: true,
          color: '#6750A4',
        },
        headerTitle: {
          fontSize: 14,
          bold: true,
          color: '#6750A4',
        },
        headerSubtitle: {
          fontSize: 10,
          color: '#666666',
          margin: [0, 2, 0, 0],
        },
        pageNumber: {
          fontSize: 9,
          color: '#666666',
        },
        sectionTitle: {
          fontSize: 16,
          bold: true,
          color: '#333333',
        },
        section: {
          margin: [0, 0, 0, 10],
        },
        labelBold: {
          bold: true,
          fontSize: 11,
        },
        value: {
          fontSize: 11,
        },
        tableHeader: {
          bold: true,
          fontSize: 11,
          alignment: 'center',
        },
        emptyState: {
          fontSize: 11,
          color: '#999999',
          italics: true,
          alignment: 'center',
          margin: [0, 10, 0, 10],
        },
        incidentTitle: {
          fontSize: 12,
          bold: true,
          color: '#333333',
        },
        incidentDate: {
          fontSize: 10,
          color: '#666666',
        },
        incidentDescription: {
          fontSize: 10,
          color: '#333333',
        },
      },

      defaultStyle: {
        font: 'Roboto',
      },
    };

    pdfMake.createPdf(docDefinition).download(`Informe_${pc.tag || pc.id}.pdf`);
  } catch (error) {
    console.error('Error en generar el PDF:', error);
    throw error;
  }
};
