import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Stack,
  IconButton,
  Divider,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';

interface IncidentDetailDialogProps {
  open: boolean;
  onClose: () => void;
  incident: any;
}

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Mitjana',
  HIGH: 'Alta',
  URGENT: 'Urgent',
};

const PRIORITY_COLORS: Record<string, 'default' | 'info' | 'warning' | 'error'> = {
  LOW: 'default',
  MEDIUM: 'info',
  HIGH: 'warning',
  URGENT: 'error',
};

const STATE_LABELS: Record<string, string> = {
  OPEN: 'Oberta',
  IN_PROGRESS: 'En Progrés',
  RESOLVED: 'Resolta',
  CLOSED: 'Tancada',
};

const STATE_COLORS: Record<string, 'default' | 'warning' | 'info' | 'success'> = {
  OPEN: 'warning',
  IN_PROGRESS: 'info',
  RESOLVED: 'success',
  CLOSED: 'default',
};

export default function IncidentDetailDialog({
  open,
  onClose,
  incident,
}: IncidentDetailDialogProps) {
  const [imageLoading, setImageLoading] = useState<Record<string, boolean>>({});
  const [imageError, setImageError] = useState<Record<string, boolean>>({});

  if (!incident) return null;

  const handleImageLoad = (attachmentId: string) => {
    setImageLoading((prev) => ({ ...prev, [attachmentId]: false }));
  };

  const handleImageError = (attachmentId: string) => {
    setImageLoading((prev) => ({ ...prev, [attachmentId]: false }));
    setImageError((prev) => ({ ...prev, [attachmentId]: true }));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">{incident.title}</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={3}>
          {/* Estado y Prioridad */}
          <Stack direction="row" spacing={2} alignItems="center">
            <Chip
              label={STATE_LABELS[incident.state] || incident.state}
              color={STATE_COLORS[incident.state] || 'default'}
              size="small"
            />
            <Chip
              label={`Prioritat: ${PRIORITY_LABELS[incident.priority] || incident.priority}`}
              color={PRIORITY_COLORS[incident.priority] || 'default'}
              size="small"
            />
          </Stack>

          <Divider />

          {/* Descripción */}
          <Box>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Descripció:
            </Typography>
            <Typography variant="body1">{incident.description}</Typography>
          </Box>

          {/* Fotos adjuntas */}
          {incident.attachments && incident.attachments.length > 0 && (
            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Fotos adjuntes ({incident.attachments.length}):
              </Typography>
              <Stack spacing={2}>
                {incident.attachments.map((attachment: any) => (
                  <Box
                    key={attachment.id}
                    sx={{
                      position: 'relative',
                      width: '100%',
                      borderRadius: 2,
                      overflow: 'hidden',
                      border: '1px solid',
                      borderColor: 'divider',
                      backgroundColor: 'background.paper',
                    }}
                  >
                    {/* Loading spinner */}
                    {(imageLoading[attachment.id] !== false) && !imageError[attachment.id] && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%)',
                          zIndex: 1,
                        }}
                      >
                        <CircularProgress />
                      </Box>
                    )}

                    {/* Imagen */}
                    {!imageError[attachment.id] ? (
                      <Box
                        component="img"
                        src={`https://drive.google.com/thumbnail?id=${attachment.fileId}&sz=w1000`}
                        alt={attachment.fileName}
                        onLoad={() => handleImageLoad(attachment.id)}
                        onError={() => handleImageError(attachment.id)}
                        sx={{
                          width: '100%',
                          maxHeight: 500,
                          objectFit: 'contain',
                          display: imageLoading[attachment.id] !== false ? 'none' : 'block',
                          cursor: 'pointer',
                        }}
                        onClick={() => window.open(`https://drive.google.com/file/d/${attachment.fileId}/view`, '_blank')}
                      />
                    ) : (
                      <Box
                        sx={{
                          width: '100%',
                          height: 200,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'action.hover',
                        }}
                      >
                        <Typography color="text.secondary">
                          Error carregant la imatge
                        </Typography>
                      </Box>
                    )}

                    {/* Nombre del archivo */}
                    <Box sx={{ p: 1, backgroundColor: 'action.hover' }}>
                      <Typography variant="caption" color="text.secondary">
                        {attachment.fileName}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}

          {/* Información adicional */}
          <Box>
            <Typography variant="caption" color="text.secondary">
              Creada: {incident.createdAt ? new Date(incident.createdAt).toLocaleString('ca-ES') : '-'}
            </Typography>
          </Box>

          {/* Resolución si existe */}
          {incident.resolution && (
            <Box>
              <Divider sx={{ mb: 2 }} />
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Resolució:
              </Typography>
              <Typography variant="body2">{incident.resolution}</Typography>
              {incident.resolvedAt && (
                <Typography variant="caption" color="text.secondary">
                  Resolta: {new Date(incident.resolvedAt).toLocaleString('ca-ES')}
                </Typography>
              )}
            </Box>
          )}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Tancar</Button>
      </DialogActions>
    </Dialog>
  );
}
