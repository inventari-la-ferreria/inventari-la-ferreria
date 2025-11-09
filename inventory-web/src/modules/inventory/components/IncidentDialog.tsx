import { useState, useEffect } from 'react';
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Select, MenuItem, FormControl, InputLabel, useTheme, useMediaQuery } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import type { IncidentPriority } from '../../../shared/types';
import { useGoogleDrive } from '../../../hooks/useGoogleDrive';

export interface IncidentDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (title: string, description: string, priority: IncidentPriority, file?: File) => Promise<void>;
}

const IncidentDialog = ({ open, onClose, onSubmit }: IncidentDialogProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<IncidentPriority>('medium');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Cargar Google Drive API cuando se abre el diálogo
  const isDriveReady = useGoogleDrive(open);

  useEffect(() => {
    if (open && isDriveReady) {
      console.log('✅ Google Drive API lista para usar en incidencias');
    }
  }, [open, isDriveReady]);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const titleToSend = title?.trim() ? title.trim() : 'Sin título';
      await onSubmit(titleToSend, description, priority, file || undefined);
      setTitle('');
      setDescription('');
      setPriority('medium');
      setFile(null);
      onClose();
    } catch (error) {
      console.error('Error al crear la incidencia:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth fullScreen={isMobile}>
      <DialogTitle>Nova incidÃ¨ncia</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
          <TextField
            label="Título"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            fullWidth
            required
            autoFocus
            helperText="Introduce un título breve para la incidencia"
          />
          <TextField
            label="Descripció"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            rows={4}
            fullWidth
            required
          />
          <FormControl fullWidth>
            <InputLabel>Prioridad</InputLabel>
            <Select
              value={priority}
              label="Prioridad"
              onChange={(e) => setPriority(e.target.value as IncidentPriority)}
            >
              <MenuItem value="low">Baja</MenuItem>
              <MenuItem value="medium">Media</MenuItem>
              <MenuItem value="high">Alta</MenuItem>
            </Select>
          </FormControl>
          <input
            accept="image/*"
            style={{ display: 'none' }}
            id="incident-photo"
            type="file"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0];
              setFile(selectedFile || null);
            }}
          />
          <label htmlFor="incident-photo">
            <Button variant="outlined" component="span" fullWidth disabled={loading}>
              {file ? file.name : 'Pujar Foto (opcional)'}
            </Button>
          </label>
          {file && (
            <Button
              color="error"
              onClick={() => setFile(null)}
              disabled={loading}
            >
              Eliminar foto
            </Button>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>CancelÂ·lar</Button>
        <LoadingButton 
          onClick={handleSubmit} 
          loading={loading}
          disabled={!description || !title.trim()}
        >
          Crear
        </LoadingButton>
      </DialogActions>
    </Dialog>
  );
};

export default IncidentDialog;