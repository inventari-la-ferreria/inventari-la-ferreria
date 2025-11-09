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

  // Descarga una imagen combinando el QR y el nombre/tipo debajo
  const handleDownload = async () => {
    if (!qrUrl) return;
    try {
      // Cargar la imagen del QR
      const qrImg = new window.Image();
      qrImg.crossOrigin = 'anonymous';
      qrImg.src = qrUrl;
      await new Promise((resolve, reject) => {
        qrImg.onload = resolve;
        qrImg.onerror = reject;
      });

      // Configuración del canvas
      const qrWidth = 600; // px
      const qrHeight = 600; // px
      const padding = 32; // px
      const textFont = 'bold 36px Arial';
      const typeFont = '24px Arial';
      const textColor = '#222';
      const typeColor = '#666';
      const showName = !!pcName;
      const showType = !!pcType;
      // Medir altura de textos
      let textLines = 0;
      if (showName) textLines++;
      if (showType) textLines++;
      const textLineHeight = 44; // px
      const totalTextHeight = textLines * textLineHeight;
      const canvasHeight = qrHeight + padding + totalTextHeight + padding/2;
      const canvas = document.createElement('canvas');
      canvas.width = qrWidth;
      canvas.height = canvasHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No s\'ha pogut crear el contexto de canvas');

      // Fondo blanco
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Dibuja el QR centrado
      ctx.drawImage(qrImg, 0, 0, qrWidth, qrHeight);

      // Dibuja el texto centrado debajo
      let y = qrHeight + padding;
      if (showName) {
        ctx.font = textFont;
        ctx.fillStyle = textColor;
        ctx.textAlign = 'center';
        ctx.fillText(pcName || '', qrWidth/2, y + textLineHeight*0.8);
        y += textLineHeight;
      }
      if (showType) {
        ctx.font = typeFont;
        ctx.fillStyle = typeColor;
        ctx.textAlign = 'center';
        ctx.fillText(pcType || '', qrWidth/2, y + textLineHeight*0.7);
      }

      // Descarregar la imagen
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `qr-${pcTag || pcId}.png`;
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