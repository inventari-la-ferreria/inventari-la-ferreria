import { useState } from 'react';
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
  CircularProgress,
  Box,
} from '@mui/material';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../../app/firebase';

const REPORT_OPTIONS = [
  { value: 'users', label: 'Usuarios' },
  { value: 'pcs', label: 'PCs' },
  { value: 'components', label: 'Componentes' },
  { value: 'actions', label: 'Acciones' },
];

function toCSV(rows: any[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const csvRows = [headers.join(',')];
  for (const row of rows) {
    csvRows.push(headers.map(h => JSON.stringify(row[h] ?? '')).join(','));
  }
  return csvRows.join('\n');
}

export const ReportDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [reportType, setReportType] = useState('users');
  const [isLoading, setIsLoading] = useState(false);
  const [csv, setCsv] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsLoading(true);
    let rows: any[] = [];
    try {
      const snap = await getDocs(collection(db, reportType));
      rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setCsv(toCSV(rows));
    } catch (e) {
      setCsv('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!csv) return;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportType}-informe.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Generar informe</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'grid', gap: 2 }}>
          <FormControl fullWidth>
            <InputLabel>Tipo de informe</InputLabel>
            <Select
              value={reportType}
              label="Tipo de informe"
              onChange={e => setReportType(e.target.value)}
            >
              {REPORT_OPTIONS.map(opt => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          {csv && (
            <Button variant="outlined" onClick={handleDownload}>
              Descarregar CSV
            </Button>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cerrar</Button>
        <Button
          variant="contained"
          onClick={handleGenerate}
          disabled={isLoading}
          startIcon={isLoading ? <CircularProgress size={20} /> : null}
        >
          Generar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
