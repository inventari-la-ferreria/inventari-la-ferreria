import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
  Box,
  Typography,
  IconButton,
  Tooltip,
} from '@mui/material';
import { RestoreFromTrash, DeleteForever } from '@mui/icons-material';
import { getDeletedComponents, restoreDeletedComponent, permanentlyDeleteDeletedComponent } from '../../../services/components';
import { useAuth } from '../../auth/useAuth';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const DeletedComponentsDialog = ({ open, onClose }: Props) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    setLoading(true);
    getDeletedComponents()
      .then((res) => {
        if (!mounted) return;
        setItems(res || []);
      })
      .catch((err) => {
        console.error('Error Carregant...iminados:', err);
      })
      .finally(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, [open]);

  const handleRestore = async (id: string) => {
    if (!user) return;
    if (!confirm('Restaurar aquest accessori?')) return;
    try {
      setActionLoading(id);
      await restoreDeletedComponent(id, user.uid, user.email || '');
      // refresh
      const res = await getDeletedComponents();
      setItems(res || []);
    } catch (err) {
      console.error(err);
      alert('Error en restaurar');
    } finally {
      setActionLoading(null);
    }
  };

  const handlePermanentDelete = async (id: string) => {
    if (!user) return;
    if (!confirm('Eliminar permanentment aquest registre d\'eliminació? Aquesta acció no es pot desfer.')) return;
    try {
      setActionLoading(id);
      await permanentlyDeleteDeletedComponent(id, user.uid, user.email || '');
      const res = await getDeletedComponents();
      setItems(res || []);
    } catch (err) {
      console.error(err);
      alert('Error en eliminar permanentment');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Accessoris eliminats</DialogTitle>
      <DialogContent>
        {!user || user.role !== 'admin' ? (
          <Box sx={{ p: 4 }}>
            <Typography>Només els administradors poden veure o restaurar accessoris eliminats.</Typography>
          </Box>
        ) : loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ p: 4 }}>
            <Typography>No hi ha registres d'accessoris eliminats.</Typography>
          </Box>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nom</TableCell>
                <TableCell>PC</TableCell>
                <TableCell>Eliminat per</TableCell>
                <TableCell>Fecha</TableCell>
                <TableCell align="right">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((it) => (
                <TableRow key={it.id}>
                  <TableCell>{it.name}</TableCell>
                  <TableCell>{it.pcId || '-'}</TableCell>
                  <TableCell>{it.deletedBy?.email || '-'}</TableCell>
                  <TableCell>{it.deletedAt ? new Date(it.deletedAt.seconds ? it.deletedAt.seconds * 1000 : it.deletedAt).toLocaleString() : '-'}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Restaurar">
                      <span>
                        <IconButton disabled={actionLoading !== null} onClick={() => handleRestore(it.id)}>
                          <RestoreFromTrash />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title="Eliminar permanentemente">
                      <span>
                        <IconButton color="error" disabled={actionLoading !== null} onClick={() => handlePermanentDelete(it.id)}>
                          <DeleteForever />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
};
