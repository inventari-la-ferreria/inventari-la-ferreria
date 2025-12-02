/**
 * Página principal de gestión de aulas
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  TextField,
  InputAdornment,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  MeetingRoom,
  Computer,
  Devices,
  Videocam,
  SmartDisplay,
  Search,
  School,
} from '@mui/icons-material';
import { setExamModeForClassroom } from '../../../services/pcs';
import { FormControlLabel, Switch } from '@mui/material';
import { useAuth } from '../../auth/useAuth';
import { listClassrooms, deleteClassroom, getClassroomStats } from '../../../services/classrooms';
import type { Classroom } from '../../../types/classroom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../../app/firebase';

const CLASSROOM_TYPE_LABELS = {
  STANDARD: 'Estàndard',
  COMPUTER_LAB: 'Lab. Informàtica',
  SCIENCE_LAB: 'Lab. Ciències',
  WORKSHOP: 'Taller',
  AUDITORIUM: 'Auditori',
  LIBRARY: 'Biblioteca',
  MULTIMEDIA: 'Multimèdia',
};

export const ClassroomsListPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [filteredClassrooms, setFilteredClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [classroomToDelete, setClassroomToDelete] = useState<Classroom | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState<any>(null);
  const [existingPCIds, setExistingPCIds] = useState<Set<string>>(new Set());

  const [existingAssetIds, setExistingAssetIds] = useState<Set<string>>(new Set());

  // Exam Mode State
  const [examModeDialogOpen, setExamModeDialogOpen] = useState(false);
  const [classroomForExam, setClassroomForExam] = useState<Classroom | null>(null);
  const [examModeEnabled, setExamModeEnabled] = useState(false);
  const [updatingExamMode, setUpdatingExamMode] = useState(false);

  useEffect(() => {
    loadDeviceIds();
    loadClassrooms();
    loadStats();
  }, []);

  const loadDeviceIds = async () => {
    try {
      const [pcsSnapshot, assetsSnapshot] = await Promise.all([
        getDocs(collection(db, 'pcs')),
        getDocs(collection(db, 'assets')),
      ]);
      setExistingPCIds(new Set(pcsSnapshot.docs.map((doc) => doc.id)));
      setExistingAssetIds(new Set(assetsSnapshot.docs.map((doc) => doc.id)));
    } catch (err) {
      console.error('Error loading device IDs:', err);
    }
  };

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredClassrooms(classrooms);
    } else {
      const term = searchTerm.toLowerCase();
      setFilteredClassrooms(
        classrooms.filter(
          (c) =>
            c.name.toLowerCase().includes(term) ||
            c.building.toLowerCase().includes(term) ||
            c.floor.toLowerCase().includes(term)
        )
      );
    }
  }, [searchTerm, classrooms]);

  const loadClassrooms = async () => {
    try {
      setLoading(true);
      const data = await listClassrooms();
      setClassrooms(data);
      setFilteredClassrooms(data);
    } catch (err) {
      console.error('Error loading classrooms:', err);
      setError('Error al carregar les aules');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const data = await getClassroomStats();
      setStats(data);
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  };

  const handleDelete = async () => {
    if (!classroomToDelete) return;

    try {
      await deleteClassroom(classroomToDelete.id);
      setDeleteDialogOpen(false);
      setClassroomToDelete(null);
      loadClassrooms();
      loadStats();
    } catch (err) {
      console.error('Error deleting classroom:', err);
      setError('Error al eliminar l\'aula');
    }
  };

  const handleExamModeClick = (classroom: Classroom) => {
    setClassroomForExam(classroom);
    setExamModeEnabled(false); // Default to false or fetch current state if possible? 
    // Since it's a bulk action and PCs might have mixed states, defaulting to false (off) or requiring explicit user choice is safer.
    // Let's assume user wants to SET a state, so starting with false is fine, they can toggle to true.
    setExamModeDialogOpen(true);
  };

  const handleSaveExamMode = async () => {
    if (!classroomForExam || !user) return;
    setUpdatingExamMode(true);
    try {
      await setExamModeForClassroom(classroomForExam.name, examModeEnabled, user.uid);
      // Show success message?
      setError(null); // Clear errors
      // Maybe use a snackbar but we don't have one here. Alert in dialog?
      setExamModeDialogOpen(false);
      setClassroomForExam(null);
    } catch (err) {
      console.error('Error setting exam mode:', err);
      setError('Error al actualitzar el mode examen');
    } finally {
      setUpdatingExamMode(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>Carregant aules...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            Gestió d'Aules
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Administra les aules i assigna dispositius
          </Typography>
        </Box>
        {isAdmin && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/classrooms/create')}
          >
            Nova Aula
          </Button>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Stats */}
      {stats && (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <MeetingRoom color="primary" fontSize="large" />
                  <Box>
                    <Typography variant="h4" fontWeight={600}>
                      {stats.total}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Aules
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Computer color="success" fontSize="large" />
                  <Box>
                    <Typography variant="h4" fontWeight={600}>
                      {stats.totalPCs}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      PCs Assignats
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Devices color="info" fontSize="large" />
                  <Box>
                    <Typography variant="h4" fontWeight={600}>
                      {stats.totalAssets}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Assets Assignats
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Videocam color="warning" fontSize="large" />
                  <Box>
                    <Typography variant="h4" fontWeight={600}>
                      {stats.withProjector}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Amb Projector
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Search */}
      <TextField
        fullWidth
        placeholder="Cerca per nom, edifici o pis..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        sx={{ mb: 3 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search />
            </InputAdornment>
          ),
        }}
      />

      {/* Classrooms Grid */}
      <Grid container spacing={3}>
        {filteredClassrooms.map((classroom) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={classroom.id}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4,
                },
              }}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
                  <Typography variant="h6" fontWeight={600}>
                    {classroom.name}
                  </Typography>
                  {isAdmin && (
                    <Box>
                      <IconButton size="small" onClick={() => navigate(`/classrooms/${classroom.id}`)}>
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => {
                          setClassroomToDelete(classroom);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleExamModeClick(classroom)}
                        title="Gestionar Mode Examen"
                      >
                        <School fontSize="small" />
                      </IconButton>
                    </Box>
                  )}
                </Box>

                <Box display="flex" gap={1} mb={2}>
                  <Chip label={`Edifici ${classroom.building}`} size="small" />
                  <Chip label={`Pis ${classroom.floor}`} size="small" />
                  <Chip label={CLASSROOM_TYPE_LABELS[classroom.type]} size="small" color="primary" />
                </Box>

                <Box display="flex" flexDirection="column" gap={1}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Typography variant="body2" color="text.secondary">
                      Capacitat: {classroom.capacity} persones
                    </Typography>
                  </Box>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Computer fontSize="small" color="action" />
                    <Typography variant="body2">
                      {classroom.assignedPCs.filter(id => existingPCIds.has(id)).length} PCs
                    </Typography>
                  </Box>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Devices fontSize="small" color="action" />
                    <Typography variant="body2">
                      {classroom.assignedAssets.filter(id => existingAssetIds.has(id)).length} Assets
                    </Typography>
                  </Box>
                  <Box display="flex" gap={1} mt={1}>
                    {classroom.hasProjector && (
                      <Chip icon={<Videocam />} label="Projector" size="small" variant="outlined" />
                    )}
                    {classroom.hasSmartBoard && (
                      <Chip icon={<SmartDisplay />} label="Pissarra Digital" size="small" variant="outlined" />
                    )}
                  </Box>
                </Box>

                {classroom.description && (
                  <Typography variant="body2" color="text.secondary" mt={2}>
                    {classroom.description}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredClassrooms.length === 0 && (
        <Box textAlign="center" py={8}>
          <MeetingRoom sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            {searchTerm ? 'No s\'han trobat aules' : 'No hi ha aules creades'}
          </Typography>
          {isAdmin && !searchTerm && (
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/classrooms/create')}
              sx={{ mt: 2 }}
            >
              Crear Primera Aula
            </Button>
          )}
        </Box>
      )}

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Eliminar Aula</DialogTitle>
        <DialogContent>
          <Typography>
            Segur que vols eliminar l'aula <strong>{classroomToDelete?.name}</strong>?
          </Typography>
          {classroomToDelete && (classroomToDelete.assignedPCs.length > 0 || classroomToDelete.assignedAssets.length > 0) && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Aquesta aula té {classroomToDelete.assignedPCs.length} PCs i {classroomToDelete.assignedAssets.length} assets assignats.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel·lar</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Exam Mode Dialog */}
      <Dialog open={examModeDialogOpen} onClose={() => setExamModeDialogOpen(false)}>
        <DialogTitle>Mode Examen - {classroomForExam?.name}</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            Activa o desactiva el bloqueig de llocs d'IA per a tots els PCs d'aquesta aula.
          </Typography>
          <FormControlLabel
            control={
              <Switch
                checked={examModeEnabled}
                onChange={(e) => setExamModeEnabled(e.target.checked)}
                color="error"
              />
            }
            label={
              <Typography color={examModeEnabled ? 'error' : 'textPrimary'} fontWeight={examModeEnabled ? 'bold' : 'normal'}>
                {examModeEnabled ? 'ACTIVAR BLOQUEIG (Mode Examen)' : 'DESACTIVAR BLOQUEIG (Accés Lliure)'}
              </Typography>
            }
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setExamModeDialogOpen(false)}>Cancel·lar</Button>
          <Button
            onClick={handleSaveExamMode}
            color={examModeEnabled ? "error" : "primary"}
            variant="contained"
            disabled={updatingExamMode}
          >
            {updatingExamMode ? 'Aplicant...' : 'Aplicar Canvis'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
