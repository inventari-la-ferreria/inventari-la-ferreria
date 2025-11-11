import QRCode from 'qrcode';

export const generateQrDataUrl = async (text: string) => {
  return QRCode.toDataURL(text, { type: 'image/png' });
};

// Función legacy mantenida por compatibilidad (ya no sube a Storage)
export const uploadQrToStorage = async (pcId: string, dataUrl: string) => {
  console.warn('uploadQrToStorage: Firebase Storage deshabilitado, retornando datos locales');
  // Retornar solo path virtual sin subir nada
  const path = `qrs/${pcId}.png`;
  return { path, url: dataUrl };
};

export default { generateQrDataUrl, uploadQrToStorage };
