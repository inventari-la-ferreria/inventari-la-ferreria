import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { LoadingButton } from '@mui/lab';
import { useAuth } from '../../auth/useAuth';
import type { Incident, IncidentPriority, IncidentCategory, IncidentType } from '../../../shared/types';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { createIncident, resolveIncident, addIncidentAttachment, updateIncident, addIncidentComment, toggleMeToo } from '../../../services/incidents';
import { IncidentComments } from './IncidentComments';
import { IncidentActions } from './IncidentActions';
import { IncidentHistory } from './IncidentHistory';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toDate } from '../../../utils/dates';
import IncidentDialog from './IncidentDialog';
import { generateIncidentReport } from '../../../services/incidentReport';
import DownloadIcon from '@mui/icons-material/Download';

interface IncidentsListProps {
  pcId: string;
}

interface IncidentCardProps {
  incident: Incident;
  onResolve: (id: string, notes: string) => Promise<void>;
  onView: (incident: Incident) => void;
  onEdit: (incident: Incident) => void;
}

const IncidentCard = ({ incident, onResolve, onView, onEdit }: IncidentCardProps) => {
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [showResolutionDialog, setShowResolutionDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleResolve = async () => {
    try {
      setLoading(true);
      await onResolve(incident.id, resolutionNotes);
      setShowResolutionDialog(false);
      setResolutionNotes('');
    } catch (error) {
      console.error('Error al resolver la incidencia:', error);
    } finally {
      setLoading(false);
    }
  };

  const priorityColor = {
    low: 'success.main',
    medium: 'warning.main',
    high: 'error.main',
  }[incident.priority];

  return (
    <>
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="h6">
              {incident.title}
              <Box
                component="span"
                sx={{
                  ml: 1,
                  px: 1,
                  py: 0.5,
                  borderRadius: 1,
                  bgcolor: priorityColor,
                  color: 'white',
                  fontSize: '0.8rem',
                }}
              >
                {incident.priority === 'low' ? 'Baja' : incident.priority === 'medium' ? 'Media' : 'Alta'}
              </Box>
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <IconButton aria-label="Ver" size="small" onClick={() => onView(incident)}>
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
              <IconButton aria-label="Editar" size="small" onClick={() => onEdit(incident)}>
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
          <Typography color="textSecondary" gutterBottom>
            Creada el {format(toDate(incident.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}
            {' '}por {((incident as any).reportedByName || (incident as any).reportedByEmail || incident.createdBy)}
          </Typography>
          <Typography paragraph>{incident.description}</Typography>

          {incident.status === 'resolved' && (
            <Box sx={{ mt: 2, p: 2, bgcolor: 'success.light', borderRadius: 1 }}>
              <Typography variant="subtitle2" color="success.dark">
                Resuelta el {format(toDate(incident.resolvedAt), "d 'de' MMMM 'de' yyyy", { locale: es })}
                por {incident.resolvedBy}
              </Typography>
              {incident.resolutionNotes && (
                <Typography color="success.dark">Notas de resolución: {incident.resolutionNotes}</Typography>
              )}
            </Box>
          )}

          {incident.attachments && incident.attachments.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>Archivos adjuntos:</Typography>
              {incident.attachments.map((attachment) => (
                <Button key={attachment.id} href={attachment.fileUrl} target="_blank" rel="noopener noreferrer" sx={{ mr: 1, mb: 1 }}>
                  {attachment.fileName}
                </Button>
              ))}
            </Box>
          )}
        </CardContent>

        {incident.status !== 'resolved' && (
          <CardActions>
            <Button color="success" onClick={() => setShowResolutionDialog(true)}>Marcar como solucionada</Button>
          </CardActions>
        )}
      </Card>

      <Dialog open={showResolutionDialog} onClose={() => setShowResolutionDialog(false)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle>Resolver Incidencia</DialogTitle>
        <DialogContent>
          <TextField label="Notas de resolución" value={resolutionNotes} onChange={(e) => setResolutionNotes(e.target.value)} multiline rows={4} fullWidth sx={{ mt: 2 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowResolutionDialog(false)}>CancelÂ·lar</Button>
          <LoadingButton onClick={handleResolve} loading={loading} disabled={!resolutionNotes}>Resolver</LoadingButton>
        </DialogActions>
      </Dialog>
    </>
  );
};

const IncidentsList = ({ pcId }: IncidentsListProps) => {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [readOnlyView, setReadOnlyView] = useState(false);
  const [showNewIncidentDialog, setShowNewIncidentDialog] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, `pcs/${pcId}/incidents`), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const items: Incident[] = snap.docs.map((doc) => ({ id: doc.id, ...(doc.data() as any) } as Incident));
      setIncidents(items.map(i => ({ ...i, createdAt: toDate((i as any).createdAt), resolvedAt: (i as any).resolvedAt ? toDate((i as any).resolvedAt) : undefined })));
      setLoading(false);
    }, (error) => {
      console.error('Error subscribing to incidents:', error);
      setLoading(false);
    });
    return () => unsub();
  }, [pcId]);

  const handleCreateIncident = async (
    title: string,
    description: string,
    priority: IncidentPriority,
    file?: File
  ) => {
    try {
      const newIncident = await createIncident({
        pcId,
        title,
        description,
        status: 'pending',
        priority,
        category: 'other',
        type: 'error',
        tags: [],
        meToo: [],
        createdBy: user?.uid || 'unknown',
        reportedByName: user?.displayName,
        reportedByEmail: user?.email,
        attachments: []
      });

      if (file) {
        try {
          await addIncidentAttachment(newIncident.id, file, pcId);
        } catch (uploadError) {
          console.error('Error al Pujar archivo:', uploadError);
        }
      }
    } catch (error) {
      console.error('Error al crear la incidencia:', error);
      throw error;
    }
  };

  const handleResolveIncident = async (incidentId: string, notes: string) => {
    try {
      await resolveIncident(pcId, incidentId, notes, user?.displayName || user?.email || 'Usuari desconocido');
    } catch (error) {
      console.error('Error al resolver la incidencia:', error);
      throw error;
    }
  };

  const openIncident = (incident: Incident, readOnly = false) => {
    setSelectedIncident(incident);
    setReadOnlyView(readOnly);
  };
  const closeIncident = () => {
    setSelectedIncident(null);
    setReadOnlyView(false);
  };

  const handleSavePriority = async (newPriority: IncidentPriority) => {
    if (!selectedIncident) return;
    try {
      await updateIncident(pcId, selectedIncident.id, { priority: newPriority });
      closeIncident();
    } catch (error) {
      console.error('Error al Actualitzar prioridad:', error);
    }
  };

  if (loading) return <Typography>Carregant...cidencias...</Typography>;

  return (
    <Box>
      <Box sx={{ 
        mb: 3, 
        display: 'flex', 
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between', 
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: 2
      }}>
        <Typography variant="h5">Incidencias</Typography>
        <Button 
          variant="contained" 
          color="primary"
          onClick={() => setShowNewIncidentDialog(true)}
          sx={{ width: { xs: '100%', sm: 'auto' } }}
        >
          Nova incidÃ¨ncia
        </Button>
      </Box>

      {incidents.length === 0 ? (
        <Typography color="textSecondary">No hay incidencias registradas para este PC.</Typography>
      ) : (
        incidents.map((incident) => (
          <IncidentCard
            key={incident.id}
            incident={incident}
            onResolve={handleResolveIncident}
            onView={(i) => openIncident(i, true)}
            onEdit={(i) => openIncident(i, false)}
          />
        ))
      )}

      <IncidentDialog open={showNewIncidentDialog} onClose={() => setShowNewIncidentDialog(false)} onSubmit={handleCreateIncident} />

      <Dialog open={!!selectedIncident} onClose={closeIncident} maxWidth="md" fullWidth scroll="paper" fullScreen={isMobile}>
        <DialogTitle>Detalle de la incidencia {readOnlyView ? '(solo lectura)' : ''}</DialogTitle>
        <DialogContent>
          {selectedIncident && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box>
                <Typography variant="h6">{selectedIncident.title || 'Sin título'}</Typography>
                <Typography color="textSecondary">
                  Creada el {format(toDate(selectedIncident.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}
                  {' '}por {((selectedIncident as any).reportedByName || (selectedIncident as any).reportedByEmail || selectedIncident.createdBy)}
                </Typography>
              </Box>

              <Typography>{selectedIncident.description}</Typography>

              {((selectedIncident as any).imageUrl || (selectedIncident as any).driveFileId || (selectedIncident.attachments && selectedIncident.attachments[0])) && (
                <Box sx={{ mt: 2, mb: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: '100%', maxWidth: 600, borderRadius: 1, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                    {/* Usamos imagen en vez de iframe para evitar bloqueos de CSP de Google Drive */}
                    <Box
                      component="img"
                      alt="Imagen incidencia"
                      src={(selectedIncident as any).driveFileId
                        ? `https://drive.google.com/thumbnail?id=${(selectedIncident as any).driveFileId}&sz=w1000`
                        : ((selectedIncident as any).imageUrl || selectedIncident.attachments![0].fileUrl)
                      }
                      sx={{ display: 'block', width: '100%' }}
                    />
                  </Box>
                  <Button variant="outlined" size="small" onClick={() => {
                    const url = (selectedIncident as any).driveFileId
                      ? `https://drive.google.com/file/d/${(selectedIncident as any).driveFileId}/view`
                      : ((selectedIncident as any).imageUrl || selectedIncident.attachments![0].fileUrl);
                    window.open(url, '_blank');
                  }}>Ver imagen completa</Button>
                </Box>
              )}

              <FormControl fullWidth disabled={readOnlyView}>
                <InputLabel>Prioridad</InputLabel>
                <Select value={selectedIncident.priority} label="Prioridad" onChange={(e) => handleSavePriority(e.target.value as IncidentPriority)}>
                  <MenuItem value="low">Baja</MenuItem>
                  <MenuItem value="medium">Media</MenuItem>
                  <MenuItem value="high">Alta</MenuItem>
                </Select>
              </FormControl>

              {!readOnlyView && (
                <Box sx={{ my: 3 }}>
                  <IncidentActions
                    incident={selectedIncident}
                    onToggleTag={async (tag) => {
                      const newTags = selectedIncident.tags?.includes(tag) ? selectedIncident.tags.filter(t => t !== tag) : [...(selectedIncident.tags || []), tag];
                      await updateIncident(pcId, selectedIncident.id, { tags: newTags });
                    }}
                    onToggleMeToo={async () => {
                      if (!user) return;
                      await toggleMeToo(pcId, selectedIncident.id, user.uid);
                    }}
                    userHasMarkedMeToo={selectedIncident.meToo?.includes(user?.uid || '') || false}
                  />
                </Box>
              )}

              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, mb: 3 }}>
                <FormControl fullWidth disabled={readOnlyView}>
                  <InputLabel>Categoría</InputLabel>
                  <Select value={selectedIncident.category || 'other'} label="Categoría" onChange={async (e) => {
                    const newValue = e.target.value as IncidentCategory;
                    await updateIncident(pcId, selectedIncident.id, { category: newValue });
                  }}>
                    <MenuItem value="hardware">Hardware</MenuItem>
                    <MenuItem value="software">Software</MenuItem>
                    <MenuItem value="network">Red</MenuItem>
                    <MenuItem value="peripherals">Periféricos</MenuItem>
                    <MenuItem value="other">Otro</MenuItem>
                  </Select>
                </FormControl>

                <FormControl fullWidth disabled={readOnlyView}>
                  <InputLabel>Tipo</InputLabel>
                  <Select value={selectedIncident.type || 'error'} label="Tipo" onChange={async (e) => {
                    const newValue = e.target.value as IncidentType;
                    await updateIncident(pcId, selectedIncident.id, { type: newValue });
                  }}>
                    <MenuItem value="error">Error</MenuItem>
                    <MenuItem value="improvement">Mejora</MenuItem>
                    <MenuItem value="request">Solicitud</MenuItem>
                    <MenuItem value="maintenance">Mantenimiento</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              {selectedIncident.changes && selectedIncident.changes.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <IncidentHistory changes={selectedIncident.changes} />
                </Box>
              )}

              <Box sx={{ mt: 3 }}>
                <IncidentComments readOnly={readOnlyView} comments={selectedIncident.comments || []} onAddComment={async (content) => {
                  if (!user) return;
                  await addIncidentComment(pcId, selectedIncident.id, content, { uid: user.uid, displayName: user.displayName || user.email || undefined });
                }} />
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {selectedIncident && (
            <Button startIcon={<DownloadIcon />} onClick={() => generateIncidentReport(selectedIncident!)}>
              Descarregar informe
            </Button>
          )}
          <Button onClick={closeIncident}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default IncidentsList;