import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Alert,
  Chip,
  Stack,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ComponentFormDialog } from '../components/ComponentFormDialog';
import { DeletedComponentsDialog } from '../components/DeletedComponentsDialog';
import { format } from 'date-fns';
import { ca } from 'date-fns/locale';
import type { Component } from '../../../shared/types';
import { getComponents, removeComponent, addComponent } from '../../../services/components';
import { useAuth } from '../../auth/useAuth';

const componentTypes: Record<string, string> = {
  // Accessoris
  cable: 'Cable',
  adapter: 'Adaptador',
  converter: 'Convertidor',
  charger: 'Carregador',
  accessory_generic: 'Accessori (genèric)',
  // Components tradicionals
  cpu: 'Processador',
  gpu: 'Targeta gràfica',
  ram: 'Memòria RAM',
  storage: 'Emmagatzematge',
  motherboard: 'Placa base',
  psu: 'Font d\'alimentació',
  case: 'Caixa/xassís',
  cooling: 'Refrigeració',
  peripheral: 'Perifèric',
  other: 'Altre',
};

export const ComponentsPage = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeletedDialogOpen, setIsDeletedDialogOpen] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState<Component | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: components, isLoading, error } = useQuery({
    queryKey: ['components'],
    queryFn: getComponents,
  });

  const deleteMutation = useMutation({
    mutationFn: (component: Component) => 
      removeComponent(component.id, component.name, user!.uid, user!.email!, component.pcId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['components'] });
    },
  });

  const [isBulkLoading, setIsBulkLoading] = useState(false);

  const templates = [
    {
      type: 'cable',
      name: 'Cable HDMI 1.8m',
      status: 'spare',
      specs: { length: '1.8m', standard: 'HDMI 2.0' },
      price: 5.99,
    },
    {
      type: 'converter',
      name: 'Convertidor VGA a HDMI',
      status: 'spare',
      specs: { input: 'VGA', output: 'HDMI' },
      price: 12.5,
    },
    {
      type: 'charger',
      name: 'Carregador USB-C 65W',
      status: 'spare',
      specs: { power: '65W', connector: 'USB-C' },
      price: 19.99,
    },
    {
      type: 'adapter',
      name: 'Adaptador USB a Ethernet',
      status: 'spare',
      specs: { speed: '1Gbps' },
      price: 9.5,
    },
  ];

  const handleAddTemplates = async () => {
    if (!user) return alert('Has d\'iniciar sessió per crear plantilles');
    if (!confirm('Crear plantilles d\'accessoris d\'exemple?')) return;
    try {
      setIsBulkLoading(true);
      await Promise.all(
        templates.map((t) =>
          addComponent(
            {
              ...t,
              pcId: undefined,
              serialNumber: undefined,
              purchaseDate: undefined,
              installDate: undefined,
              warrantyUntil: undefined,
              vendor: '',
              notes: '',
            } as unknown as Omit<Component, 'id'>,
            user.uid,
            user.email || ''
          )
        )
      );
      queryClient.invalidateQueries({ queryKey: ['components'] });
      alert('Plantilles creades correctament');
    } catch (err) {
      console.error('Error creant plantilles:', err);
      alert('Error en crear plantilles');
    } finally {
      setIsBulkLoading(false);
    }
  };

  const handleEdit = (component: Component) => {
    setSelectedComponent(component);
    setIsDialogOpen(true);
  };

  const handleDelete = async (component: Component) => {
    if (!confirm(`Estàs segur que vols eliminar el component ${component.name}?`)) {
      return;
    }
    
    try {
      await deleteMutation.mutateAsync(component);
    } catch (error) {
      console.error('Error en eliminar component:', error);
      alert('Hi ha hagut un error en eliminar el component');
    }
  };

  const handleClose = () => {
    setIsDialogOpen(false);
    setSelectedComponent(null);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Accessoris
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Gestió d'accessoris i perifèrics (convertidors, cables, adaptadors, etc.).
        </Typography>
      </Box>

      <Paper sx={{ p: 3 }}>
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" mb={3}>
          <Typography variant="h6">Llista d'accessoris</Typography>
          <div>
            {user?.role === 'admin' && (
              <Button variant="outlined" sx={{ mr: 1 }} onClick={() => setIsDeletedDialogOpen(true)}>
                Accessoris eliminats
              </Button>
            )}
            {(user?.role === 'admin' || user?.role === 'teacher' || user?.role === 'intern') && (
              <Button
                variant="outlined"
                sx={{ mr: 1 }}
                onClick={handleAddTemplates}
                disabled={isBulkLoading}
              >
                {isBulkLoading ? <CircularProgress size={18} /> : 'Afegir plantilles'}
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setIsDialogOpen(true)}
            >
              Nou accessori
            </Button>
          </div>
        </Stack>

        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            Error en carregar els components
          </Alert>
        ) : isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : !components?.length ? (
          <Alert severity="info">No hi ha components registrats</Alert>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Accessori</TableCell>
                  <TableCell>Tipus</TableCell>
                  <TableCell>Estat</TableCell>
                  <TableCell>PC assignat</TableCell>
                  <TableCell>Data d'instal·lació</TableCell>
                  <TableCell align="right">Accions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {components.map((component) => (
                  <TableRow key={component.id}>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {component.name}
                      </Typography>
                      {component.serialNumber && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          S/N: {component.serialNumber}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{componentTypes[component.type]}</TableCell>
                    <TableCell>
                      <Chip
                        label={component.status === 'active' ? 'Actiu' : 'Recanvi'}
                        color={component.status === 'active' ? 'success' : 'info'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      {component.pcId || '-'}
                    </TableCell>
                    <TableCell>
                      {component.installDate
                        ? format(component.installDate, "d 'de' MMMM 'de' yyyy", { locale: ca })
                        : '-'}
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={() => handleEdit(component)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(component)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <ComponentFormDialog
        open={isDialogOpen}
        onClose={handleClose}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['components'] });
          handleClose();
        }}
        component={selectedComponent || undefined}
      />
      <DeletedComponentsDialog open={isDeletedDialogOpen} onClose={() => setIsDeletedDialogOpen(false)} />
    </Box>
  );
};