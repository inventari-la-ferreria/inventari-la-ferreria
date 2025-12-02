import { Box, Paper, Skeleton, Stack, Typography, useMediaQuery } from '@mui/material';
import { format } from 'date-fns';
import { useStats } from '../api/useStats';
import { MaintenanceChart } from '../components/MaintenanceChart';
import { StatsCards } from '../components/StatsCards';
import { StatusChart } from '../components/StatusChart';

export const DashboardPage = () => {
  const isMobile = useMediaQuery('(max-width:480px)');
  const { stats, isLoadingStats, actions = [] } = useStats();

  const statusData = stats ? [
    { name: 'Funcionant', value: stats.ok || 0, color: '#4caf50' },
    { name: 'En Manteniment', value: stats.maintenance || 0, color: '#ff9900ff' },
    { name: 'Fora de Servei', value: stats.down || 0, color: '#f44336' },
    { name: 'Retirats', value: stats.retired || 0, color: '#757575' },
  ] : [
    { name: 'Sense dades', value: 1, color: '#9e9e9e' }
  ];

  // Procesamos las acciones para obtener PCs que entraron en mantenimiento (últimos 7 días)
  const trendData = (() => {
    // Crear array de los últimos 7 días
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      date.setHours(0, 0, 0, 0);
      return date;
    });

    if (!actions?.length) {
      return last7Days.map(date => ({
        date: format(date, 'dd/MM'),
        value: 0
      }));
    }

    // Contar PCs que entraron en mantenimiento por día
    const countsByDay = new Map<string, number>();
    
    actions.forEach(action => {
      if (!action.timestamp) return;
      
      // Detectar cambio a mantenimiento
      // Opción 1: logs estructurados con additionalData.statusTo === 'maintenance'
      const additionalData = (action as any).additionalData;
      const statusTo = additionalData?.statusTo;
      const structuredMatch = action.action === 'PC_EDIT' && statusTo && String(statusTo).toLowerCase() === 'maintenance';
      
      // Opción 2: fallback por texto (case-insensitive) con flecha o guión
      const lowerDetails = (action.details || '').toLowerCase();
      const textMatch = action.action === 'PC_EDIT' && lowerDetails && (lowerDetails.includes('→ maintenance') || lowerDetails.includes('-> maintenance'));
      
      const isMaintenanceStarted = structuredMatch || textMatch;
      
      if (!isMaintenanceStarted) return;

      const actionDate = new Date(action.timestamp);
      actionDate.setHours(0, 0, 0, 0);
      const dateKey = format(actionDate, 'dd/MM');
      
      countsByDay.set(dateKey, (countsByDay.get(dateKey) || 0) + 1);
    });

    return last7Days.map(date => ({
      date: format(date, 'dd/MM'),
      value: countsByDay.get(format(date, 'dd/MM')) || 0
    }));
  })();

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 0 } }}>
      <Box>
        <Typography variant={isMobile ? "h5" : "h4"} gutterBottom>
          Tauler
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Panorama general de l'inventari i estat dels equips.
        </Typography>
      </Box>

      <StatsCards />

      {/* Secció 'Últimes accions' eliminada segons petició de l'usuari */}

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 3 }}>
        <Paper sx={{ p: { xs: 2, md: 3 }, minHeight: { xs: 250, md: 300 }, display: 'flex', flexDirection: 'column' }}>
          <Typography variant={isMobile ? "subtitle1" : "h6"} gutterBottom>
            Estat d'equips
          </Typography>
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {isLoadingStats ? (
              <Skeleton variant="circular" width={160} height={160} sx={{ mx: 'auto' }} />
            ) : (
              <StatusChart data={statusData} />
            )}
          </Box>
        </Paper>
        <Paper sx={{ p: { xs: 2, md: 3 }, minHeight: { xs: 250, md: 300 }, display: 'flex', flexDirection: 'column' }}>
          <Typography variant={isMobile ? "subtitle1" : "h6"} gutterBottom>
            Manteniments iniciats
          </Typography>
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
            {isLoadingStats ? (
              <Skeleton variant="rectangular" height={180} sx={{ borderRadius: 2 }} />
            ) : (
              <MaintenanceChart data={trendData} />
            )}
          </Box>
        </Paper>
      </Box>
    </Stack>
  );
};
