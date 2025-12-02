import { useEffect, useRef, useState } from 'react';
import { Box, Button, Dialog, IconButton, Typography, useMediaQuery } from '@mui/material';
import { Close as CloseIcon, Upload as UploadIcon } from '@mui/icons-material';
import { BrowserQRCodeReader } from '@zxing/browser';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useAuth } from '../../auth/useAuth';
import { logAction } from '../../../services/logs';
import type { Pc } from '../../../shared/types';

interface ScannerControls {
  stop(): void;
}

interface QrScannerProps {
  open: boolean;
  onClose: () => void;
}

export const QrScanner = ({ open, onClose }: QrScannerProps) => {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraControls = useRef<ScannerControls | null>(null);
  const isMobile = useMediaQuery('(max-width:480px)');
  const navigate = useNavigate();
  const { user } = useAuth();

  const stopCamera = () => {
    cameraControls.current?.stop();
    cameraControls.current = null;
  };

  const verifyAndNavigate = async (pcId: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const pcRef = doc(db, 'pcs', pcId);
      const pcDoc = await getDoc(pcRef);

      if (!pcDoc.exists()) {
        setError('No s\'ha trobat ningún equipo con este código QR.');
        return;
      }

      const pc = { id: pcDoc.id, ...pcDoc.data() } as Pc;
      if (user) {
        await logAction(
          user,
          'QR_SCAN',
          `Escaneó el QR de la PC ${pc.tag || pc.id}`,
          pc.id,
          pc.tag
        );
      }

      navigate(`/pcs/${pcId}`);
      onClose();
    } catch (err) {
      console.error('Error al obtener datos del PC:', err);
      setError('Hubo un error al obtener los datos del equipo.');
    } finally {
      setIsLoading(false);
    }
  };

  const startCamera = async () => {
    stopCamera();
    try {
      const reader = new BrowserQRCodeReader();
      const videoDevices = await BrowserQRCodeReader.listVideoInputDevices();

      if (videoDevices.length === 0) {
        setError('No s\'ha trobat ninguna camara disponible.');
        return;
      }

      // En móviles, buscar explícitamente la cámara trasera
      const preferredDevice = videoDevices.find((device) => {
        const label = device.label.toLowerCase();
        return label.includes('back') || label.includes('rear') || label.includes('trasera') || label.includes('environment');
      }) ?? videoDevices[videoDevices.length - 1]; // Si no encuentra, usa la última (suele ser trasera)

      if (!videoRef.current) return;

      cameraControls.current = await reader.decodeFromVideoDevice(
        preferredDevice.deviceId,
        videoRef.current,
        (result) => {
          if (result) {
            const pcId = extractPcIdFromQr(result.getText());
            if (pcId) verifyAndNavigate(pcId);
          }
        }
      );
    } catch (err) {
      setError('No fue posible acceder a la camara.');
      console.error('Error al iniciar la camara:', err);
    }
  };

  const extractPcIdFromQr = (value: string): string | null => {
    try {
      if (value.includes('/pcs/')) {
        return value.split('/pcs/')[1];
      }
      if (/^[a-zA-Z0-9-_]+$/.test(value)) {
        return value;
      }
      return null;
    } catch {
      return null;
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const reader = new BrowserQRCodeReader();
      const imageUrl = URL.createObjectURL(file);
      const result = await reader.decodeFromImageUrl(imageUrl);
      URL.revokeObjectURL(imageUrl);

      const pcId = extractPcIdFromQr(result.getText());
      if (pcId) {
        await verifyAndNavigate(pcId);
      } else {
        setError('El codigo QR no es valido.');
      }
    } catch (err) {
      setError('No s\'ha pogut leer el codigo QR.');
      console.error('Error al procesar la imagen:', err);
    }
  };

  useEffect(() => {
    if (open && isMobile) {
      startCamera();
    }
    return () => {
      stopCamera();
      setError(null);
      setIsLoading(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isMobile]);

  return (
    <Dialog
      open={open}
      onClose={() => {
        stopCamera();
        onClose();
      }}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          overflow: 'hidden',
        },
      }}
    >
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6">Escanear QR</Typography>
        <IconButton
          size="small"
          onClick={() => {
            stopCamera();
            onClose();
          }}
        >
          <CloseIcon />
        </IconButton>
      </Box>
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
        {isMobile ? (
          <>
            <Box
              sx={{
                width: '100%',
                aspectRatio: '1',
                position: 'relative',
                overflow: 'hidden',
                borderRadius: 1,
                bgcolor: 'black',
              }}
            >
              <video
                ref={videoRef}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                muted
                playsInline
              />
              <Box
                sx={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '80%',
                  height: '80%',
                  border: '2px solid',
                  borderColor: 'primary.main',
                  borderRadius: 1,
                  pointerEvents: 'none',
                }}
              />
            </Box>
            <Button variant="outlined" startIcon={<UploadIcon />} onClick={() => fileInputRef.current?.click()}>
              Pujar imagen
            </Button>
          </>
        ) : (
          <Box sx={{ textAlign: 'center' }}>
            <Button
              variant="contained"
              startIcon={<UploadIcon />}
              onClick={() => fileInputRef.current?.click()}
              sx={{ mb: 2 }}
            >
              Pujar imagen de QR
            </Button>
            <Typography variant="body2" color="text.secondary">
              Sube una imagen que contenga el codigo QR de un equipo.
            </Typography>
          </Box>
        )}

        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />

        {error && (
          <Typography color="error" variant="body2">
            {error}
          </Typography>
        )}
        {isLoading && (
          <Typography color="text.secondary" variant="body2">
            Verificando código QR...
          </Typography>
        )}
      </Box>
    </Dialog>
  );
};
