import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  CircularProgress,
  IconButton,
  Typography,
} from '@mui/material';
import './IncidentReportDialog.css';
import { Close as CloseIcon, CloudUpload as CloudUploadIcon } from '@mui/icons-material';
import { useAuth } from '../../auth/useAuth';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { uploadToDrive } from '../../../services/driveService';

interface IncidentReportProps {
  open: boolean;
  onClose: () => void;
  pcId: string;
  pcTag: string;
}

export const IncidentReportDialog = ({ open, onClose, pcId, pcTag }: IncidentReportProps) => {
  const { user } = useAuth();
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !selectedFile) return;

    setUploading(true);
    try {
      // 1. Pujar la imagen a Google Drive usando nuestro servicio
      const { fileUrl, fileId } = await uploadToDrive(selectedFile, pcId);

      // 2. Crear la incidencia en la subcolección de incidencias del PC
      await addDoc(collection(db, `pcs/${pcId}/incidents`), {
        description,
        imageUrl: fileUrl,
        driveFileId: fileId,
        createdBy: user.uid, // campo requerido por las reglas
        createdAt: new Date(), // campo requerido por las reglas
        reportedByName: user.displayName,
        reportedByEmail: user.email,
        status: 'pending',
        pcTag
      });

      onClose();
      setDescription('');
      setSelectedFile(null);
    } catch (error) {
      console.error('Error creating incident:', error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Reportar Incidencia - PC {pcTag}
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{ position: 'absolute', right: 8, top: 8 }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <TextField
            autoFocus
            required
            fullWidth
            multiline
            rows={4}
            label="Descripció de la incidencia"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            sx={{ mb: 2 }}
          />
          <Box sx={{ mb: 2 }}>
            <input
              accept="image/*"
              id="incident-image-upload"
              type="file"
              onChange={handleFileSelect}
              className="hidden-input"
            />
            <label htmlFor="incident-image-upload">
              <Button
                variant="outlined"
                component="span"
                startIcon={<CloudUploadIcon />}
              >
                Pujar Imagen
              </Button>
            </label>
            {selectedFile && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Imagen seleccionada: {selectedFile.name}
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={uploading}>
            CancelÂ·lar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={uploading || !description.trim() || !selectedFile}
            startIcon={uploading ? <CircularProgress size={20} /> : null}
          >
            {uploading ? 'Enviando...' : 'Enviar Incidencia'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};