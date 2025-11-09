import { useCallback } from 'react';
import QRCode from 'qrcode';
import { ref, uploadString } from 'firebase/storage';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { storage, db, auth } from '../../app/firebase';
import { generateQrPayload } from './qrParser';

interface QrGeneratorResult {
  qrUrl: string;
  qrPath: string;
}

async function logAudit(action: 'qr_generate' | 'qr_update', pcId: string) {
  try {
    await addDoc(collection(db, 'audits'), {
      action,
      target: { type: 'pc', id: pcId },
      by: auth.currentUser?.uid || null,
      at: serverTimestamp(),
      meta: { src: 'web', userAgent: navigator.userAgent }
    });
  } catch (e) {
    console.warn('audit log failed', e);
  }
}

export const useQrGenerator = () => {
  const generateAndUploadQr = useCallback(async (pcId: string, pcName?: string): Promise<QrGeneratorResult> => {
    try {
      // Generamos URL compatible web/móvil usando el esquema LFI://
      const qrContent = generateQrPayload('pc', pcId);
      
      // Generamos el QR como una imagen base64
      const qrDataUrl = await QRCode.toDataURL(qrContent, {
        errorCorrectionLevel: 'H', // Alta corrección de errores para mejor lectura
        margin: 2,
        width: 512, // Tamaño suficiente para buena calidad
        color: {
          dark: '#000000', // Color del QR
          light: '#ffffff' // Color de fondo
        }
      });

      // Si hay nombre de PC, añadirlo debajo del QR usando Canvas
      let finalImageUrl = qrDataUrl;
      if (pcName) {
        try {
          // Crear un canvas para combinar QR + texto
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('No se pudo obtener contexto del canvas');

          // Cargar la imagen del QR
          const qrImage = new Image();
          await new Promise((resolve, reject) => {
            qrImage.onload = resolve;
            qrImage.onerror = reject;
            qrImage.src = qrDataUrl;
          });

          // Configurar tamaño del canvas (QR + espacio para texto)
          const qrSize = qrImage.width;
          const textHeight = 60; // Espacio para el texto
          canvas.width = qrSize;
          canvas.height = qrSize + textHeight;

          // Fondo blanco
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Dibujar el QR
          ctx.drawImage(qrImage, 0, 0);

          // Configurar texto
          const fontSize = 32;
          ctx.font = `bold ${fontSize}px Arial, sans-serif`;
          ctx.fillStyle = '#000000';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Dibujar el nombre del PC centrado debajo del QR
          const textY = qrSize + (textHeight / 2);
          ctx.fillText(pcName, canvas.width / 2, textY);

          // Convertir canvas a data URL
          finalImageUrl = canvas.toDataURL('image/png');
        } catch (err) {
          console.warn('Error al añadir texto al QR, usando QR sin texto:', err);
          // Si falla, usamos el QR sin texto
        }
      }

      // Preparamos la ruta donde se guardará en Storage
      const qrPath = `qr-codes/${pcId}.png`;
      const qrRef = ref(storage, qrPath);

      // Subimos la imagen base64 a Firebase Storage
      await uploadString(qrRef, finalImageUrl, 'data_url');

      // Registramos la generación en audits
      await logAudit('qr_generate', pcId);

      // Retornamos tanto la URL del QR como su ruta en Storage
      return {
        qrUrl: finalImageUrl,
        qrPath: qrPath
      };
    } catch (error) {
      console.error('Error al generar o Pujar el QR:', error);
      throw new Error('No s\'ha pogut generar el código QR');
    }
  }, []);

  return { generateAndUploadQr };
};