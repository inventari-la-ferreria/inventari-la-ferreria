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
      variant="contained"
      color="primary"
      onClick={handleExport}
      disabled={isExporting}
      startIcon={<Download />}
      sx={{
        borderRadius: 5,
        px: 3,
        py: 1.5,
        textTransform: 'none',
        fontWeight: 500,
        boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
        '&:hover': {
          boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
        },
      }}
    >
      {isExporting ? 'Exportando...' : 'Exportar Base de Datos'}
    </Button>
  );
};