/**
 * Página de creación/edición de aulas
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Paper,
  Typography,
  TextField,
  Grid,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Alert,
  IconButton,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Autocomplete,
} from '@mui/material';
import { Save, ArrowBack, Delete, Add } from '@mui/icons-material';
import { useAuth } from '../../auth/useAuth';
import {
  getClassroomById,
  createClassroom,
  updateClassroom,
  assignPCToClassroom,
  assignAssetToClassroom,
  removePCFromClassroom,
  removeAssetFromClassroom,
} from '../../../services/classrooms';
import { listPCs } from '../../../services/pcs';
import { listAssets } from '../../../services/assets';
import { getIncidents } from '../../../services/incidents';

import { IncidentReportDialog } from '../../inventory/components/IncidentReportDialog';
import { IncidentDetailDialog } from '../../inventory/components/IncidentDetailDialog';
import { toDate } from '../../../utils/dates';
import type { CreateClassroomData, ClassroomType } from '../../../types/classroom';
import type { Incident } from '../../../shared/types';

const CLASSROOM_TYPES: { value: ClassroomType; label: string }[] = [
  { value: 'STANDARD', label: 'Estàndard' },
  { value: 'COMPUTER_LAB', label: 'Laboratori Informàtica' },
  { value: 'SCIENCE_LAB', label: 'Laboratori Ciències' },
  { value: 'WORKSHOP', label: 'Taller' },
  { value: 'AUDITORIUM', label: 'Auditori' },
  { value: 'LIBRARY', label: 'Biblioteca' },
  { value: 'MULTIMEDIA', label: 'Sala Multimèdia' },
];

const BUILDINGS = ['A', 'B', 'C'];
const FLOORS = ['0', '1', '2'];

export const ClassroomFormPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState<CreateClassroomData>({
    name: '',
    building: 'A',
    floor: '0',
    capacity: 30,
    type: 'STANDARD',
    hasProjector: false,
    hasSmartBoard: false,
    description: '',
  });

  const [assignedPCs, setAssignedPCs] = useState<any[]>([]);
  const [assignedAssets, setAssignedAssets] = useState<any[]>([]);
  const [availablePCs, setAvailablePCs] = useState<any[]>([]);
  const [availableAssets, setAvailableAssets] = useState<any[]>([]);
  const [addPCDialogOpen, setAddPCDialogOpen] = useState(false);
  const [addAssetDialogOpen, setAddAssetDialogOpen] = useState(false);
  const [selectedPC, setSelectedPC] = useState<any>(null);
  const [selectedAsset, setSelectedAsset] = useState<any>(null);

  // Incidents state
  const [incidents, setIncidents] = useState<Incident[]>([]);

  const [reportIncidentOpen, setReportIncidentOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (isEditMode && id) {
      loadClassroom();
    }
    loadDevices();
  }, [id, isEditMode]);

  const loadClassroom = async () => {
    try {
      const classroom = await getClassroomById(id!);
      if (!classroom) {
        setError('Aula no trobada');
        return;
      }

      setFormData({
        name: classroom.name,
        building: classroom.building,
        floor: classroom.floor,
        capacity: classroom.capacity,
        type: classroom.type,
        hasProjector: classroom.hasProjector,
        hasSmartBoard: classroom.hasSmartBoard,
        description: classroom.description,
      });

      // Cargar PCs y Assets asignados
      const pcsData = await listPCs();
      const assetsData = await listAssets();
      const allPCs = pcsData.pcs || [];
      const allAssets = assetsData.assets || [];

      const validPCs = allPCs.filter((pc: any) => classroom.assignedPCs.includes(pc.id));
      const validAssets = allAssets.filter((asset: any) => classroom.assignedAssets.includes(asset.id));

      setAssignedPCs(validPCs);
      setAssignedAssets(validAssets);

      // Limpiar IDs huérfanos (PCs o Assets que ya no existen)
      const validPCIds = validPCs.map((pc: any) => pc.id);
      const validAssetIds = validAssets.map((asset: any) => asset.id);

      if (user && (validPCIds.length !== classroom.assignedPCs.length ||
        validAssetIds.length !== classroom.assignedAssets.length)) {
        console.log('Limpiando IDs huérfanos...');
        await updateClassroom(id!, {
          ...classroom,
          assignedPCs: validPCIds,
          assignedAssets: validAssetIds,
        }, user.uid);
      }

      // Load incidents
      loadIncidents(id!);
    } catch (err) {
      console.error('Error loading classroom:', err);
      setError('Error al carregar l\'aula');
    }
  };

  const loadDevices = async () => {
    try {
      const [pcsData, assetsData] = await Promise.all([listPCs(), listAssets()]);
      setAvailablePCs(pcsData.pcs || []);
      setAvailableAssets(assetsData.assets || []);
    } catch (err) {
      console.error('Error loading devices:', err);
    }
  };

  const loadIncidents = async (classroomId: string) => {
    try {
      const classroomIncidents = await getIncidents(classroomId, true);
      setIncidents(classroomIncidents);
    } catch (err) {
      console.error('Error loading incidents:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      if (isEditMode && id) {
        await updateClassroom(id, formData, user.uid);
      } else {
        await createClassroom(formData, user.uid);
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/classrooms');
      }, 1500);
    } catch (err) {
      console.error('Error saving classroom:', err);
      setError('Error al desar l\'aula');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPC = async () => {
    if (!selectedPC || !id || !user) return;

    try {
      await assignPCToClassroom(id, selectedPC.id, user.uid);
      setAddPCDialogOpen(false);
      setSelectedPC(null);
      loadClassroom();
    } catch (err) {
      console.error('Error assigning PC:', err);
      setError('Error al assignar el PC');
    }
  };

  const handleAddAsset = async () => {
    if (!selectedAsset || !id || !user) return;

    try {
      await assignAssetToClassroom(id, selectedAsset.id, user.uid);
      setAddAssetDialogOpen(false);
      setSelectedAsset(null);
      loadClassroom();
    } catch (err) {
      console.error('Error assigning asset:', err);
      setError('Error al assignar l\'asset');
    }
  };

  const handleRemovePC = async (pcId: string) => {
    if (!id || !user) return;

    try {
      await removePCFromClassroom(id, pcId, user.uid);
      loadClassroom();
    } catch (err) {
      console.error('Error removing PC:', err);
      setError('Error al eliminar el PC');
    }
  };

  const handleRemoveAsset = async (assetId: string) => {
    if (!id || !user) return;

    try {
      await removeAssetFromClassroom(id, assetId, user.uid);
      loadClassroom();
    } catch (err) {
      console.error('Error removing asset:', err);
      setError('Error al eliminar l\'asset');
    }
  };

  return (
    <Box>
      <Box display="flex" alignItems="center" gap={2} mb={4}>
        <IconButton onClick={() => navigate('/classrooms')}>
          <ArrowBack />
        </IconButton>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          {isEditMode ? 'Editar Aula' : 'Nova Aula'}
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          Aula desada correctament
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: isEditMode ? 6 : 12 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Informació Bàsica
              </Typography>

              <TextField
                fullWidth
                label="Nom de l'aula"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                margin="normal"
                placeholder="Aula 101, Lab Informàtica A..."
              />

              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    select
                    label="Edifici"
                    value={formData.building}
                    onChange={(e) => setFormData({ ...formData, building: e.target.value })}
                    required
                  >
                    {BUILDINGS.map((building) => (
                      <MenuItem key={building} value={building}>
                        Edifici {building}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    fullWidth
                    select
                    label="Pis"
                    value={formData.floor}
                    onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                    required
                  >
                    {FLOORS.map((floor) => (
                      <MenuItem key={floor} value={floor}>
                        Pis {floor}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>

              <TextField
                fullWidth
                select
                label="Tipus d'aula"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as ClassroomType })}
                required
                margin="normal"
              >
                {CLASSROOM_TYPES.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                fullWidth
                type="number"
                label="Capacitat (persones)"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                required
                margin="normal"
                inputProps={{ min: 1, max: 500 }}
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.hasProjector}
                    onChange={(e) => setFormData({ ...formData, hasProjector: e.target.checked })}
                  />
                }
                label="Té projector"
                sx={{ mt: 2 }}
              />

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.hasSmartBoard}
                    onChange={(e) => setFormData({ ...formData, hasSmartBoard: e.target.checked })}
                  />
                }
                label="Té pissarra digital"
              />

              <TextField
                fullWidth
                multiline
                rows={3}
                label="Descripció"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                margin="normal"
                placeholder="Informació addicional sobre l'aula..."
              />

              <Box mt={3}>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<Save />}
                  disabled={loading}
                  fullWidth
                >
                  {loading ? 'Desant...' : 'Desar Aula'}
                </Button>
              </Box>
            </Paper>
          </Grid>

          {isEditMode && (
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 3, mb: 3 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">PCs Assignats ({assignedPCs.length})</Typography>
                  <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={() => setAddPCDialogOpen(true)}
                  >
                    Assignar PC
                  </Button>
                </Box>
                <Divider sx={{ mb: 2 }} />
                <List>
                  {assignedPCs.map((pc) => (
                    <ListItem key={pc.id}>
                      <ListItemText
                        primary={pc.tag || pc.id}
                        secondary={`${pc.cpu || 'Sense informació'}${pc.updateStatus?.message ? ` - 🤖 ${pc.updateStatus.message}` : ''}`}
                      />
                      <ListItemSecondaryAction>
                        <IconButton edge="end" onClick={() => handleRemovePC(pc.id)}>
                          <Delete />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                  {assignedPCs.length === 0 && (
                    <Typography variant="body2" color="text.secondary" textAlign="center">
                      No hi ha PCs assignats
                    </Typography>
                  )}
                </List>
              </Paper>

              <Paper sx={{ p: 3 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">Assets Assignats ({assignedAssets.length})</Typography>
                  <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={() => setAddAssetDialogOpen(true)}
                  >
                    Assignar Asset
                  </Button>
                </Box>
                <Divider sx={{ mb: 2 }} />
                <List>
                  {assignedAssets.map((asset) => (
                    <ListItem key={asset.id}>
                      <ListItemText
                        primary={asset.saceId || asset.id}
                        secondary={asset.deviceType || 'Sense tipus'}
                      />
                      <ListItemSecondaryAction>
                        <IconButton edge="end" onClick={() => handleRemoveAsset(asset.id)}>
                          <Delete />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                  {assignedAssets.length === 0 && (
                    <Typography variant="body2" color="text.secondary" textAlign="center">
                      No hi ha assets assignats
                    </Typography>
                  )}
                </List>
              </Paper>
            </Grid>
          )}
        </Grid>
      </form>

      {isEditMode && (
        <Paper sx={{ p: 3, mt: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">Incidències ({incidents.length})</Typography>
            <Button
              variant="contained"
              color="warning"
              onClick={() => setReportIncidentOpen(true)}
            >
              Reportar Incidència
            </Button>
          </Box>
          <Divider sx={{ mb: 2 }} />
          <List>
            {incidents.map((incident) => (
              <ListItem key={incident.id} alignItems="center" sx={{ py: 2 }}>
                <ListItemText
                  primary={incident.title}
                  secondary={
                    <>
                      <Typography component="span" variant="body2" color="text.primary">
                        {new Date(toDate(incident.createdAt)).toLocaleDateString()} - {incident.status}
                      </Typography>
                      {" — " + incident.description}
                    </>
                  }
                  sx={{ my: 0, mr: 2 }}
                />

                <Box display="flex" alignItems="center" gap={2} flexShrink={0}>
                  {(incident.driveFileId || incident.imageUrl) && (
                    <Box
                      component="img"
                      src={incident.driveFileId
                        ? `https://drive.google.com/thumbnail?id=${incident.driveFileId}&sz=w100`
                        : incident.imageUrl}
                      sx={{
                        width: 60,
                        height: 60,
                        objectFit: 'cover',
                        borderRadius: 1,
                        cursor: 'pointer',
                        border: '1px solid #eee'
                      }}
                      onClick={() => {
                        setSelectedIncident(incident);
                        setDetailDialogOpen(true);
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  )}

                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => {
                      setSelectedIncident(incident);
                      setDetailDialogOpen(true);
                    }}
                  >
                    Veure
                  </Button>
                </Box>
              </ListItem>
            ))}
            {
              incidents.length === 0 && (
                <Typography variant="body2" color="text.secondary" textAlign="center">
                  No hi ha incidències registrades
                </Typography>
              )
            }
          </List >
        </Paper >
      )}

      {/* Dialog para agregar PC */}
      <Dialog open={addPCDialogOpen} onClose={() => setAddPCDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Assignar PC a l'Aula</DialogTitle>
        <DialogContent>
          <Autocomplete
            options={availablePCs}
            getOptionLabel={(option) => `${option.tag || option.id} - ${option.cpu || 'Sense info'}`}
            value={selectedPC}
            onChange={(_, newValue) => setSelectedPC(newValue)}
            renderInput={(params) => (
              <TextField {...params} label="Selecciona un PC" margin="normal" />
            )}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddPCDialogOpen(false)}>Cancel·lar</Button>
          <Button onClick={handleAddPC} variant="contained" disabled={!selectedPC}>
            Assignar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog para agregar Asset */}
      <Dialog open={addAssetDialogOpen} onClose={() => setAddAssetDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Assignar Asset a l'Aula</DialogTitle>
        <DialogContent>
          <Autocomplete
            options={availableAssets}
            getOptionLabel={(option) => `${option.saceId || option.id} - ${option.deviceType || 'Sense info'}`}
            value={selectedAsset}
            onChange={(_, newValue) => setSelectedAsset(newValue)}
            renderInput={(params) => (
              <TextField {...params} label="Selecciona un Asset" margin="normal" />
            )}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddAssetDialogOpen(false)}>Cancel·lar</Button>
          <Button onClick={handleAddAsset} variant="contained" disabled={!selectedAsset}>
            Assignar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog para reportar incidencia */}
      {
        isEditMode && id && (
          <>
            <IncidentReportDialog
              open={reportIncidentOpen}
              onClose={() => {
                setReportIncidentOpen(false);
                loadIncidents(id);
              }}
              classroomId={id}
              classroomName={formData.name}
            />

            <IncidentDetailDialog
              open={detailDialogOpen}
              onClose={() => {
                setDetailDialogOpen(false);
                setSelectedIncident(null);
              }}
              incident={selectedIncident}
              classroomId={id}
              onUpdate={() => loadIncidents(id)}
            />
          </>
        )
      }
    </Box >
  );
};
