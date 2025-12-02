import { Button } from '@mui/material';
import { Download } from '@mui/icons-material';
import { exportDatabase } from '../../../services/export';
import { useState } from 'react';

export const ExportDatabaseButton = () => {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportDatabase();
    } catch (error) {
      console.error('Error al exportar la base de datos:', error);
      // Aquí podrías mostrar un mensaje de error al usuari
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      variant="outlined"
      color="primary"
      onClick={handleExport}
      disabled={isExporting}
      startIcon={<Download />}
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
      {isExporting ? 'Exportando...' : 'Exportar Base de Datos'}
    </Button>
  );
};