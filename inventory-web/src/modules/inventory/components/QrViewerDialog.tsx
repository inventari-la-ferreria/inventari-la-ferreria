import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Box,
  Typography,
  Button,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon, Download as DownloadIcon, Refresh as RefreshIcon } from '@mui/icons-material';
import { ref, getDownloadURL } from 'firebase/storage';
import { storage } from '../../../app/firebase';
import { generateQrDataUrl } from '../../../services/qrs';
import { generateQrPayload } from '../../../qr/parser';
import QRCode from 'qrcode';


interface QrViewerDialogProps {
  open: boolean;
  onClose: () => void;
  pcId: string;
  pcTag: string;
  qrPath?: string;
  pcName?: string; // Nuevo: nombre descriptivo del PC
  pcType?: string; // Nuevo: tipo de PC (opcional)
}

export const QrViewerDialog = ({ open, onClose, pcId, pcTag, qrPath, pcName, pcType }: QrViewerDialogProps) => {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);

  useEffect(() => {
    const loadQrImage = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (!qrPath) {
          // Si no existe qrPath en Firestore, generamos el QR en el cliente al vuelo
          const content = generateQrPayload('pc', pcId);
          const dataUrl = await generateQrDataUrl(content);
          setQrUrl(dataUrl);
          setIsLoading(false);
          return;
        }

        const url = await getDownloadURL(ref(storage, qrPath));
        setQrUrl(url);
      } catch (err) {
        console.error('Error al cargar el QR:', err);
        setError('No s\'ha pogut cargar el código QR');
      } finally {
        setIsLoading(false);
      }
    };

    console.debug('QrViewerDialog open=', open, 'qrPath=', qrPath);
    // Llamamos siempre al loader cuando el diálogo se abre. El loader internamente
    // maneja el caso en que no existe `qrPath` y marcará el error y quitará el spinner.
    if (open) {
      loadQrImage();
    }

    return () => {
      setQrUrl(null);
      setError(null);
    };
  }, [open, qrPath]);

  // Descarga etiqueta con formato físico (QR a la izquierda, texto a la derecha)
  const handleDownload = async () => {
    try {
      // Generar QR code
      const qrContent = generateQrPayload('pc', pcId);
      const qrDataUrl = await QRCode.toDataURL(qrContent, {
        width: 300,
        margin: 1,
        color: { dark: '#000000', light: '#FFFFFF' }
      });

      // Crear canvas con formato de etiqueta física: 7cm x 3.5cm
      const dpi = 118; // pixels por cm para buena calidad de impresión
      const widthPx = 7 * dpi;
      const heightPx = 3.5 * dpi;
      const canvas = document.createElement('canvas');
      canvas.width = widthPx;
      canvas.height = heightPx;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No s\'ha pogut crear el contexto de canvas');

      // Fondo blanco
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, widthPx, heightPx);

      // Borde gris claro
      ctx.strokeStyle = '#d0d0d0';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, widthPx, heightPx);

      // Cargar imagen QR
      const qrImg = new window.Image();
      qrImg.src = qrDataUrl;
      await new Promise((resolve, reject) => {
        qrImg.onload = resolve;
        qrImg.onerror = reject;
      });

      // Dibujar QR a la izquierda (2.5cm x 2.5cm)
      const qrSize = 2.5 * dpi;
      const qrMargin = 0.4 * dpi;
      const qrY = (heightPx - qrSize) / 2;
      ctx.drawImage(qrImg, qrMargin, qrY, qrSize, qrSize);

      // Texto a la derecha
      const textX = qrMargin + qrSize + 0.3 * dpi;
      const textY = heightPx / 2;

      // Línea 1: "ID_Actiu: " (normal) + pcTag (bold)
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.floor(dpi * 0.32)}px Arial`;
      ctx.fillStyle = '#2c2c2c';
      const labelText = 'ID_Actiu: ';
      const labelWidth = ctx.measureText(labelText).width;
      ctx.fillText(labelText, textX, textY - dpi * 0.28);

      ctx.font = `bold ${Math.floor(dpi * 0.35)}px Arial`;
      ctx.fillStyle = '#000000';
      ctx.fillText(pcTag || pcId, textX + labelWidth, textY - dpi * 0.28);

      // Línea 2: Centro (bold) - ajustado para caber
      ctx.font = `bold ${Math.floor(dpi * 0.28)}px Arial`;
      ctx.fillStyle = '#000000';
      ctx.fillText('INSTITUT LA FERRERIA', textX, textY + dpi * 0.28);

      // Descargar imagen
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `etiqueta-${pcTag || pcId}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }, 'image/png');
    } catch (err) {
      console.error('Error al Descarregar el QR:', err);
      setError('No s\'ha pogut Descarregar el código QR');
    }
  };

  // Regenerar el QR con el nombre del PC (dinámicamente, sin Storage)
  const handleRegenerate = async () => {
    try {
      setIsRegenerating(true);
      setError(null);
      
      // Generar QR con nombre directamente en el cliente
      const content = generateQrPayload('pc', pcId);
      const qrDataUrl = await generateQrDataUrl(content);
      
      // Si hay nombre, añadirlo usando Canvas
      if (pcTag) {
        const qrImg = new window.Image();
        qrImg.src = qrDataUrl;
        await new Promise((resolve, reject) => {
          qrImg.onload = resolve;
          qrImg.onerror = reject;
        });

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('No se pudo crear canvas');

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
        ctx.fillText(pcTag, canvas.width / 2, qrSize + (textHeight / 2));

        const finalDataUrl = canvas.toDataURL('image/png');
        setQrUrl(finalDataUrl);
      } else {
        setQrUrl(qrDataUrl);
      }
      
      setIsRegenerating(false);
    } catch (err) {
      console.error('Error al regenerar el QR:', err);
      setError('No s\'ha pogut regenerar el código QR');
      setIsRegenerating(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Evitar anidar etiquetas de encabezado: DialogTitle puede renderizar un <h2>,
            por eso obligamos a Typography a renderizar un contenedor no semántico. */}
        <Typography component="div" variant="h6">
          Código QR - {pcTag || `PC ${pcId}`}
        </Typography>
        <IconButton
          aria-label="cerrar"
          onClick={onClose}
          size="small"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            p: 2,
          }}
        >
          {isLoading ? (
            <CircularProgress />
          ) : error ? (
            <Typography color="error" align="center">
              {error}
            </Typography>
          ) : qrUrl ? (
            <>
              <Box
                sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}
              >
                <Box
                  component="img"
                  src={qrUrl}
                  alt={`QR de ${pcTag || pcId}`}
                  sx={{
                    width: '100%',
                    maxWidth: 300,
                    height: 'auto',
                    borderRadius: 1,
                  }}
                />
                {/* Nom y tipo del PC centrados debajo del QR */}
                {(pcName || pcType) && (
                  <Box sx={{ mt: 2, mb: 1, width: '100%' }}>
                    {pcName && (
                      <Typography variant="subtitle1" align="center" fontWeight={600} sx={{ wordBreak: 'break-word' }}>
                        {pcName}
                      </Typography>
                    )}
                    {pcType && (
                      <Typography variant="body2" align="center" color="text.secondary">
                        {pcType}
                      </Typography>
                    )}
                  </Box>
                )}
                <Button
                  variant="outlined"
                  startIcon={<DownloadIcon />}
                  onClick={handleDownload}
                  fullWidth
                  sx={{ mt: 1 }}
                >
                  Descarregar QR
                </Button>
                <Button
                  variant="outlined"
                  color="secondary"
                  startIcon={isRegenerating ? <CircularProgress size={20} /> : <RefreshIcon />}
                  onClick={handleRegenerate}
                  disabled={isRegenerating}
                  fullWidth
                  sx={{ mt: 1 }}
                >
                  {isRegenerating ? 'Regenerant...' : 'Regenerar QR amb nom'}
                </Button>
              </Box>
            </>
          ) : null}
        </Box>
      </DialogContent>
    </Dialog>
  );
};