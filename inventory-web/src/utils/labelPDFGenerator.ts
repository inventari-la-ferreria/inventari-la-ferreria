import pdfMake from '../lib/pdfMakeConfig';
import QRCode from 'qrcode';

export interface LabelConfig {
  idActivo: string;
  qrData: string;
  centro?: string;
  aula?: string;
}

export interface LabelPrintOptions {
  widthCm?: number;
  heightCm?: number;
  marginCm?: number;
  labelsPerRow?: number;
}

const cmToPoints = (cm: number): number => cm * 28.3465;

export const generateQRDataURL = async (data: string): Promise<string> => {
  try {
    return await QRCode.toDataURL(data, {
      width: 300,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
    return '';
  }
};

export const generateLabelsPDF = async (
  labels: LabelConfig[],
  options: LabelPrintOptions = {}
) => {
  const {
    widthCm = 7,
    heightCm = 3.5,
    marginCm = 0.5,
    labelsPerRow = 2
  } = options;

  const labelWidth = cmToPoints(widthCm);
  const labelHeight = cmToPoints(heightCm);
  const margin = cmToPoints(marginCm);
  const qrSize = cmToPoints(2.5);

  const gap = cmToPoints(0.2);

  // Generate QR codes
  const labelsWithQR = await Promise.all(
    labels.map(async (label) => ({
      ...label,
      qrImage: await generateQRDataURL(label.qrData)
    }))
  );

  // Build PDF content - usando tabla con todas las etiquetas
  const tableBody: any[][] = [];
  const tableHeights: number[] = [];

  for (let i = 0; i < labelsWithQR.length; i += labelsPerRow) {
    // Add spacer row if not first row
    if (i > 0) {
      const spacerRow = [];
      const totalCols = labelsPerRow + (labelsPerRow - 1);
      for (let k = 0; k < totalCols; k++) {
        spacerRow.push({ text: '', border: [false, false, false, false] });
      }
      tableBody.push(spacerRow);
      tableHeights.push(gap);
    }

    const rowData = [];
    for (let j = 0; j < labelsPerRow; j++) {
      const label = labelsWithQR[i + j];

      // Add label cell
      if (label) {
        rowData.push({
          stack: [
            {
              columns: [
                {
                  image: label.qrImage,
                  width: qrSize,
                  height: qrSize,
                  margin: [0, 0, 0, 0]
                },
                {
                  stack: [
                    {
                      text: [
                        {
                          text: 'ID_Actiu: ',
                          fontSize: 9,
                          color: '#2c2c2c',
                          bold: false
                        },
                        {
                          text: label.idActivo,
                          fontSize: 10.5,
                          color: '#000000',
                          bold: true
                        }
                      ],
                      margin: [0, 0, 0, 3]
                    },
                    {
                      text: label.centro || 'INSTITUT LA FERRERIA',
                      fontSize: 8,
                      color: '#000000',
                      bold: true
                    }
                  ],
                  width: '*',
                  margin: [cmToPoints(0.3), 0, 0, 0]
                }
              ],
              columnGap: 0
            }
          ],
          border: [true, true, true, true],
          borderColor: ['#000000', '#000000', '#000000', '#000000'],
          fillColor: '#FFFFFF',
          margin: [cmToPoints(0.35), cmToPoints(0.45), cmToPoints(0.35), cmToPoints(0.45)]
        });
      } else {
        // Celda vacía si no hay más etiquetas
        rowData.push({ text: '', border: [false, false, false, false] });
      }

      // Add spacer column if not last column
      if (j < labelsPerRow - 1) {
        rowData.push({ text: '', border: [false, false, false, false] });
      }
    }
    tableBody.push(rowData);
    tableHeights.push(labelHeight);
  }

  // Calculate widths including spacers
  const tableWidths: (string | number)[] = [];
  for (let j = 0; j < labelsPerRow; j++) {
    tableWidths.push(labelWidth);
    if (j < labelsPerRow - 1) {
      tableWidths.push(gap);
    }
  }

  const content = [
    {
      table: {
        widths: tableWidths,
        heights: tableHeights,
        body: tableBody
      },
      layout: {
        paddingLeft: () => 0,
        paddingRight: () => 0,
        paddingTop: () => 0,
        paddingBottom: () => 0,
        hLineWidth: () => 1,
        vLineWidth: () => 1,
        hLineColor: () => 'black',
        vLineColor: () => 'black'
      }
    }
  ];

  const docDefinition = {
    pageSize: 'A4',
    pageMargins: [margin, margin, margin, margin],
    content: content,
    defaultStyle: {
      font: 'Roboto'
    }
  };

  return pdfMake.createPdf(docDefinition as any);
};

export const downloadLabelsPDF = async (
  labels: LabelConfig[],
  options?: LabelPrintOptions,
  filename = 'etiquetas-inventario.pdf'
) => {
  const pdf = await generateLabelsPDF(labels, options);
  pdf.download(filename);
};

export const openLabelsPDF = async (
  labels: LabelConfig[],
  options?: LabelPrintOptions
) => {
  const pdf = await generateLabelsPDF(labels, options);
  pdf.open();
};
