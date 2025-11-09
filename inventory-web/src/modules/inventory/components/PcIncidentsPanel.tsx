import { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
} from '@mui/material';
import {
  Add as AddIcon,
  Visibility as VisibilityIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  AttachFile as AttachFileIcon,
} from '@mui/icons-material';
import type { Incident, IncidentStatus, IncidentPriority } from '../../../shared/types';
import { createIncident, getIncidents, resolveIncident, updateIncident, addIncidentComment, toggleMeToo, addIncidentAttachment } from '../../../services/incidents';
import { getCurrentUserProfile } from '../../../services/users';
import { useAuth } from '../../auth/useAuth';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toDate } from '../../../utils/dates';
import { useGoogleDrive } from '../../../hooks/useGoogleDrive';
import { logAction } from '../../../services/logs';

// Mapeos para etiquetas y colores (similar a AssetIncidentsPage)
const STATUS_LABELS: Record<IncidentStatus, string> = {
  pending: 'Oberta',
  in_progress: 'En Progrés',
  resolved: 'Resolta',
  blocked: 'Bloquejada',
};

const PRIORITY_LABELS: Record<IncidentPriority, string> = {
  low: 'Baixa',
  medium: 'Mitjana',
  high: 'Alta',
};

const STATUS_COLORS: Record<IncidentStatus, 'warning' | 'info' | 'success' | 'default' | 'error'> = {
  pending: 'warning',
  in_progress: 'info',
  resolved: 'success',
  blocked: 'error',
};

const PRIORITY_COLORS: Record<IncidentPriority, 'default' | 'primary' | 'warning' | 'error'> = {
  low: 'default',
  medium: 'primary',
  high: 'warning',
};

interface PcIncidentsPanelProps {
  pcId: string;
}

