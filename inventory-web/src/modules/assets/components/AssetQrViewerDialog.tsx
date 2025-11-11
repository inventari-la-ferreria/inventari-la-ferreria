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
import QRCode from 'qrcode';
import { generateQrPayload } from '../../qr/qrParser';

interface AssetQrViewerDialogProps {
  open: boolean;
  onClose: () => void;
  assetId: string;
  saceId: string;
  brand?: string;
  model?: string;
  canEdit?: boolean;
}

// Dialogo para visualizar QR de activo (generado on-demand, sin Storage)
export const AssetQrViewerDialog = ({
  open,
  onClose,
  assetId,
  saceId,
  brand,
  model,
  canEdit,
}: AssetQrViewerDialogProps) => {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);

  useEffect(() => {
    const generateQr = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Generar QR con esquema de texto URN (inv:v1:asset:ID)
        const content = generateQrPayload('asset', assetId);
        const dataUrl = await QRCode.toDataURL(content, { 
          errorCorrectionLevel: 'H', 
          margin: 2, 
          width: 512 
        });

        // Si hay etiqueta (saceId), añadirla al QR usando canvas
        if (saceId) {
          const img = new Image();
          img.src = dataUrl;
          await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas context no disponible');

          const qrSize = img.width;
          const textHeight = 60;
          canvas.width = qrSize;
          canvas.height = qrSize + textHeight;

          // Fondo blanco
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Dibujar QR
          ctx.drawImage(img, 0, 0);

          // Dibujar etiqueta
          ctx.font = 'bold 32px Arial, sans-serif';
          ctx.fillStyle = '#000000';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(saceId, canvas.width / 2, qrSize + textHeight / 2);

          setQrUrl(canvas.toDataURL('image/png'));
        } else {
          setQrUrl(dataUrl);
        }
      } catch (err) {
        console.error('Error generant QR d\'actiu:', err);
        setError('No s\'ha pogut generar el codi QR');
      } finally {
        setIsLoading(false);
      }
    };

    if (open) {
      generateQr();
    } else {
      setQrUrl(null);
      setError(null);
    }
  }, [open, assetId, saceId]);

  const fullName = [brand, model].filter(Boolean).join(' ');

  const handleDownload = async () => {
    if (!qrUrl) return;
    try {
      const qrImg = new Image();
      qrImg.crossOrigin = 'anonymous';
      qrImg.src = qrUrl;
      await new Promise((res, rej) => { qrImg.onload = res; qrImg.onerror = rej; });

      // Canvas para combinar imagen y textos
      const qrWidth = 600;
      const qrHeight = 600;
      const padding = 32;
      const textLines: string[] = [];
      if (saceId) textLines.push(saceId);
      if (fullName) textLines.push(fullName);
      const textLineHeight = 44;
      const canvasHeight = qrHeight + padding + textLines.length * textLineHeight + padding/2;
      const canvas = document.createElement('canvas');
      canvas.width = qrWidth;
      canvas.height = canvasHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Context de canvas no disponible');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0,0,canvas.width, canvas.height);
      ctx.drawImage(qrImg, 0,0, qrWidth, qrHeight);
      ctx.textAlign = 'center';
      let y = qrHeight + padding;
      textLines.forEach((line, i) => {
        ctx.font = i === 0 ? 'bold 36px Arial' : '24px Arial';
        ctx.fillStyle = i === 0 ? '#222' : '#555';
        ctx.fillText(line, qrWidth/2, y + textLineHeight*0.8);
        y += textLineHeight;
      });
      canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `qr-asset-${saceId || assetId}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 'image/png');
    } catch (e) {
      console.error('Error descarregant QR asset:', e);
      setError('No s\'ha pogut descarregar el codi QR');
    }
  };

  const handleRegenerate = async () => {
    if (!canEdit) return;
    try {
      setIsRegenerating(true);
      setError(null);
      
      // Regenerar QR con esquema de texto URN
      const content = generateQrPayload('asset', assetId);
      const dataUrl = await QRCode.toDataURL(content, { 
        errorCorrectionLevel: 'H', 
        margin: 2, 
        width: 512 
      });

      if (saceId || fullName) {
        const img = new Image();
        img.src = dataUrl;
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context no disponible');

        const qrSize = img.width;
        const textHeight = 60;
        canvas.width = qrSize;
        canvas.height = qrSize + textHeight;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        ctx.font = 'bold 32px Arial, sans-serif';
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(saceId || fullName || assetId, canvas.width / 2, qrSize + textHeight / 2);

        setQrUrl(canvas.toDataURL('image/png'));
      } else {
        setQrUrl(dataUrl);
      }
    } catch (e) {
      console.error('Error regenerant QR asset:', e);
      setError('No s\'ha pogut regenerar el codi QR');
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 2 } }}
    >
      <DialogTitle sx={{ m:0, p:2, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <Typography component="div" variant="h6">
          Codi QR - {saceId || assetId}
        </Typography>
        <IconButton onClick={onClose} size="small" aria-label="tancar">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display:'flex', flexDirection:'column', alignItems:'center', gap:2, p:2 }}>
          {isLoading ? (
            <CircularProgress />
          ) : error ? (
            <Typography color="error" align="center">{error}</Typography>
          ) : qrUrl ? (
            <>
              <Box sx={{ width:'100%', display:'flex', flexDirection:'column', alignItems:'center' }}>
                <Box
                  component="img"
                  src={qrUrl}
                  alt={`QR de ${saceId || assetId}`}
                  sx={{ width:'100%', maxWidth:300, height:'auto', borderRadius:1 }}
                />
                {(saceId || fullName) && (
                  <Box sx={{ mt:2, mb:1, width:'100%' }}>
                    {saceId && (
                      <Typography variant="subtitle1" align="center" fontWeight={600} sx={{ wordBreak:'break-word' }}>{saceId}</Typography>
                    )}
                    {fullName && (
                      <Typography variant="body2" align="center" color="text.secondary">{fullName}</Typography>
                    )}
                  </Box>
                )}
                <Button
                  variant="outlined"
                  startIcon={<DownloadIcon />}
                  onClick={handleDownload}
                  fullWidth
                  sx={{ mt:1 }}
                >
                  Descarregar QR
                </Button>
                {canEdit && (
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={isRegenerating ? <CircularProgress size={20} /> : <RefreshIcon />}
                    onClick={handleRegenerate}
                    disabled={isRegenerating}
                    fullWidth
                    sx={{ mt:1 }}
                  >
                    {isRegenerating ? 'Regenerant...' : 'Regenerar QR amb nom'}
                  </Button>
                )}
              </Box>
            </>
          ) : null}
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default AssetQrViewerDialog;