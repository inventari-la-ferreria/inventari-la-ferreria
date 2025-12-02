import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  type ChipProps,
  IconButton,
  InputAdornment,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
  Dialog,
  DialogTitle,
  Card,
  CardContent,
  CardActions,
  Divider,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  Restore as RestoreIcon,
  LinkOff as LinkOffIcon,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { removeAccessory, unassignAccessory } from '../../../services/accessories';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import type { Accessory } from '../../../shared/types';
import { useAuth } from '../../auth/useAuth';
import { AccessoryFormDialog } from '../components/AccessoryFormDialog';
import { DeletedAccessoriesDialog } from '../components/DeletedAccessoriesDialog';

const PAGE_SIZE = 10;

const getStatusColor = (status: Accessory['status']): ChipProps['color'] => {
  switch (status) {
    case 'active':
      return 'success';
    case 'spare':
      return 'info';
    case 'broken':
      return 'error';
    case 'lost':
      return 'default';
    default:
      return 'default';
  }
};

const getStatusLabel = (status: Accessory['status']): string => {
  switch (status) {
    case 'active':
      return 'ACTIU';
    case 'spare':
      return 'RECANVI';
    case 'broken':
      return 'TRENCAT';
    case 'lost':
      return 'PERDUT';
    default:
      return 'DESCONEGUT';
  }
};

const getTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    cable: 'Cable',
    adapter: 'Adaptador',
    converter: 'Convertidor',
    charger: 'Carregador',
    accessory_generic: 'Accessori',
  };
  return labels[type] || type;
};

const formatDate = (date: Date | null | undefined): string => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('ca-ES');
};