export function PcIncidentsPanel({ pcId }: PcIncidentsPanelProps) {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(false);
  const [stateFilter, setStateFilter] = useState<IncidentStatus[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<IncidentPriority[]>([]);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [newIncident, setNewIncident] = useState({ title: '', description: '', priority: 'medium' as IncidentPriority });
  const [newIncidentFile, setNewIncidentFile] = useState<File | null>(null);
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [imageLoading, setImageLoading] = useState<Record<string, boolean>>({});
  const [imageError, setImageError] = useState<Record<string, boolean>>({});

  const isTechnician = user?.role === 'admin' || user?.role === 'teacher';
  useGoogleDrive(createDialogOpen);

  const loadIncidents = async () => {
    try {
      setLoading(true);
      const data = await getIncidents(pcId);
      let filtered = data;
      if (stateFilter.length) filtered = filtered.filter(i => stateFilter.includes(i.status));
      if (priorityFilter.length) filtered = filtered.filter(i => priorityFilter.includes(i.priority));
      // Normalizar fechas
      filtered = filtered.map(i => ({
        ...i,
        createdAt: toDate(i.createdAt),
        updatedAt: toDate(i.updatedAt),
        resolvedAt: i.resolvedAt ? toDate(i.resolvedAt) : undefined,
      }));
      setIncidents(filtered);

      // Cargar nombres de usuarios para 'assignedTo' y 'createdBy'
      const userIds = new Set<string>();
      filtered.forEach((inc) => {
        if (inc.createdBy) userIds.add(inc.createdBy);
        if (inc.assignedTo) userIds.add(inc.assignedTo);
      });
      const namesMap: Record<string, string> = {};
      await Promise.all(
        Array.from(userIds).map(async (uid) => {
          try {
            const profile = await getCurrentUserProfile(uid);
            if (profile) namesMap[uid] = profile.displayName || profile.email;
          } catch (e) {
            namesMap[uid] = uid;
          }
        })
      );
      setUserNames(namesMap);
    } catch (err) {
      console.error('Error carregant incidències PC:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadIncidents(); }, [pcId, stateFilter, priorityFilter]);

  const toggleStateFilter = (state: IncidentStatus) => {
    setStateFilter(prev => prev.includes(state) ? prev.filter(s => s !== state) : [...prev, state]);
  };
  const togglePriorityFilter = (priority: IncidentPriority) => {
    setPriorityFilter(prev => prev.includes(priority) ? prev.filter(p => p !== priority) : [...prev, priority]);
  };

  const handleCreate = async () => {
    if (!user || !newIncident.title) return;
    try {
      console.log('📝 Creant incidència amb foto:', newIncidentFile?.name);
      const createdIncident = await createIncident({
        pcId,
        title: newIncident.title,
        description: newIncident.description,
        status: 'pending',
        priority: newIncident.priority,
        category: 'other',
        type: 'error',
        tags: [],
        meToo: [],
        createdBy: user.uid,
        reportedByName: user.displayName,
        reportedByEmail: user.email,
        attachments: [],
      });
      console.log('✅ Incidència creada amb ID:', createdIncident.id);

      // Subir foto si existe
      if (newIncidentFile) {
        console.log('📤 Pujant foto a Google Drive...');
        try {
          await addIncidentAttachment(createdIncident.id, newIncidentFile, pcId);
          console.log('✅ Foto pujada correctament');
          
          // Registrar adjunto en logs
          await logAction(
            { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
            'INCIDENT_ATTACHMENT',
            `Foto adjuntada a incidència: "${newIncident.title}" - ${newIncidentFile.name}`,
            pcId
          );
        } catch (uploadError) {
          console.error('❌ Error pujant foto:', uploadError);
          alert('Error al pujar la foto: ' + uploadError);
        }
      }

      // Registrar en logs
      await logAction(
        { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
        'INCIDENT_CREATE',
        `Incidència creada: "${newIncident.title}" amb prioritat ${newIncident.priority}`,
        pcId
      );

      setCreateDialogOpen(false);
      setNewIncident({ title: '', description: '', priority: 'medium' });
      setNewIncidentFile(null);
      loadIncidents();
    } catch (e) {
      console.error('Error creant incidència PC:', e);
      alert('Error en crear la incidència');
    }
  };

  const handleAssign = async () => {
    if (!selectedIncident || !user) return;
    try {
      await updateIncident(pcId, selectedIncident.id, { status: 'in_progress', assignedTo: user.uid });
      
      // Registrar en logs
      await logAction(
        { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
        'INCIDENT_UPDATE',
        `Incidència assignada: "${selectedIncident.title}"`,
        pcId
      );

      setAssignDialogOpen(false);
      setSelectedIncident(null);
      loadIncidents();
    } catch (e) {
      console.error('Error assignant incidència PC:', e);
      alert('Error en assignar');
    }
  };

  const handleResolve = async () => {
    if (!selectedIncident || !user) return;
    try {
      await resolveIncident(pcId, selectedIncident.id, resolutionNotes, user.uid);
      
      // Registrar en logs
      await logAction(
        { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
        'INCIDENT_RESOLVE',
        `Incidència resolta: "${selectedIncident.title}" - ${resolutionNotes}`,
        pcId
      );

      setResolveDialogOpen(false);
      setSelectedIncident(null);
      setResolutionNotes('');
      loadIncidents();
    } catch (e) {
      console.error('Error resolent incidència PC:', e);
      alert('Error en resoldre');
    }
  };

  return (
    <Box>
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Incidències del PC</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateDialogOpen(true)}>Nova Incidència</Button>
        </Stack>

        {/* Filtres */}
        <Paper sx={{ p: 2 }}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle2" gutterBottom>Estat</Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {(Object.keys(STATUS_LABELS) as IncidentStatus[]).map(state => (
                  <Chip
                    key={state}
                    label={STATUS_LABELS[state]}
                    color={stateFilter.includes(state) ? STATUS_COLORS[state] : 'default'}
                    onClick={() => toggleStateFilter(state)}
                    sx={{ mb: 1 }}
                  />
                ))}
              </Stack>
            </Box>
            <Box>
              <Typography variant="subtitle2" gutterBottom>Prioritat</Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {(Object.keys(PRIORITY_LABELS) as IncidentPriority[]).map(priority => (
                  <Chip
                    key={priority}
                    label={PRIORITY_LABELS[priority]}
                    color={priorityFilter.includes(priority) ? PRIORITY_COLORS[priority] : 'default'}
                    onClick={() => togglePriorityFilter(priority)}
                    sx={{ mb: 1 }}
                  />
                ))}
              </Stack>
            </Box>
            <Button variant="outlined" onClick={loadIncidents} size="small" sx={{ alignSelf: 'flex-start' }}>Actualitzar</Button>
          </Stack>
        </Paper>

        {/* Taula */}
        <TableContainer component={Paper}>
          {loading ? (
            <Box display="flex" justifyContent="center" p={4}><CircularProgress /></Box>
          ) : incidents.length === 0 ? (
            <Box p={4} textAlign="center"><Typography color="text.secondary">No s'han trobat incidències</Typography></Box>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Títol</TableCell>
                  <TableCell>Estat</TableCell>
                  <TableCell>Prioritat</TableCell>
                  <TableCell>Reportat per</TableCell>
                  <TableCell>Assignat a</TableCell>
                  <TableCell align="center">Fotos</TableCell>
                  <TableCell>Accions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {incidents.map(incident => (
                  <TableRow key={incident.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">{incident.title}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {incident.description.substring(0, 50)}{incident.description.length > 50 ? '…' : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={STATUS_LABELS[incident.status]} color={STATUS_COLORS[incident.status]} size="small" />
                    </TableCell>
                    <TableCell>
                      <Chip label={PRIORITY_LABELS[incident.priority]} color={PRIORITY_COLORS[incident.priority]} size="small" />
                    </TableCell>
                    <TableCell>{incident.reportedByName || incident.reportedByEmail || userNames[incident.createdBy] || incident.createdBy}</TableCell>
                    <TableCell>{incident.assignedTo ? (userNames[incident.assignedTo] || incident.assignedTo) : '-'}</TableCell>
                    <TableCell align="center">
                      {incident.attachments && incident.attachments.length > 0 && (
                        <Chip
                          icon={<AttachFileIcon />}
                          label={incident.attachments.length}
                          size="small"
                          color="primary"
                          variant="outlined"
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1}>
                        <IconButton size="small" title="Veure detalls" onClick={() => { setSelectedIncident(incident); setDetailDialogOpen(true); }}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                        {isTechnician && incident.status === 'pending' && (
                          <IconButton size="small" color="primary" title="Assignar" onClick={() => { setSelectedIncident(incident); setAssignDialogOpen(true); }}>
                            <AssignmentIcon fontSize="small" />
                          </IconButton>
                        )}
                        {isTechnician && incident.status === 'in_progress' && (
                          <IconButton size="small" color="success" title="Resoldre" onClick={() => { setSelectedIncident(incident); setResolveDialogOpen(true); }}>
                            <CheckCircleIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TableContainer>
      </Stack>

      {/* Crear */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nova Incidència</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Títol" value={newIncident.title} onChange={e => setNewIncident(prev => ({ ...prev, title: e.target.value }))} fullWidth required />
            <TextField label="Descripció" value={newIncident.description} onChange={e => setNewIncident(prev => ({ ...prev, description: e.target.value }))} fullWidth multiline rows={3} />
            <TextField select label="Prioritat" value={newIncident.priority} onChange={e => setNewIncident(prev => ({ ...prev, priority: e.target.value as IncidentPriority }))} fullWidth>
              {(Object.keys(PRIORITY_LABELS) as IncidentPriority[]).map(p => <MenuItem key={p} value={p}>{PRIORITY_LABELS[p]}</MenuItem>)}
            </TextField>

            {/* Subir foto */}
            <Box>
              <input
                accept="image/*"
                hidden
                id="incident-photo"
                type="file"
                onChange={(e) => setNewIncidentFile(e.target.files?.[0] || null)}
              />
              <label htmlFor="incident-photo">
                <Button variant="outlined" component="span" fullWidth>
                  {newIncidentFile ? newIncidentFile.name : 'Pujar Foto (opcional)'}
                </Button>
              </label>
              {newIncidentFile && (
                <Button
                  color="error"
                  onClick={() => setNewIncidentFile(null)}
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
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel·lar</Button>
          <Button onClick={handleCreate} variant="contained">Crear</Button>
        </DialogActions>
      </Dialog>

      {/* Assignar */}
      <Dialog open={assignDialogOpen} onClose={() => setAssignDialogOpen(false)}>
        <DialogTitle>Assignar Incidència</DialogTitle>
        <DialogContent>
          <Typography>Assignar aquesta incidència per començar el treball.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialogOpen(false)}>Cancel·lar</Button>
          <Button variant="contained" onClick={handleAssign}>Assignar-me</Button>
        </DialogActions>
      </Dialog>

      {/* Resoldre */}
      <Dialog open={resolveDialogOpen} onClose={() => setResolveDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Resoldre Incidència</DialogTitle>
        <DialogContent>
          <TextField label="Resolució" value={resolutionNotes} onChange={e => setResolutionNotes(e.target.value)} fullWidth multiline rows={4} sx={{ mt: 2 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResolveDialogOpen(false)}>Cancel·lar</Button>
          <Button variant="contained" color="success" onClick={handleResolve} disabled={!resolutionNotes.trim()}>Resoldre</Button>
        </DialogActions>
      </Dialog>

      {/* Detall */}
      <Dialog open={detailDialogOpen} onClose={() => { setDetailDialogOpen(false); setSelectedIncident(null); }} maxWidth="md" fullWidth scroll="paper">
        <DialogTitle>Detall de la incidència</DialogTitle>
        <DialogContent>
          {selectedIncident && (
            <Stack spacing={2}>
              <Typography variant="h6">{selectedIncident.title}</Typography>
              <Typography color="text.secondary">
                Creada el {format(toDate(selectedIncident.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}
              </Typography>
              <Typography>{selectedIncident.description}</Typography>

              {/* Imatges adjuntes */}
              {selectedIncident.attachments && selectedIncident.attachments.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" gutterBottom>Imatges adjuntes</Typography>
                  <Stack spacing={2}>
                    {selectedIncident.attachments.map((attachment) => (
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
                            onLoad={() => setImageLoading(prev => ({ ...prev, [attachment.id]: false }))}
                            onError={() => {
                              setImageLoading(prev => ({ ...prev, [attachment.id]: false }));
                              setImageError(prev => ({ ...prev, [attachment.id]: true }));
                            }}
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

              {/* Comentaris simples */}
              <Box>
                <Typography variant="subtitle2" gutterBottom>Afegir comentari</Typography>
                <AddComment pcId={pcId} incident={selectedIncident} onAdded={loadIncidents} />
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setDetailDialogOpen(false); setSelectedIncident(null); }}>Tancar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function AddComment({ pcId, incident, onAdded }: { pcId: string; incident: Incident; onAdded: () => void }) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!user || !text.trim()) return;
    try {
      setSending(true);
      await addIncidentComment(pcId, incident.id, text.trim(), { uid: user.uid, displayName: user.displayName || user.email || undefined });
      await toggleMeToo(pcId, incident.id, user.uid); // Marca interés automáticamente
      
      // Registrar en logs
      await logAction(
        { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
        'INCIDENT_COMMENT',
        `Comentari afegit a incidència: "${incident.title}"`,
        pcId
      );

      setText('');
      onAdded();
    } catch (e) {
      console.error('Error afegint comentari:', e);
    } finally {
      setSending(false);
    }
  };

  return (
    <Stack spacing={1}>
      <TextField
        label="Comentari"
        value={text}
        onChange={e => setText(e.target.value)}
        multiline
        rows={3}
        fullWidth
      />
      <Button variant="contained" onClick={submit} disabled={sending || !text.trim()}>
        {sending ? 'Enviant...' : 'Afegir'}
      </Button>
    </Stack>
  );
}

export default PcIncidentsPanel;