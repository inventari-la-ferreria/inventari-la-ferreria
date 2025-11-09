import { Box, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { format } from 'date-fns';
import { useStats } from '../api/useStats';
import { MaintenanceChart } from '../components/MaintenanceChart';
import { StatusChart } from '../components/StatusChart';

export const AnalyticsPage = () => {
  const { stats, isLoadingStats, actions = [] } = useStats();

  const statusData = stats ? [
    { name: 'Funcionant', value: stats.ok || 0, color: '#4caf50' },
    { name: 'En Manteniment', value: stats.maintenance || 0, color: '#ff9800' },
    { name: 'Fora de Servei', value: stats.down || 0, color: '#f44336' },
  ] : [
    { name: 'Sense dades', value: 1, color: '#9e9e9e' }
  ];

  // Processem les accions per obtenir PCs que van sortir de manteniment (últims 7 dies)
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

    // Contar PCs que pasaron de mantenimiento a funcionando por día
    const countsByDay = new Map<string, number>();
    
    actions.forEach(action => {
      if (!action.timestamp) return;
      
      // Detectar cambio de mantenimiento a ok
      const isMaintenanceResolved = 
        action.action === 'PC_EDIT' && 
        action.details && (
          (action.details.includes('maintenance') && action.details.includes('ok')) ||
          (action.details.includes('maintenance') && action.details.includes('Funcionant'))
        );
      
      if (!isMaintenanceResolved) return;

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
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Analítiques
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Visualització d'estadístiques i anàlisi de l'inventari d'ordinadors i accessoris.
        </Typography>
      </Box>

      {/* StatsCards eliminat - només gràfics analítics */}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
        <Paper sx={{ p: 3, minHeight: 300, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="h6" gutterBottom>
            Estat d'equips
          </Typography>
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
            {isLoadingStats ? (
              <Skeleton variant="circular" width={160} height={160} sx={{ mx: 'auto' }} />
            ) : (
              <StatusChart data={statusData} />
            )}
          </Box>
        </Paper>
        <Paper sx={{ p: 3, minHeight: 300, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="h6" gutterBottom>
            Manteniments completats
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
