import { useCallback } from 'react';
import { generateQrDataUrl, uploadQrToStorage } from '../../../services/qrs';

interface QrGeneratorResult {
  qrUrl: string;
  qrPath: string;
}

export const useQrGenerator = () => {
  const generateAndUploadQr = useCallback(async (pcId: string): Promise<QrGeneratorResult> => {
    try {
      const qrContent = `inslaferreria-inventory://pc/${pcId}`;
      const qrDataUrl = await generateQrDataUrl(qrContent);
  const { path: qrPath } = await uploadQrToStorage(pcId, qrDataUrl);
      // Devolvemos la dataUrl (para previsualizar) y la ruta en Storage
      return { qrUrl: qrDataUrl, qrPath };
    } catch (error) {
      console.error('Error al generar o Pujar el QR:', error);
      throw new Error('No s\'ha pogut generar el código QR');
    }
  }, []);

  return { generateAndUploadQr };
};