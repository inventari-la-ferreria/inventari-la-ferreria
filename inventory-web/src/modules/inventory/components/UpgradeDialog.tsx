import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  MenuItem,
} from '@mui/material';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useAuth } from '../../auth/useAuth';

interface UpgradeDialogProps {
  open: boolean;
  onClose: () => void;
  pcId: string;
  pcTag?: string;
  onSuccess: () => void;
}

const upgradeTypes = [
  'RAM',
  'Emmagatzematge',
  'CPU',
  'GPU',
  'Placa Base',
  'Font d\'alimentació',
  'Refrigeració',
  'Altre',
];

import { logAction } from '../../../services/logs';
export const UpgradeDialog: React.FC<UpgradeDialogProps> = ({ open, onClose, pcId, pcTag, onSuccess }) => {
  const { user } = useAuth();
  const [type, setType] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!type || !description) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'pcs', pcId, 'upgrades'), {
        type,
        description,
        date: serverTimestamp(),
        performedBy: user?.displayName || user?.email || 'Usuari desconegut',
        createdAt: serverTimestamp(),
      });

      // Registrar acción en el log
      if (user) {
        await logAction(
          {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            role: user.role,
          } as any,
          'upgrade',
          `Actualització ${type}: ${description.substring(0, 80)}`,
          pcId,
          pcTag
        );
      }

      setType('');
      setDescription('');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error al crear actualització:', error);
      alert('Error en crear l\'actualització');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Afegir Actualització</DialogTitle>
        <DialogContent>
          <TextField
            select
            label="Tipus d\'actualització"
            value={type}
            onChange={(e) => setType(e.target.value)}
            fullWidth
            margin="normal"
            required
          >
            {upgradeTypes.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label="Descripció"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
            multiline
            rows={4}
            margin="normal"
            required
            placeholder="Descriu l\'actualització realitzada..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={loading}>
            CancelÂ·lar
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? 'Guardando...' : 'Desar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
