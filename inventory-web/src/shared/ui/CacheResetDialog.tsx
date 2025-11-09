import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  Alert,
} from '@mui/material';

interface CacheResetDialogProps {
  open: boolean;
  onClose: () => void;
}

export const CacheResetDialog = ({ open, onClose }: CacheResetDialogProps) => {
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState('');

  const handleReset = async () => {
    setResetting(true);
    setMessage('');

    try {
      // Limpiar localStorage
      localStorage.clear();

      // Limpiar IndexedDB
      const dbs = await indexedDB.databases();
      for (const db of dbs || []) {
        if (db.name) {
          indexedDB.deleteDatabase(db.name);
        }
      }

      setMessage('Memòria cau netejada amb èxit. Recarrega la pàgina per aplicar els canvis.');
    } catch (error) {
      setMessage(`Error netejant memòria cau: ${error instanceof Error ? error.message : 'Error desconegut'}`);
    } finally {
      setResetting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Netejar Memòria Cau Local</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Això netejarà totes les dades emmagatzemades localment (localStorage i IndexedDB), incloent memòria cau de consultes i dades fora de línia.
          Útil després de canvis en regles de Firestore o índexs que puguin causar errors de permisos o dades obsoletes.
        </DialogContentText>
        {message && (
          <Alert severity={message.includes('Error') ? 'error' : 'success'} sx={{ mt: 2 }}>
            {message}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel·lar</Button>
        <Button
          onClick={handleReset}
          color="warning"
          variant="contained"
          disabled={resetting}
        >
          {resetting ? 'Netejant...' : 'Netejar Memòria Cau'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};