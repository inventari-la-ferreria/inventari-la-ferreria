import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  CircularProgress,
  Box,
  Typography,
  Chip,
} from '@mui/material';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import type { Accessory } from '../../../shared/types';

interface AssignAccessoryDialogProps {
  open: boolean;
  onClose: () => void;
  pcId: string;
  onSuccess: () => void;
}

export const AssignAccessoryDialog = ({ open, onClose, pcId, onSuccess }: AssignAccessoryDialogProps) => {
  const [availableAccessories, setAvailableAccessories] = useState<Accessory[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    const loadAvailableAccessories = async () => {
      setLoading(true);
      try {
        // Cargar TODOS los accesorios
        const snapshot = await getDocs(collection(db, 'accessories'));
        const accessories: Accessory[] = [];
        
        console.log('=== DEBUG: Total accesorios en DB:', snapshot.docs.length);
        
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          console.log('Accesorio:', docSnap.id, {
            name: data.name,
            status: data.status,
            pcId: data.pcId,
            isAvailable: !data.pcId || data.pcId === '' || data.pcId === null,
            isUsable: data.status !== 'lost' && data.status !== 'broken'
          });
          
          // Solo mostrar los que:
          // 1. No tienen PC asignado (disponibles para asignar)
          // 2. No están perdidos o rotos
          const isAvailable = (!data.pcId || data.pcId === '' || data.pcId === null);
          const isUsable = data.status !== 'lost' && data.status !== 'broken';
          
          if (isAvailable && isUsable) {
            accessories.push({ id: docSnap.id, ...data } as Accessory);
          }
        });
        
        console.log('=== Accesorios disponibles para asignar:', accessories.length, accessories.map(a => a.name));
        setAvailableAccessories(accessories);
        setSelectedIds([]);
      } catch (error) {
        console.error('Error Carregant...cesorios disponibles:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAvailableAccessories();
  }, [open]);

  const handleAssign = async () => {
    if (selectedIds.length === 0) {
      onClose();
      return;
    }

    setSubmitting(true);
    try {
      // Asignar todos los accesorios seleccionados al PC
      await Promise.all(
        selectedIds.map(async (accId) => {
          try {
            await updateDoc(doc(db, 'accessories', accId), {
              pcId,
              status: 'active',
              updatedAt: new Date(),
            });
          } catch (error) {
            console.error(`Error asignando accesorio ${accId}:`, error);
          }
        })
      );

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error en la asignación:', error);
    } finally {
      setSubmitting(false);
    }
  };

  // Agrupar por nombre para mostrar stock
  const groupedAccessories = availableAccessories.reduce((acc, accessory) => {
    if (!acc[accessory.name]) {
      acc[accessory.name] = [];
    }
    acc[accessory.name].push(accessory);
    return acc;
  }, {} as Record<string, Accessory[]>);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Asignar Accesorios al PC</DialogTitle>
      <DialogContent>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : availableAccessories.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
            No hay accesorios disponibles para asignar.
            <br />
            Los accesorios deben estar en estado "spare" y sin asignar a otro PC.
          </Typography>
        ) : (
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel id="accessory-select-label">Seleccionar accesorios</InputLabel>
            <Select
              labelId="accessory-select-label"
              multiple
              value={selectedIds}
              onChange={(e) => setSelectedIds(typeof e.target.value === 'string' ? [e.target.value] : e.target.value)}
              renderValue={(selected) => {
                const grouped = selected.reduce((acc, id) => {
                  const acc_item = availableAccessories.find(a => a.id === id);
                  if (acc_item) {
                    acc[acc_item.name] = (acc[acc_item.name] || 0) + 1;
                  }
                  return acc;
                }, {} as Record<string, number>);
                
                return Object.entries(grouped)
                  .map(([name, count]) => `${name} (${count})`)
                  .join(', ');
              }}
              label="Seleccionar accesorios"
            >
              {Object.entries(groupedAccessories).map(([_name, accessories]) => {
                const selectedCount = selectedIds.filter(id => 
                  accessories.some(a => a.id === id)
                ).length;
                
                return accessories.map((acc) => (
                  <MenuItem key={acc.id} value={acc.id}>
                    <Checkbox checked={selectedIds.includes(acc.id)} />
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {acc.name}
                          {accessories.length > 1 && (
                            <Chip 
                              label={`${selectedCount}/${accessories.length}`} 
                              size="small" 
                              color="primary"
                              variant="outlined"
                            />
                          )}
                        </Box>
                      }
                      secondary={`${acc.type}${acc.serialNumber ? ` - S/N: ${acc.serialNumber}` : ''}`}
                    />
                  </MenuItem>
                ));
              }).flat()}
            </Select>
          </FormControl>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          CancelÂ·lar
        </Button>
        <Button
          onClick={handleAssign}
          variant="contained"
          disabled={submitting || selectedIds.length === 0 || loading}
          startIcon={submitting ? <CircularProgress size={20} /> : null}
        >
          {submitting ? 'Asignando...' : `Asignar ${selectedIds.length > 0 ? `(${selectedIds.length})` : ''}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
