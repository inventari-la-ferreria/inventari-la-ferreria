import pdfMake from 'pdfmake/build/pdfmake';
import type { TDocumentDefinitions, Content } from 'pdfmake/interfaces';
import { setupPdfMake } from '../lib/pdfMakeConfig';
import type { Incident } from '../shared/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

let pdfInitialized = false;
const ensurePdf = async () => {
  if (!pdfInitialized) {
    await setupPdfMake();
    pdfInitialized = true;
  }
};

export const generateIncidentReport = async (incident: Incident) => {
  await ensurePdf();

  const header: Content = { text: 'Informe de Incidencia', style: 'header' };
  const subheader: Content = { text: `ID: ${incident.id}`, style: 'subheader' };
  const metadataTable: Content = {
    table: {
      widths: ['auto', '*', 'auto', '*'],
      body: [
        ['Título', incident.title || '-', 'Prioridad', incident.priority || '-'],
        ['Estado', incident.status || '-', 'Tipo', incident.type || '-'],
        ['Categoría', incident.category || '-', 'PC', incident.pcId || '-'],
        ['Creada', format(incident.createdAt, "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es }), 'Reportada por', (incident.reportedByName || incident.reportedByEmail || '-')],
        ...(incident.resolvedAt ? [[
          'Resuelta', format(incident.resolvedAt, "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es }),
          'Resuelta por', incident.resolvedBy || '-'
        ]] : []),
      ]
    },
    layout: 'lightHorizontalLines',
    margin: [0, 10, 0, 10] as [number, number, number, number]
  };

  const descriptionBlock: Content = [
    { text: 'Descripción', style: 'sectionTitle', margin: [0, 10, 0, 4] as [number, number, number, number] },
    { text: incident.description || '-', margin: [0, 0, 0, 6] as [number, number, number, number] },
    ...(incident.resolutionNotes ? [
      { text: 'Notas de resolución', style: 'sectionTitle', margin: [0, 10, 0, 4] as [number, number, number, number] },
      { text: incident.resolutionNotes, margin: [0, 0, 0, 6] as [number, number, number, number] },
    ] : [])
  ];

  const commentsBlock: Content = [];
  if (incident.comments && incident.comments.length > 0) {
    commentsBlock.push(
      { text: 'Comentarios', style: 'sectionTitle', margin: [0, 10, 0, 6] as [number, number, number, number] }
    );
    
    incident.comments.forEach((comment) => {
      let commentDate = '-';
      try {
        if (comment.createdAt && comment.createdAt instanceof Date && !isNaN(comment.createdAt.getTime())) {
          commentDate = format(comment.createdAt, "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es });
        } else if (comment.createdAt) {
          // Si es un timestamp de Firestore, intentar convertirlo
          const date = new Date(comment.createdAt as any);
          if (!isNaN(date.getTime())) {
            commentDate = format(date, "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es });
          }
        }
      } catch (e) {
        console.warn('Error formateando fecha de comentario:', e);
      }
      
      const commentAuthor = comment.createdByName || comment.createdBy || 'Anónimo';
      
      commentsBlock.push({
        table: {
          widths: ['*'],
          body: [[
            {
              stack: [
                { text: `${commentAuthor} - ${commentDate}`, fontSize: 9, color: '#666', margin: [0, 0, 0, 2] as [number, number, number, number] },
                { text: comment.content || '', fontSize: 10 }
              ],
              margin: [4, 4, 4, 4] as [number, number, number, number]
            }
          ]]
        },
        layout: 'noBorders',
        margin: [0, 0, 0, 4] as [number, number, number, number]
      });
    });
  }

  const docDefinition: TDocumentDefinitions = {
    content: [header, subheader, metadataTable, ...descriptionBlock as any, ...commentsBlock as any],
    styles: {
      header: { fontSize: 18, bold: true, margin: [0, 0, 0, 4] },
      subheader: { fontSize: 10, color: '#666', margin: [0, 0, 0, 8] },
      sectionTitle: { bold: true }
    },
    defaultStyle: { fontSize: 11 }
  };

  pdfMake.createPdf(docDefinition).download(`Incidencia_${incident.id}.pdf`);
};

export default { generateIncidentReport };