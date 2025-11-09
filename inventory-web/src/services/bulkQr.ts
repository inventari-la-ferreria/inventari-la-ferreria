import JSZip from 'jszip';
import QRCode from 'qrcode';
import { generateQrPayload } from '../qr/parser';

/**
 * Genera un QR con el nombre del PC incluido en la imagen
 */
async function generateQrWithName(pcId: string, pcName: string): Promise<Blob> {
  // Generar QR base
  const qrContent = generateQrPayload('pc', pcId);
  const qrDataUrl = await QRCode.toDataURL(qrContent, {
    errorCorrectionLevel: 'H',
    margin: 2,
    width: 512,
    color: {
      dark: '#000000',
      light: '#ffffff'
    }
  });

  // Crear canvas para añadir texto
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear canvas');

  // Cargar imagen QR
  const qrImg = new Image();
  await new Promise((resolve, reject) => {
    qrImg.onload = resolve;
    qrImg.onerror = reject;
    qrImg.src = qrDataUrl;
  });

  // Configurar canvas (QR + espacio para texto)
  const qrSize = 512;
  const textHeight = 60;
  canvas.width = qrSize;
  canvas.height = qrSize + textHeight;

  // Fondo blanco
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Dibujar QR
  ctx.drawImage(qrImg, 0, 0, qrSize, qrSize);

  // Dibujar texto
  ctx.font = 'bold 32px Arial';
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pcName, canvas.width / 2, qrSize + (textHeight / 2));

  // Convertir a Blob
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

  // Generar todos los QRs con sus nombres
  for (const pc of pcs) {
    try {
      const qrBlob = await generateQrWithName(pc.id, pc.tag);
      folder.file(`${pc.tag}.png`, qrBlob);
    } catch (error) {
      console.error(`Error generando QR para ${pc.tag}:`, error);
    }
  }

  // Generar y descargar ZIP
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `qr-codes-${new Date().toISOString().split('T')[0]}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
