import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Box,
  Typography,
  Stack,
  IconButton,
  CircularProgress,
  Snackbar,
  Alert,
} from '@mui/material';
import { Close as CloseIcon, PhotoCamera as PhotoCameraIcon } from '@mui/icons-material';
import type { AssetIncidentPriority } from '../../../shared/types';
import { createAssetIncident } from '../../../services/assetIncidents';
import { useAuth } from '../../auth/useAuth';
import { useGoogleDrive } from '../../../hooks/useGoogleDrive';
import { uploadToDrive } from '../../../services/driveService';

interface CreateIncidentDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  assetId: string;
}

const PRIORITY_LABELS: Record<AssetIncidentPriority, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Mitjana',
  HIGH: 'Alta',
  URGENT: 'Urgent',
};

export default function CreateIncidentDialog({
  open,
  onClose,
  onSuccess,
  assetId,
}: CreateIncidentDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM' as AssetIncidentPriority,
  });

  // Cargar Google Drive API cuando se abre el diálogo
  const isDriveReady = useGoogleDrive(open);

  useEffect(() => {
    if (open && isDriveReady) {
      console.log('✅ Google Drive API lista para incidencias de assets');
    }
  }, [open, isDriveReady]);

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!user) return;

    try {
      setLoading(true);

      let attachments = [];

      // Si hay foto, subirla a Google Drive
      if (file) {
        try {
          console.log('📤 Pujant foto a Google Drive...');
          const driveResult = await uploadToDrive(file, user.uid, 'incident');
          
          if (driveResult.fileId && driveResult.fileUrl) {
            attachments.push({
              id: driveResult.fileId,
              incidentId: '', // Se actualizará después
              fileId: driveResult.fileId,
              fileUrl: driveResult.fileUrl,
              fileName: file.name,
              fileType: file.type,
              uploadedBy: user.uid,
              uploadedAt: new Date(),
            });
            console.log('✅ Foto pujada correctament');
          }
        } catch (uploadError) {
          console.error('Error pujant foto:', uploadError);
          setSnackbar({
            open: true,
            message: 'Error en pujar la foto, però es crearà la incidència igualment',
            severity: 'error',
          });
        }
      }

      await createAssetIncident(
        {
          assetId,
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          reportedBy: user.uid,
          state: 'OPEN',
          attachments: attachments.length > 0 ? attachments : undefined,
        },
        user.uid
      );

      setSnackbar({
        open: true,
        message: 'Incidència creada correctament',
        severity: 'success',
      });
      setFormData({
        title: '',
        description: '',
        priority: 'MEDIUM',
      });
      setFile(null);
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creant incidència:', error);
      setSnackbar({
        open: true,
        message: 'Error en crear la incidència: ' + (error as Error).message,
        severity: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Nova Incidència</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={3} sx={{ mt: 1 }}>
          <TextField
            label="Títol *"
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            fullWidth
            required
          />

          <TextField
            label="Descripció *"
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            fullWidth
            required
            multiline
            rows={4}
          />

          <TextField
            select
            label="Prioritat"
            value={formData.priority}
            onChange={(e) => handleChange('priority', e.target.value)}
            fullWidth
          >
            {(Object.keys(PRIORITY_LABELS) as AssetIncidentPriority[]).map((priority) => (
              <MenuItem key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </MenuItem>
            ))}
          </TextField>

          {/* Campo para subir foto */}
          <Box>
            <input
              accept="image/*"
              style={{ display: 'none' }}
              id="incident-photo-upload"
              type="file"
              onChange={(e) => {
                const selectedFile = e.target.files?.[0];
                setFile(selectedFile || null);
              }}
            />
            <label htmlFor="incident-photo-upload">
              <Button
                variant="outlined"
                component="span"
                fullWidth
                disabled={loading}
                startIcon={<PhotoCameraIcon />}
              >
                {file ? file.name : 'Pujar Foto (opcional)'}
              </Button>
            </label>
            {file && (
              <Button
                color="error"
                size="small"
                onClick={() => setFile(null)}
                disabled={loading}
                sx={{ mt: 1 }}
                fullWidth
              >
                Eliminar foto
              </Button>
            )}
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel·lar
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !formData.title || !formData.description}
          startIcon={loading ? <CircularProgress size={20} color="inherit" /> : undefined}
        >
          {loading ? 'Creant...' : 'Crear Incidència'}
        </Button>
      </DialogActions>

      {/* Snackbar para notificaciones */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Dialog>
  );
}
