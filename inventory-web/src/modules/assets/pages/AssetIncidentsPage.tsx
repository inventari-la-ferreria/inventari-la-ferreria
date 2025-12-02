import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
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
  MenuItem,
  useMediaQuery,
  Card,
  CardContent,
  CardActions,
  Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Visibility as VisibilityIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import type { AssetIncident, AssetIncidentState, AssetIncidentPriority } from '../../../shared/types';
import { listAssetIncidents, createAssetIncident, assignIncident, resolveIncident, deleteAllAssetIncidents } from '../../../services/assetIncidents';
import { getAsset } from '../../../services/assets';
import { getCurrentUserProfile } from '../../../services/users';
import { useAuth } from '../../auth/useAuth';
import { useNavigate } from 'react-router-dom';

const STATE_LABELS: Record<AssetIncidentState, string> = {
  OPEN: 'Oberta',
  IN_PROGRESS: 'En Progrés',
  RESOLVED: 'Resolta',
  CLOSED: 'Tancada',
};

const PRIORITY_LABELS: Record<AssetIncidentPriority, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Mitjana',
  HIGH: 'Alta',
  URGENT: 'Urgent',
};

const STATE_COLORS: Record<AssetIncidentState, 'warning' | 'info' | 'success' | 'default'> = {
  OPEN: 'warning',
  IN_PROGRESS: 'info',
  RESOLVED: 'success',
  CLOSED: 'default',
};

const PRIORITY_COLORS: Record<AssetIncidentPriority, 'default' | 'primary' | 'warning' | 'error'> = {
  LOW: 'default',
  MEDIUM: 'primary',
  HIGH: 'warning',
  URGENT: 'error',
};

