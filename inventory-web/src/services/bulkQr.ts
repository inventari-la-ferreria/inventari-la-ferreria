import JSZip from 'jszip';
import QRCode from 'qrcode';
import { generateQrPayload } from '../qr/parser';

// Genera etiqueta con QR a la izquierda y texto a la derecha (modelo nuevo)
async function generateLabelWithQr(pcId: string, pcTag: string): Promise<Blob> {
  const qrContent = generateQrPayload('pc', pcId);
  const qrDataUrl = await QRCode.toDataURL(qrContent, {
    width: 300,
    margin: 1,
    errorCorrectionLevel: 'H',
    color: { dark: '#000000', light: '#FFFFFF' }
  });

  const dpi = 118; // px per cm aprox (buena calidad impresión)
  const widthPx = 7 * dpi;   // 7 cm
  const heightPx = 3.5 * dpi; // 3.5 cm
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear canvas');

  // Fondo y borde
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, widthPx, heightPx);
  ctx.strokeStyle = '#d0d0d0';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, widthPx, heightPx);

  // Cargar QR
  const qrImg = new Image();
  qrImg.src = qrDataUrl;
  await new Promise((resolve, reject) => {
    qrImg.onload = resolve;
    qrImg.onerror = reject;
  });

  // Dibujar QR a la izquierda
  const qrSize = 2.5 * dpi; // 2.5 cm
  const qrMargin = 0.4 * dpi;
  const qrY = (heightPx - qrSize) / 2;
  ctx.drawImage(qrImg, qrMargin, qrY, qrSize, qrSize);

  // Texto a la derecha
  const textX = qrMargin + qrSize + 0.3 * dpi;
  const textY = heightPx / 2;

  ctx.textBaseline = 'middle';
  ctx.font = `${Math.floor(dpi * 0.32)}px Arial`;
  ctx.fillStyle = '#2c2c2c';
  const labelText = 'ID_Actiu: ';
  const labelWidth = ctx.measureText(labelText).width;
  ctx.fillText(labelText, textX, textY - dpi * 0.28);

  ctx.font = `bold ${Math.floor(dpi * 0.35)}px Arial`;
  ctx.fillStyle = '#000000';
  ctx.fillText(pcTag || pcId, textX + labelWidth, textY - dpi * 0.28);

  ctx.font = `bold ${Math.floor(dpi * 0.28)}px Arial`;
  ctx.fillStyle = '#000000';
  ctx.fillText('INSTITUT LA FERRERIA', textX, textY + dpi * 0.28);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo convertir canvas a blob'));
    }, 'image/png');
  });
}

/**
 * Descarga todos los QRs en un archivo ZIP
 * @param pcs Array de PCs con id y tag
 */
export async function downloadAllQrs(pcs: Array<{ id: string; tag: string }>) {
  const zip = new JSZip();
  const folder = zip.folder('qr-codes');
  
  if (!folder) throw new Error('No se pudo crear la carpeta ZIP');

  // Generar todas las etiquetas con el modelo nuevo
  for (const pc of pcs) {
    try {
      const labelBlob = await generateLabelWithQr(pc.id, pc.tag);
      folder.file(`etiqueta-${pc.tag}.png`, labelBlob);
    } catch (error) {
      console.error(`Error generando QR para ${pc.tag}:`, error);
    }
  }

  // Generar y descargar ZIP
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `etiquetes-qr-${new Date().toISOString().split('T')[0]}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