export const AccessoriesPage = () => {
  const isMobile = useMediaQuery('(max-width:480px)');
  const { user } = useAuth();
  const [page, setPage] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeletedDialogOpen, setIsDeletedDialogOpen] = useState(false);
  const [selectedAccessory, setSelectedAccessory] = useState<Accessory | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; accessory: Accessory | null }>({ open: false, accessory: null });
  const [unassignDialog, setUnassignDialog] = useState<{ open: boolean; accessory: Accessory | null }>({ open: false, accessory: null });
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUnassigning, setIsUnassigning] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  
  const handleDeleteAccessory = async (accessory: Accessory) => {
    if (!user) return;
    setIsDeleting(true);
    try {
      await removeAccessory(accessory.id, accessory.name, user.uid, user.email || '', accessory.pcId);
      setNotification({ type: 'success', message: 'Accessori eliminat correctament' });
      setDeleteDialog({ open: false, accessory: null });
      refetch();
    } catch (error: any) {
      setNotification({ type: 'error', message: error?.message || 'Error en eliminar l\'accessori' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUnassignAccessory = async (accessory: Accessory) => {
    if (!user || !accessory.pcId) return;
    setIsUnassigning(true);
    try {
      await unassignAccessory(accessory.id, accessory.name, user.uid, user.email || '', accessory.pcId);
      setNotification({ type: 'success', message: 'Accessori desassignat correctament' });
      setUnassignDialog({ open: false, accessory: null });
      refetch();
    } catch (error: any) {
      setNotification({ type: 'error', message: error?.message || 'Error en desassignar l\'accessori' });
    } finally {
      setIsUnassigning(false);
    }
  };

  const canManage = user?.role === 'admin' || user?.role === 'operator';

  const { data: accessories = [], isLoading, refetch } = useQuery({
    queryKey: ['accessories'],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, 'accessories'));
      return snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
        .filter((acc: any) => acc.status !== 'lost')
        .map((acc: any) => ({
          ...acc,
          purchaseDate: acc.purchaseDate?.toDate?.() || null,
          installDate: acc.installDate?.toDate?.() || null,
          removalDate: acc.removalDate?.toDate?.() || null,
          warrantyUntil: acc.warrantyUntil?.toDate?.() || null,
        })) as Accessory[];
    },
  });

  const filteredAccessories = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return accessories;
    }

    return accessories.filter((acc) =>
      [acc.name, acc.type, acc.vendor, acc.serialNumber]
        .map((value) => (value ?? '').toLowerCase())
        .some((value) => value.includes(term))
    );
  }, [accessories, searchTerm]);

  const paginatedAccessories = useMemo(() => {
    const start = page * PAGE_SIZE;
    return filteredAccessories.slice(start, start + PAGE_SIZE);
  }, [filteredAccessories, page]);

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  const handleAddAccessory = () => {
    setSelectedAccessory(null);
    setIsFormOpen(true);
  };

  const handleEditAccessory = (accessory: Accessory) => {
    setSelectedAccessory(accessory);
    setIsFormOpen(true);
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setSelectedAccessory(null);
    refetch();
  };

  const handleDeletedDialogClose = () => {
    setIsDeletedDialogOpen(false);
    refetch();
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, p: { xs: 2, md: 0 } }}>
      <Stack spacing={2}>
        <Box>
          <Typography variant={isMobile ? "h5" : "h4"} gutterBottom>
            Accessoris
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Gestiona cables, adaptadors, hubs i altres accessoris de l'inventari.
          </Typography>
        </Box>
        <TextField
          size="small"
          fullWidth
          placeholder={isMobile ? "Cercar..." : "Cercar per nom, tipus o marca"}
          value={searchTerm}
          onChange={handleSearchChange}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        {canManage && (
          <Stack direction={isMobile ? "column" : "row"} spacing={1}>
            <Button 
              variant="outlined" 
              startIcon={!isMobile && <RestoreIcon />} 
              onClick={() => setIsDeletedDialogOpen(true)}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              {isMobile ? 'Veure Eliminats' : 'Veure Eliminats'}
            </Button>
            <Button 
              variant="contained" 
              startIcon={!isMobile && <AddIcon />} 
              onClick={handleAddAccessory}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              {isMobile ? '+ Nou Accessori' : 'Nou Accessori'}
            </Button>
          </Stack>
        )}
      </Stack>

      {isMobile ? (
        <Stack spacing={2}>
          {isLoading &&
            Array.from({ length: 3 }).map((_, index) => (
              <Card key={index}>
                <CardContent>
                  <Skeleton variant="text" width="60%" height={32} />
                  <Skeleton variant="text" width="40%" />
                  <Skeleton variant="text" width="80%" />
                </CardContent>
              </Card>
            ))}

          {!isLoading &&
            paginatedAccessories.map((accessory) => (
              <Card key={accessory.id}>
                <CardContent>
                  <Stack spacing={1}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {accessory.name}
                      </Typography>
                      <Chip 
                        label={getStatusLabel(accessory.status)} 
                        color={getStatusColor(accessory.status)} 
                        size="small" 
                        sx={{ fontWeight: 600 }} 
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      🏷️ {getTypeLabel(accessory.type)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      📦 Quantitat: {accessory.quantity}
                    </Typography>
                    {accessory.vendor && (
                      <Typography variant="body2" color="text.secondary">
                        🏭 {accessory.vendor}
                      </Typography>
                    )}
                    {accessory.purchaseDate && (
                      <Typography variant="caption" color="text.secondary">
                        📅 Compra: {formatDate(accessory.purchaseDate)}
                      </Typography>
                    )}
                  </Stack>
                </CardContent>
                {canManage && (
                  <>
                    <Divider />
                    <CardActions sx={{ justifyContent: 'flex-end', px: 2 }}>
                      {accessory.pcId && (
                        <IconButton 
                          size="small" 
                          onClick={() => setUnassignDialog({ open: true, accessory })} 
                          title="Desassignar"
                          color="warning"
                        >
                          <LinkOffIcon />
                        </IconButton>
                      )}
                      <IconButton size="small" onClick={() => handleEditAccessory(accessory)} title="Editar">
                        <EditIcon />
                      </IconButton>
                      <IconButton size="small" onClick={() => setDeleteDialog({ open: true, accessory })} title="Eliminar">
                        <DeleteIcon />
                      </IconButton>
                    </CardActions>
                  </>
                )}
              </Card>
            ))}

          {!isLoading && paginatedAccessories.length === 0 && (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No s'han trobat accessoris que coincideixin amb la cerca.
              </Typography>
            </Paper>
          )}

          {filteredAccessories.length > PAGE_SIZE && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Button 
                  size="small" 
                  disabled={page === 0}
                  onClick={() => handleChangePage(null, page - 1)}
                >
                  Anterior
                </Button>
                <Typography variant="body2">
                  {page + 1} / {Math.ceil(filteredAccessories.length / PAGE_SIZE)}
                </Typography>
                <Button 
                  size="small" 
                  disabled={page >= Math.ceil(filteredAccessories.length / PAGE_SIZE) - 1}
                  onClick={() => handleChangePage(null, page + 1)}
                >
                  Següent
                </Button>
              </Stack>
            </Box>
          )}
        </Stack>
      ) : (
        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
          <TableContainer>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Nom</TableCell>
                  <TableCell>Tipus</TableCell>
                  <TableCell>Quantitat</TableCell>
                  <TableCell>Estat</TableCell>
                  <TableCell>Marca</TableCell>
                  <TableCell>Data Compra</TableCell>
                  <TableCell align="right">Accions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading &&
                  Array.from({ length: PAGE_SIZE }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                    </TableRow>
                  ))}

                {!isLoading &&
                  paginatedAccessories.map((accessory) => (
                    <TableRow key={accessory.id} hover>
                      <TableCell>{accessory.name}</TableCell>
                      <TableCell>{getTypeLabel(accessory.type)}</TableCell>
                      <TableCell>{accessory.quantity}</TableCell>
                      <TableCell>
                        <Chip 
                          label={getStatusLabel(accessory.status)} 
                          color={getStatusColor(accessory.status)} 
                          size="small" 
                          sx={{ fontWeight: 600 }} 
                        />
                      </TableCell>
                      <TableCell>{accessory.vendor || '-'}</TableCell>
                      <TableCell>{formatDate(accessory.purchaseDate)}</TableCell>
                      <TableCell align="right">
                        {canManage && (
                          <>
                            {accessory.pcId && (
                              <IconButton 
                                size="small" 
                                onClick={() => setUnassignDialog({ open: true, accessory })} 
                                title="Desassignar de PC"
                                color="warning"
                              >
                                <LinkOffIcon />
                              </IconButton>
                            )}
                            <IconButton size="small" onClick={() => handleEditAccessory(accessory)} title="Editar">
                              <EditIcon />
                            </IconButton>
                            <IconButton size="small" onClick={() => setDeleteDialog({ open: true, accessory })} title="Eliminar">
                              <DeleteIcon />
                            </IconButton>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}

                {!isLoading && paginatedAccessories.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <Typography variant="body2" color="text.secondary" sx={{ py: 4 }}>
                        No s'han trobat accessoris que coincideixin amb la cerca.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={filteredAccessories.length}
            rowsPerPage={PAGE_SIZE}
            rowsPerPageOptions={[PAGE_SIZE]}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={() => undefined}
          />
        </Paper>
      )}

      <AccessoryFormDialog
        open={isFormOpen}
        onClose={handleFormClose}
        accessory={selectedAccessory || undefined}
        onSuccess={refetch}
      />

      <DeletedAccessoriesDialog
        open={isDeletedDialogOpen}
        onClose={handleDeletedDialogClose}
      />

      {/* Diàleg de confirmació de desassignació */}
      {unassignDialog.open && unassignDialog.accessory && (
        <Dialog open onClose={() => !isUnassigning && setUnassignDialog({ open: false, accessory: null })}>
          <DialogTitle>Desassignar accessori</DialogTitle>
          <DialogContent>
            <Typography>
              Segur que vols desassignar l'accessori "{unassignDialog.accessory.name}" del PC?
            </Typography>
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

      {/* Diàleg de confirmació d'eliminació */}
      {deleteDialog.open && deleteDialog.accessory && (
        <Dialog open onClose={() => !isDeleting && setDeleteDialog({ open: false, accessory: null })}>
          <DialogTitle>Eliminar accessori</DialogTitle>
          <DialogContent>
            Segur que vols eliminar l'accessori "{deleteDialog.accessory.name}"?
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialog({ open: false, accessory: null })} disabled={isDeleting}>
              Cancel·lar
            </Button>
            <Button color="error" onClick={() => handleDeleteAccessory(deleteDialog.accessory!)} disabled={isDeleting}>
              {isDeleting ? 'Eliminant...' : 'Eliminar'}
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
    </Box>
  );
};

export default AccessoriesPage;
