import { useRef, useState } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, Typography, CircularProgress, Snackbar, Alert } from '@mui/material';
import { Upload } from '@mui/icons-material';
import { importDatabaseFromObject } from '../../../services/import';

export const ImportDatabaseButton = () => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [parsedSummary, setParsedSummary] = useState<any>(null);
  const [fileData, setFileData] = useState<any>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const onFileChosen = async (f: File | null) => {
    if (!f) return;
    try {
      const text = await f.text();
      const obj = JSON.parse(text);
      // build a small summary
      setParsedSummary({
        pcs: Object.keys(obj.pcs || {}).length,
        components: Object.keys(obj.components || {}).length,
        accessories: Object.keys(obj.accessories || {}).length,
        actions: Object.keys(obj.actions_log || {}).length,
      });
      setFileData(obj);
      setOpenConfirm(true);
    } catch (err) {
      console.error('Error parsing file', err);
      setNotification({ type: 'error', message: 'Archivo inválido o no es JSON' });
    }
  };

  const handleClick = () => fileRef.current?.click();

  const handleConfirm = async () => {
    if (!fileData) return;
    setOpenConfirm(false);
    setIsImporting(true);
    try {
      await importDatabaseFromObject(fileData, (msg) => console.log(msg));
      setNotification({ type: 'success', message: 'Importación completada' });
    } catch (err: any) {
      console.error('Import error', err);
      setNotification({ type: 'error', message: `Error importando: ${err?.message || String(err)}` });
    } finally {
      setIsImporting(false);
      setFileData(null);
      setParsedSummary(null);
    }
  };

  return (
    <>
      <input ref={fileRef} type="file" accept="application/json" hidden aria-label="import-db-file" title="import-db-file" onChange={(e) => onFileChosen(e.target.files ? e.target.files[0] : null)} />
      <Button 
        variant="outlined"
        color="primary"
        onClick={handleClick} 
        startIcon={<Upload />} 
        disabled={isImporting}
        fullWidth
        sx={{
          borderRadius: 12,
          px: 2.5,
          py: 1.2,
          textTransform: 'none',
          fontWeight: 600,
          width: '100%',
          height: 48,
        }}
      >
        {isImporting ? <><CircularProgress size={18} sx={{ mr: 1 }} /> Importando...</> : 'Importar Base de Datos'}
      </Button>

      <Dialog open={openConfirm} onClose={() => setOpenConfirm(false)}>
        <DialogTitle>Confirmar importación</DialogTitle>
        <DialogContent>
          <Typography>Vas a Importar los siguientes elementos. Esto puede sobrescribir datos existentes.</Typography>
          <Typography sx={{ mt: 2 }}>PCs: {parsedSummary?.pcs}</Typography>
          <Typography>Componentes: {parsedSummary?.components}</Typography>
          <Typography>Accesorios: {parsedSummary?.accessories}</Typography>
          <Typography>Logs: {parsedSummary?.actions}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenConfirm(false)}>CancelÂ·lar</Button>
          <Button variant="contained" color="error" onClick={handleConfirm}>Importar</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!notification} autoHideDuration={6000} onClose={() => setNotification(null)}>
        <Alert severity={notification?.type ?? 'success'} onClose={() => setNotification(null)}>
          {notification?.message}
        </Alert>
      </Snackbar>
    </>
  );
};