export default function AssetIncidentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width:480px)');

  const [incidents, setIncidents] = useState<AssetIncident[]>([]);
  const [loading, setLoading] = useState(false);
  const [stateFilter, setStateFilter] = useState<AssetIncidentState[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<AssetIncidentPriority[]>([]);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<AssetIncident | null>(null);
  const [assetNames, setAssetNames] = useState<Record<string, string>>({});
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isTechnician = user?.role === 'admin' || user?.role === 'operator';
  const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  // Redirigir si no tiene permisos (DESPUÉS de todos los hooks)
  useEffect(() => {
    if (user && user.role === 'consultant') {
      navigate('/');
    }
  }, [user, navigate]);

  // Función para cargar incidencias (usando useCallback para mantener referencia estable)
  const loadIncidents = useCallback(async () => {
    try {
      setLoading(true);
      const filters: any = {};
      if (stateFilter.length > 0) filters.state = stateFilter;
      if (priorityFilter.length > 0) filters.priority = priorityFilter;

      const data = await listAssetIncidents(filters);
      setIncidents(data);

      // Cargar nombres de assets y usuarios
      const assetIds = new Set<string>();
      const userIds = new Set<string>();

      data.forEach((incident) => {
        assetIds.add(incident.assetId);
        userIds.add(incident.reportedBy);
        if (incident.assignedTo) userIds.add(incident.assignedTo);
      });

      // Cargar assets
      const assetsMap: Record<string, string> = {};
      await Promise.all(
        Array.from(assetIds).map(async (id) => {
          try {
            const asset = await getAsset(id);
            if (asset) {
              assetsMap[id] = `${asset.saceId} - ${asset.deviceType}`;
            }
          } catch (err) {
            console.error(`Error cargando asset ${id}:`, err);
            assetsMap[id] = id;
          }
        })
      );
      setAssetNames(assetsMap);

      // Cargar usuarios
      const usersMap: Record<string, string> = {};
      await Promise.all(
        Array.from(userIds).map(async (id) => {
          try {
            const userProfile = await getCurrentUserProfile(id);
            if (userProfile) {
              usersMap[id] = userProfile.displayName || userProfile.email;
            }
          } catch (err) {
            console.error(`Error cargando usuario ${id}:`, err);
            usersMap[id] = id;
          }
        })
      );
      setUserNames(usersMap);
    } catch (error) {
      console.error('Error carregant incidències:', error);
    } finally {
      setLoading(false);
    }
  }, [stateFilter, priorityFilter]);

  // Cargar incidencias cuando cambian los filtros
  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  // Bloquear renderizado si no tiene permisos (DESPUÉS de todos los hooks)
  if (!user || user.role === 'consultant') {
    return null;
  }

  const handleStateFilterToggle = (state: AssetIncidentState) => {
    setStateFilter((prev) =>
      prev.includes(state) ? prev.filter((s) => s !== state) : [...prev, state]
    );
  };

  const handlePriorityFilterToggle = (priority: AssetIncidentPriority) => {
    setPriorityFilter((prev) =>
      prev.includes(priority) ? prev.filter((p) => p !== priority) : [...prev, priority]
    );
  };

  const handleAssign = async (technicianUid: string) => {
    if (!selectedIncident || !user) return;
    try {
      await assignIncident(selectedIncident.id, technicianUid, user.uid);
      setAssignDialogOpen(false);
      setSelectedIncident(null);
      loadIncidents();
    } catch (error) {
      console.error('Error assignant incidència:', error);
      alert('Error en assignar la incidència');
    }
  };

  const handleResolve = async (resolution: string) => {
    if (!selectedIncident || !user) return;
    try {
      await resolveIncident(selectedIncident.id, resolution, user.uid);
      setResolveDialogOpen(false);
      setSelectedIncident(null);
      loadIncidents();
    } catch (error) {
      console.error('Error resolent incidència:', error);
      alert('Error en resoldre la incidència');
    }
  };

  const handleDeleteAll = async () => {
    if (!user) return;
    try {
      setDeleting(true);
      await deleteAllAssetIncidents();
      setDeleteDialogOpen(false);
      await loadIncidents();
    } catch (error) {
      console.error('Error eliminant incidències:', error);
      alert('Error en eliminar totes les incidències');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box p={{ xs: 2, md: 3 }}>
      <Stack spacing={3}>
        {/* Header */}
        <Stack direction={isMobile ? "column" : "row"} spacing={2} justifyContent="space-between" alignItems={isMobile ? "stretch" : "center"}>
          <Typography variant={isMobile ? "h6" : "h5"}>Incidències de Dispositius</Typography>
          <Stack direction="row" spacing={1}>
            {isDevelopment && user?.role === 'admin' && (
              <Button
                variant="outlined"
                color="error"
                onClick={() => setDeleteDialogOpen(true)}
                size={isMobile ? "small" : "medium"}
              >
                🗑️ Esborrar Totes
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreateDialogOpen(true)}
              fullWidth={isMobile}
              size={isMobile ? "small" : "medium"}
            >
              Nova Incidència
            </Button>
          </Stack>
        </Stack>

        {/* Filtres */}
        <Paper sx={{ p: 2 }}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Estat
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {(Object.keys(STATE_LABELS) as AssetIncidentState[]).map((state) => (
                  <Chip
                    key={state}
                    label={STATE_LABELS[state]}
                    color={stateFilter.includes(state) ? STATE_COLORS[state] : 'default'}
                    onClick={() => handleStateFilterToggle(state)}
                    sx={{ mb: 1 }}
                  />
                ))}
              </Stack>
            </Box>

            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Prioritat
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {(Object.keys(PRIORITY_LABELS) as AssetIncidentPriority[]).map((priority) => (
                  <Chip
                    key={priority}
                    label={PRIORITY_LABELS[priority]}
                    color={priorityFilter.includes(priority) ? PRIORITY_COLORS[priority] : 'default'}
                    onClick={() => handlePriorityFilterToggle(priority)}
                    sx={{ mb: 1 }}
                  />
                ))}
              </Stack>
            </Box>

            <Button variant="outlined" onClick={loadIncidents} size="small" sx={{ alignSelf: 'flex-start' }}>
              Actualitzar
            </Button>
          </Stack>
        </Paper>

        {/* Llista d'incidències */}
        {loading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : incidents.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">
              No s'han trobat incidències
            </Typography>
          </Paper>
        ) : isMobile ? (
          <Stack spacing={2}>
            {incidents.map((incident) => (
              <Card key={incident.id}>
                <CardContent>
                  <Stack spacing={1.5}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, flex: 1 }}>
                        {incident.title}
                      </Typography>
                      <Chip
                        label={STATE_LABELS[incident.state]}
                        color={STATE_COLORS[incident.state]}
                        size="small"
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {incident.description.substring(0, 100)}
                      {incident.description.length > 100 ? '...' : ''}
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Chip
                        label={PRIORITY_LABELS[incident.priority]}
                        color={PRIORITY_COLORS[incident.priority]}
                        size="small"
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      💻 {assetNames[incident.assetId] || incident.assetId}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      👤 {userNames[incident.reportedBy] || incident.reportedBy}
                    </Typography>
                    {incident.assignedTo && (
                      <Typography variant="caption" color="text.secondary">
                        🛠️ {userNames[incident.assignedTo] || incident.assignedTo}
                      </Typography>
                    )}
                  </Stack>
                </CardContent>
                <Divider />
                <CardActions sx={{ justifyContent: 'flex-end', px: 2 }}>
                  <IconButton 
                    size="small" 
                    title="Veure"
                    onClick={() => {
                      setSelectedIncident(incident);
                      setDetailsDialogOpen(true);
                    }}
                  >
                    <VisibilityIcon fontSize="small" />
                  </IconButton>
                  {isTechnician && incident.state === 'OPEN' && (
                    <IconButton
                      size="small"
                      color="primary"
                      title="Assignar"
                      onClick={() => {
                        setSelectedIncident(incident);
                        setAssignDialogOpen(true);
                      }}
                    >
                      <AssignmentIcon fontSize="small" />
                    </IconButton>
                  )}
                  {isTechnician && incident.state === 'IN_PROGRESS' && (
                    <IconButton
                      size="small"
                      color="success"
                      title="Resoldre"
                      onClick={() => {
                        setSelectedIncident(incident);
                        setResolveDialogOpen(true);
                      }}
                    >
                      <CheckCircleIcon fontSize="small" />
                    </IconButton>
                  )}
                </CardActions>
              </Card>
            ))}
          </Stack>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Títol</TableCell>
                  <TableCell>Dispositiu</TableCell>
                  <TableCell>Estat</TableCell>
                  <TableCell>Prioritat</TableCell>
                  <TableCell>Reportat per</TableCell>
                  <TableCell>Assignat a</TableCell>
                  <TableCell>Accions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {incidents.map((incident) => (
                  <TableRow key={incident.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {incident.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {incident.description.substring(0, 50)}
                        {incident.description.length > 50 ? '...' : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>{assetNames[incident.assetId] || incident.assetId}</TableCell>
                    <TableCell>
                      <Chip
                        label={STATE_LABELS[incident.state]}
                        color={STATE_COLORS[incident.state]}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={PRIORITY_LABELS[incident.priority]}
                        color={PRIORITY_COLORS[incident.priority]}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{userNames[incident.reportedBy] || incident.reportedBy}</TableCell>
                    <TableCell>{incident.assignedTo ? (userNames[incident.assignedTo] || incident.assignedTo) : '-'}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1}>
                        <IconButton 
                          size="small" 
                          title="Veure detalls de la incidència"
                          onClick={() => {
                            setSelectedIncident(incident);
                            setDetailsDialogOpen(true);
                          }}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                        {isTechnician && incident.state === 'OPEN' && (
                          <IconButton
                            size="small"
                            color="primary"
                            title="Assignar"
                            onClick={() => {
                              setSelectedIncident(incident);
                              setAssignDialogOpen(true);
                            }}
                          >
                            <AssignmentIcon fontSize="small" />
                          </IconButton>
                        )}
                        {isTechnician && incident.state === 'IN_PROGRESS' && (
                          <IconButton
                            size="small"
                            color="success"
                            title="Resoldre"
                            onClick={() => {
                              setSelectedIncident(incident);
                              setResolveDialogOpen(true);
                            }}
                          >
                            <CheckCircleIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Stack>

      {/* Diàleg crear incidència */}
      <CreateIncidentDialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        onSuccess={() => {
          setCreateDialogOpen(false);
          loadIncidents();
        }}
      />

      {/* Diàleg confirmar eliminació de totes les incidències */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>⚠️ Confirmar Eliminació</DialogTitle>
        <DialogContent>
          <Typography>
            Estàs segur que vols eliminar <strong>TOTES</strong> les incidències de dispositius?
          </Typography>
          <Typography color="error" sx={{ mt: 2, fontWeight: 'bold' }}>
            Aquesta acció no es pot desfer!
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Total d'incidències: {incidents.length}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
            Cancel·lar
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteAll}
            disabled={deleting}
          >
            {deleting ? 'Eliminant...' : 'Sí, Eliminar Tot'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Diàleg assignar */}
      <Dialog open={assignDialogOpen} onClose={() => setAssignDialogOpen(false)}>
        <DialogTitle>Assignar Incidència</DialogTitle>
        <DialogContent>
          <Typography>
            Assignar aquesta incidència a un tècnic per començar el treball.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialogOpen(false)}>Cancel·lar</Button>
          <Button
            variant="contained"
            onClick={() => user && handleAssign(user.uid)}
          >
            Assignar-me
          </Button>
        </DialogActions>
      </Dialog>

      {/* Diàleg resoldre */}
      <ResolveIncidentDialog
        open={resolveDialogOpen}
        onClose={() => setResolveDialogOpen(false)}
        onResolve={handleResolve}
      />

      {/* Diàleg detalls incidència */}
      <Dialog 
        open={detailsDialogOpen} 
        onClose={() => setDetailsDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Detalls de la Incidència</DialogTitle>
        <DialogContent>
          {selectedIncident && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Títol
                </Typography>
                <Typography variant="body1" fontWeight="medium">
                  {selectedIncident.title}
                </Typography>
              </Box>

              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Descripció
                </Typography>
                <Typography variant="body1">
                  {selectedIncident.description}
                </Typography>
              </Box>

              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Dispositiu
                </Typography>
                <Typography variant="body1">
                  {assetNames[selectedIncident.assetId] || selectedIncident.assetId}
                </Typography>
              </Box>

              <Stack direction="row" spacing={2}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Estat
                  </Typography>
                  <Chip
                    label={STATE_LABELS[selectedIncident.state]}
                    color={STATE_COLORS[selectedIncident.state]}
                    size="small"
                    sx={{ mt: 0.5 }}
                  />
                </Box>

                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Prioritat
                  </Typography>
                  <Chip
                    label={PRIORITY_LABELS[selectedIncident.priority]}
                    color={PRIORITY_COLORS[selectedIncident.priority]}
                    size="small"
                    sx={{ mt: 0.5 }}
                  />
                </Box>
              </Stack>

              <Stack direction="row" spacing={2}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Reportat per
                  </Typography>
                  <Typography variant="body1">
                    {userNames[selectedIncident.reportedBy] || selectedIncident.reportedBy}
                  </Typography>
                </Box>

                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Assignat a
                  </Typography>
                  <Typography variant="body1">
                    {selectedIncident.assignedTo 
                      ? (userNames[selectedIncident.assignedTo] || selectedIncident.assignedTo)
                      : '-'}
                  </Typography>
                </Box>
              </Stack>

              <Stack direction="row" spacing={2}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Data de creació
                  </Typography>
                  <Typography variant="body2">
                    {selectedIncident.createdAt?.toLocaleString('ca-ES') || '-'}
                  </Typography>
                </Box>

                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Última actualització
                  </Typography>
                  <Typography variant="body2">
                    {selectedIncident.updatedAt?.toLocaleString('ca-ES') || '-'}
                  </Typography>
                </Box>
              </Stack>

              {selectedIncident.resolvedAt && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Data de resolució
                  </Typography>
                  <Typography variant="body2">
                    {selectedIncident.resolvedAt.toLocaleString('ca-ES')}
                  </Typography>
                </Box>
              )}

              {selectedIncident.resolution && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Resolució
                  </Typography>
                  <Typography variant="body1">
                    {selectedIncident.resolution}
                  </Typography>
                </Box>
              )}

              <Button
                variant="outlined"
                onClick={() => navigate(`/assets/${selectedIncident.assetId}`)}
                sx={{ mt: 1 }}
              >
                Veure Dispositiu
              </Button>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialogOpen(false)}>Tancar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// Diàleg per crear incidència
interface CreateIncidentDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function CreateIncidentDialog({ open, onClose, onSuccess }: CreateIncidentDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    assetId: '',
    title: '',
    description: '',
    priority: 'MEDIUM' as AssetIncidentPriority,
  });

  const handleSubmit = async () => {
    if (!user || !formData.assetId || !formData.title) {
      alert('Si us plau, emplena tots els camps obligatoris');
      return;
    }

    try {
      setLoading(true);
      
      // Buscar el activo por SACE ID o ID de Firestore
      const asset = await getAsset(formData.assetId);
      
      if (!asset) {
        alert(`No s'ha trobat cap dispositiu amb l'ID "${formData.assetId}". Verifica que el codi SACE sigui correcte.`);
        setLoading(false);
        return;
      }
      
      await createAssetIncident(
        {
          assetId: asset.id, // Usar el ID de Firestore del activo encontrado
          title: formData.title,
          description: formData.description,
          state: 'OPEN',
          priority: formData.priority,
          reportedBy: user.uid,
        },
        user.uid
      );
      onSuccess();
    } catch (error) {
      console.error('Error creant incidència:', error);
      alert('Error en crear la incidència');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Nova Incidència</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label="ID del Dispositiu (SACE)"
            value={formData.assetId}
            onChange={(e) => setFormData({ ...formData, assetId: e.target.value })}
            fullWidth
            required
          />
          <TextField
            label="Títol"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            fullWidth
            required
          />
          <TextField
            label="Descripció"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            fullWidth
            multiline
            rows={3}
          />
          <TextField
            select
            label="Prioritat"
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value as AssetIncidentPriority })}
            fullWidth
          >
            {(Object.keys(PRIORITY_LABELS) as AssetIncidentPriority[]).map((priority) => (
              <MenuItem key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel·lar
        </Button>
        <Button variant="contained" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Creant...' : 'Crear'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// Diàleg per resoldre incidència
interface ResolveIncidentDialogProps {
  open: boolean;
  onClose: () => void;
  onResolve: (resolution: string) => void;
}

function ResolveIncidentDialog({ open, onClose, onResolve }: ResolveIncidentDialogProps) {
  const [resolution, setResolution] = useState('');

  const handleResolve = () => {
    if (!resolution.trim()) {
      alert('Si us plau, descriu la resolució');
      return;
    }
    onResolve(resolution);
    setResolution('');
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Resoldre Incidència</DialogTitle>
      <DialogContent>
        <TextField
          label="Resolució"
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          fullWidth
          multiline
          rows={4}
          placeholder="Descriu com s'ha resolt la incidència..."
          sx={{ mt: 2 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel·lar</Button>
        <Button variant="contained" color="success" onClick={handleResolve}>
          Resoldre
        </Button>
      </DialogActions>
    </Dialog>
  );
}
