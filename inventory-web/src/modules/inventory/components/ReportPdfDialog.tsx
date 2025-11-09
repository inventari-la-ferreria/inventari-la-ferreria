import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress,
  Box,
  Typography,
} from '@mui/material';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import pdfMake, { setupPdfMake } from '../../../lib/pdfMakeConfig';

export const ReportPdfDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Configurar pdfMake con las fuentes
      await setupPdfMake();
      // DEBUG: comprobar si vfs está disponible
      // eslint-disable-next-line no-console
      console.debug('ReportPdfDialog: pdfMake.vfs available?', (pdfMake as any).vfs ? Object.keys((pdfMake as any).vfs).slice(0,5) : null);
      
      // 1. Acciones por usuari
      const actionsSnap = await getDocs(collection(db, 'actions_log'));
      const actions: any[] = actionsSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      const actionsByUser: Record<string, any[]> = {};
      actions.forEach((a: any) => {
        const userId = a.performedBy || a.performed || 'unknown';
        if (!actionsByUser[userId]) actionsByUser[userId] = [];
        actionsByUser[userId].push(a);
      });

      // 2. PCs en mantenimiento o fallo
  const pcsSnap = await getDocs(query(collection(db, 'pcs'), where('status', 'in', ['maintenance', 'down'])));
  const pcs: any[] = pcsSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));

      // 3. Resumen general
      const totalUsers = (await getDocs(collection(db, 'users'))).size;
      const totalPcs = (await getDocs(collection(db, 'pcs'))).size;
      const totalComponents = (await getDocs(collection(db, 'components'))).size;

      // Construir el documento PDF
      const docDefinition: any = {
        content: [
          { text: 'Informe del sistema', style: 'header' },
          { text: `Data de generació: ${new Date().toLocaleString('ca-ES')}`, margin: [0, 0, 0, 20] },
          { text: 'Resum general', style: 'subheader' },
          { ul: [
            `Usuaris registrats: ${totalUsers}`,
            `Ordinadors registrats: ${totalPcs}`,
            `Components registrats: ${totalComponents}`,
          ] },
          { text: 'PCs en manteniment o amb errors', style: 'subheader', margin: [0, 20, 0, 8] },
          pcs.length === 0 ? { text: 'No hi ha PCs en manteniment o amb errors.' } : {
            table: {
              headerRows: 1,
              widths: ['*', '*', '*', '*'],
              body: [
                ['Tag', 'Estat', 'Ubicació', 'Model'],
                ...pcs.map(pc => [pc.tag || pc.id, pc.status || '', pc.location || '', pc.brand_model || pc.model || ''])
              ]
            },
            layout: 'lightHorizontalLines',
            margin: [0, 0, 0, 10]
          },
          { text: 'Accions per usuari', style: 'subheader', margin: [0, 20, 0, 8] },
          ...Object.entries(actionsByUser).map(([user, acts]) => ([
            { text: user, bold: true, margin: [0, 8, 0, 2] },
            {
              ul: acts.map(a => `${a.type || a.action || ''}: ${a.description || a.details || ''} (${a.date ? new Date(a.date.seconds*1000).toLocaleString('ca-ES') : ''})`)
            }
          ])).flat(),
        ],
        styles: {
          header: { fontSize: 22, bold: true },
          subheader: { fontSize: 16, bold: true },
        }
      };
      pdfMake.createPdf(docDefinition).download('informe-sistema.pdf');
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('ReportPdfDialog: error generando PDF:', e);
      setError('Error generando el informe. Revisa la consola para más detalles.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Generar informe PDF</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'grid', gap: 2 }}>
          <Typography>L'informe inclourà:</Typography>
          <ul>
            <li>Resum general (usuaris, PCs, components)</li>
            <li>PCs en manteniment o amb errors</li>
            <li>Accions realitzades per cada usuari</li>
          </ul>
          {error && <Typography color="error">{error}</Typography>}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tancar</Button>
        <Button
          variant="contained"
          onClick={handleGenerate}
          disabled={isLoading}
          startIcon={isLoading ? <CircularProgress size={20} /> : null}
        >
          Generar PDF
        </Button>
      </DialogActions>
    </Dialog>
  );
}
