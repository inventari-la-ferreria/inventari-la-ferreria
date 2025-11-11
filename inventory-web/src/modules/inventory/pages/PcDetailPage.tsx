import React, { useState } from 'react';
import {
  Add as AddIcon,
  Edit as EditIcon,
  QrCode2 as QrIcon,
  Download as DownloadIcon,
  WarningAmber,
  Delete as DeleteIcon,
  LinkOff as LinkOffIcon,
} from '@mui/icons-material';
import {
  Alert,
  Snackbar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Paper,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import type { ChipProps } from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Timestamp, collection, doc, getDoc, getDocs, deleteDoc } from 'firebase/firestore';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../../../app/firebase';
import { useAuth } from '../../auth/useAuth';
import { PcFormDialog } from '../components/PcFormDialogClean';
import { QrViewerDialog } from '../components/QrViewerDialog';
// Reemplaza el sistema anterior de incidencias por el panel unificado estilo Assets
import PcIncidentsPanel from '../components/PcIncidentsPanel';
import { UpgradeDialog } from '../components/UpgradeDialog';
import { ActionHistory } from '../components/ActionHistory';
import { AssignAccessoryDialog } from '../components/AssignAccessoryDialog';
import type { Pc, Upgrade } from '../../../shared/types';
import { getAccessoriesByPc, unassignAccessory } from '../../../services/accessories';
import { generatePcReport } from '../../../services/pcReport';

type FirestorePc = Omit<Pc, 'createdAt' | 'updatedAt'> & {
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
};

type FirestoreUpgrade = Omit<Upgrade, 'date'> & {
  date?: Timestamp | Date | null;
};

const statusColor = (status: Pc['status']): ChipProps['color'] => {
  switch (status) {
    case 'ok':
      return 'success';
    case 'maintenance':
      return 'warning';
    case 'down':
      return 'error';
    default:
      return 'default';
  }
};

const getPcStatusLabel = (status: Pc['status']): string => {
  switch (status) {
    case 'ok':
      return 'Operatiu';
    case 'maintenance':
      return 'En manteniment';
    case 'down':
      return 'Fora de servei';
    default:
      return 'Desconegut';
  }
};

const getAccessoryStatusLabel = (status?: string): string => {
  switch (status) {
    case 'active':
      return 'Actiu';
    case 'spare':
      return 'Recanvi';
    case 'broken':
      return 'Trencat';
    case 'lost':
      return 'Perdut';
    default:
      return 'Desconegut';
  }
};

const toDate = (value?: Timestamp | Date | null): Date | null => {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  return value as Date | null;
};

const PcDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canManage = user?.role === 'teacher' || user?.role === 'admin' || user?.role === 'intern';
  const isAdmin = user?.role === 'admin';

  const [tabIndex, setTabIndex] = useState(0);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  // Eliminado diálogo de incidencias antiguo
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isUpgradeDialogOpen, setIsUpgradeDialogOpen] = useState(false);
  const [isAccessoryDialogOpen, setIsAccessoryDialogOpen] = useState(false);
  const [unassignDialog, setUnassignDialog] = useState<{ open: boolean; accessory: any | null }>({ open: false, accessory: null });
  const [isUnassigning, setIsUnassigning] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('No ID provided');
      await deleteDoc(doc(db, 'pcs', id));
    },
    onSuccess: async () => {
      // Registrar l'esborrat del PC
      try {
        if (user) {
          const { logAction } = await import('../../../services/logs');
          await logAction(
            { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role } as any,
            'PC_DELETE',
            `Eliminat equip ${pc.tag}`,
            id,
            pc.tag
          );
        }
      } catch (e) {
        console.warn('No s\'ha pogut registrar l\'esborrat a l\'historial:', e);
      }
      queryClient.invalidateQueries({ queryKey: ['pcs'] });
      navigate('/pcs');
    },
  });

  const pcQuery = useQuery({
    queryKey: ['pc', id],
    queryFn: async () => {
      if (!id) return null;
      const snapshot = await getDoc(doc(db, 'pcs', id));
      if (!snapshot.exists()) return null;
      const data = snapshot.data() as FirestorePc;
      return {
        ...data,
        id: snapshot.id,
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      } as Pc;
    },
  });

  const componentsQuery = useQuery({
    queryKey: ['pc-accessories', id],
    queryFn: async () => {
      if (!id) return [];
      return await getAccessoriesByPc(id);
    },
    enabled: Boolean(id),
  });

  const handleUnassignAccessory = async (accessory: any) => {
    if (!user || !id) return;
    setIsUnassigning(true);
    try {
      await unassignAccessory(accessory.id, accessory.name, user.uid, user.email || '', id);
      setNotification({ type: 'success', message: 'Accessori desassignat correctament' });
      setUnassignDialog({ open: false, accessory: null });
      componentsQuery.refetch();
    } catch (error: any) {
      setNotification({ type: 'error', message: error?.message || "Error en desassignar l'accessori" });
    } finally {
      setIsUnassigning(false);
    }
  };

  const upgradesQuery = useQuery({
    queryKey: ['pc-upgrades', id],
    queryFn: async () => {
      if (!id) return [] as Upgrade[];
      const snapshot = await getDocs(collection(db, 'pcs', id, 'upgrades'));
      return snapshot.docs.map((doc) => {
        const data = doc.data() as FirestoreUpgrade;
        return {
          ...data,
          id: doc.id,
          date: toDate(data.date),
        } as Upgrade;
      });
    },
    enabled: Boolean(id),
  });

  if (pcQuery.isLoading) {
    return (
      <Stack spacing={3}>
        <Skeleton variant="text" width="40%" height={40} />
        <Paper sx={{ p: 3 }}>
          <Skeleton variant="text" width="30%" height={32} />
          <Skeleton variant="text" width="50%" height={24} />
          <Skeleton variant="rectangular" height={180} sx={{ mt: 3, borderRadius: 2 }} />
        </Paper>
      </Stack>
    );
  }

  if (!pcQuery.data) {
    return (
      <Alert severity="warning" icon={<WarningAmber />}>
        No s\'ha trobat l\'equip sol·licitat o no tens permisos per veure\'l.
      </Alert>
    );
  }

  const pc = pcQuery.data;

  // Normalizar campos para vista: soportar esquema nou (specs.*) i legacy (top-level)
  const viewCpu = (pc as any).specs?.cpu ?? (pc as any).cpu ?? '-';
  const viewRam = (pc as any).specs?.ram ?? (pc as any).ram ?? (pc as any).ram_gb ?? '-';
  const viewStorage = (pc as any).specs?.storage
    ?? ((pc as any).storage_capacity_gb ? `${(pc as any).storage_capacity_gb} GB${(pc as any).storage_type ? ' ' + (pc as any).storage_type : ''}` : (pc as any).storage)
    ?? '-';
  const viewGpu = (pc as any).specs?.gpu ?? (pc as any).gpu ?? '';
  const viewModel = (pc as any).specs?.model ?? (pc as any).model ?? (pc as any).brand_model ?? '-';

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, alignItems: { md: 'center' } }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" gutterBottom>
            Equip {pc.tag}
          </Typography>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ flexWrap: 'wrap' }}>
            <Chip label={getPcStatusLabel(pc.status)} color={statusColor(pc.status)} />
            <Typography variant="body2" color="text.secondary">
              Ubicació: <strong>{pc.location}</strong>
            </Typography>
          </Stack>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<QrIcon />} onClick={() => setIsQrOpen(true)}>
            Veure QR
          </Button>
          {(user?.role === 'admin' || user?.role === 'teacher') && (
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={() => generatePcReport(pc)}
            >
              Descarregar informe PC
            </Button>
          )}
          {canManage && (
            <>
              <Button variant="contained" startIcon={<EditIcon />} onClick={() => setIsEditOpen(true)}>
                Editar equip
              </Button>
              {/* Botón de reportar incidència eliminado: creación se gestiona en el panel de incidències */}
            </>
          )}
          {isAdmin && (
            <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => setIsDeleteDialogOpen(true)}>
              Eliminar
            </Button>
          )}
        </Stack>
      </Box>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Especificacions tècniques
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(2, 1fr)',
            },
            gap: 2,
            mt: 2,
          }}
        >
          <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Processador
            </Typography>
            <Typography variant="h6">{viewCpu}</Typography>
          </Paper>

          <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Memòria RAM
            </Typography>
            <Typography variant="h6">{String(viewRam).toString()} {String(viewRam).toString().includes('GB') ? '' : (viewRam !== '-' ? 'GB' : '')}</Typography>
          </Paper>

          <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Emmagatzematge
            </Typography>
            <Typography variant="h6">{viewStorage}</Typography>
          </Paper>

          {viewGpu && (
            <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Targeta gràfica
              </Typography>
              <Typography variant="h6">{viewGpu}</Typography>
            </Paper>
          )}

          <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Model
            </Typography>
            <Typography variant="h6">{viewModel}</Typography>
          </Paper>

          {/* ✨ Mostrar el número SACE si existeix */}
          {(pc as any).saceNumber && (
            <Paper sx={{ p: 2, bgcolor: 'background.paper', borderLeft: '3px solid #0d6efd' }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Número SACE
              </Typography>
              <Typography variant="h6" sx={{ fontFamily: 'monospace' }}>
                {(pc as any).saceNumber}
              </Typography>
            </Paper>
          )}
        </Box>
      </Paper>

      <Paper sx={{ width: '100%' }}>
        <Tabs value={tabIndex} onChange={(_e, value) => setTabIndex(value)} textColor="primary" indicatorColor="primary" variant="scrollable">
          <Tab label="Accessoris" />
          <Tab label="Actualitzacions" />
          <Tab label="Historial" />
          <Tab label="Incidències" />
        </Tabs>
        <Divider />
        <Box sx={{ p: 3 }}>
          {tabIndex === 0 && (
            <Stack spacing={2}>
              {canManage && (
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => setIsAccessoryDialogOpen(true)}>
                  Afegir accessori
                </Button>
              )}
              {componentsQuery.isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} variant="rectangular" height={96} sx={{ borderRadius: 2 }} />
                ))
              ) : !componentsQuery.data || componentsQuery.data.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No hi ha accessoris registrats per a aquest equip.</Typography>
              ) : (
                componentsQuery.data.map((accessory) => (
                  <Paper key={accessory.id} sx={{ p: 2, borderRadius: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                      <Typography variant="h6">{accessory.name}</Typography>
                      <Typography variant="body2" color="text.secondary">Tipus: {accessory.type}</Typography>
                      {accessory.serialNumber && <Typography variant="body2" color="text.secondary">Número de sèrie: {accessory.serialNumber}</Typography>}
                      <Chip
                        label={getAccessoryStatusLabel(accessory.status)}
                        color={accessory.status === 'active' ? 'success' : accessory.status === 'spare' ? 'info' : 'default'}
                        size="small"
                        sx={{ mt: 1 }}
                      />
                    </Box>
                    {canManage && (
                      <Button
                        variant="outlined"
                        color="warning"
                        size="small"
                        startIcon={<LinkOffIcon />}
                        onClick={() => setUnassignDialog({ open: true, accessory })}
                      >
                        Desassignar
                      </Button>
                    )}
                  </Paper>
                ))
              )}
            </Stack>
          )}

          {tabIndex === 1 && (
            <Stack spacing={2}>
              {canManage && (
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => setIsUpgradeDialogOpen(true)}>
                  Afegir actualització
                </Button>
              )}
              {upgradesQuery.isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} variant="rectangular" height={96} sx={{ borderRadius: 2 }} />
                ))
              ) : !upgradesQuery.data || upgradesQuery.data.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No hi ha actualitzacions registrades per a aquest equip.</Typography>
              ) : (
                upgradesQuery.data.map((upgrade) => (
                  <Paper key={upgrade.id} sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="h6">{upgrade.type}</Typography>
                    <Typography variant="body1">{upgrade.description}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Data: {upgrade.date ? upgrade.date.toLocaleDateString('ca-ES') : 'Sense data'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">Realitzat per: {upgrade.performedBy}</Typography>
                  </Paper>
                ))
              )}
            </Stack>
          )}

          {tabIndex === 3 && (
            (user?.role === 'admin' || user?.role === 'teacher') ? (
              <PcIncidentsPanel pcId={pc.id} />
            ) : (
              <Alert severity="info">
                No tens permisos per veure les incidències
              </Alert>
            )
          )}

          {tabIndex === 2 && (
            <ActionHistory pcId={pc.id} />
          )}
        </Box>
      </Paper>

      <PcFormDialog open={isEditOpen} onClose={() => setIsEditOpen(false)} pc={pc} onSuccess={() => setIsEditOpen(false)} />

      <QrViewerDialog open={isQrOpen} onClose={() => setIsQrOpen(false)} pcId={pc.id} pcTag={pc.tag} qrPath={pc.qrPath} />

      {/* Eliminado IncidentDialog: creación ahora dentro de PcIncidentsPanel */}

      <Dialog open={isDeleteDialogOpen} onClose={() => setIsDeleteDialogOpen(false)}>
        <DialogTitle>Eliminar equip</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Estàs segur que vols eliminar l'equip <strong>{pc.tag}</strong>? Aquesta acció no es pot desfer.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsDeleteDialogOpen(false)}>Cancel·lar</Button>
          <Button
            onClick={() => {
              deleteMutation.mutate();
              setIsDeleteDialogOpen(false);
            }}
            color="error"
            variant="contained"
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'Eliminant...' : 'Eliminar'}
          </Button>
        </DialogActions>
      </Dialog>

      <UpgradeDialog
        open={isUpgradeDialogOpen}
        onClose={() => setIsUpgradeDialogOpen(false)}
        pcId={pc.id}
        pcTag={pc.tag}
        onSuccess={() => {
          upgradesQuery.refetch();
          setIsUpgradeDialogOpen(false);
        }}
      />

      <AssignAccessoryDialog
        open={isAccessoryDialogOpen}
        onClose={() => setIsAccessoryDialogOpen(false)}
        pcId={pc.id}
        onSuccess={() => {
          componentsQuery.refetch();
          setIsAccessoryDialogOpen(false);
        }}
      />

      {/* Diàleg de confirmació de desassignació */}
      {unassignDialog.open && unassignDialog.accessory && (
        <Dialog open onClose={() => !isUnassigning && setUnassignDialog({ open: false, accessory: null })}>
          <DialogTitle>Desassignar accessori</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Segur que vols desassignar l'accessori "{unassignDialog.accessory.name}" d'aquest PC?
            </DialogContentText>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              L'accessori passarà a estat "Recanvi" i estarà disponible per assignar-lo a un altre PC.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setUnassignDialog({ open: false, accessory: null })} disabled={isUnassigning}>
              Cancel·lar
            </Button>
            <Button 
              color="warning" 
              variant="contained"
              onClick={() => handleUnassignAccessory(unassignDialog.accessory!)} 
              disabled={isUnassigning}
            >
              {isUnassigning ? 'Desassignant...' : 'Desassignar'}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Notificació */}
      <Snackbar 
        open={!!notification} 
        autoHideDuration={4000} 
        onClose={() => setNotification(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={notification?.type ?? 'success'} onClose={() => setNotification(null)}>
          {notification?.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
};

export default PcDetailPage;
