import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Stack,
  CircularProgress,
  Alert,
  Chip,
  useMediaQuery,
} from '@mui/material';
import {
  Computer as ComputerIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Build as BuildIcon,
} from '@mui/icons-material';
import { getAssetsStats } from '../../../services/assets';
import { getIncidentsStats } from '../../../services/assetIncidents';
import { getComponents } from '../../../services/components';
import { IncidentsPriorityChart } from '../../inventory/components/IncidentsPriorityChart';
import { ComponentsChart } from '../../inventory/components/ComponentsChart';
import type { Component } from '../../../shared/types';

const DEVICE_TYPE_LABELS: Record<string, string> = {
  PC: 'PCs',
  MONITOR: 'Monitors',
  ROUTER: 'Routers',
  SWITCH: 'Switches',
  PRINTER: 'Impressores',
  PROJECTOR: 'Projectors',
  AP: 'Punts d\'Accés',
  NAS: 'NAS',
  OTHER: 'Altres',
};

export default function StatsPage() {
  const isMobile = useMediaQuery('(max-width:480px)');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assetStats, setAssetStats] = useState<any>(null);
  const [incidentStats, setIncidentStats] = useState<any>(null);
  const [componentStats, setComponentStats] = useState<any[]>([]);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const [assets, incidents, components] = await Promise.all([
        getAssetsStats(),
        getIncidentsStats(),
        getComponents(),
      ]);
      setAssetStats(assets);
      setIncidentStats(incidents);

      // Processar estadístiques de components
      const compMap = components.reduce((acc: Record<string, number>, curr: Component) => {
        const type = curr.type || 'other';
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {});

      const compData = Object.entries(compMap).map(([name, value]) => ({
        name,
        value
      })).sort((a, b) => b.value - a.value);

      setComponentStats(compData);

    } catch (err) {
      console.error('Error carregant estadístiques:', err);
      setError('Error en carregar les estadístiques');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={3}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  const priorityData = incidentStats?.byPriority ? [
    { name: 'Baixa', value: incidentStats.byPriority.LOW || 0, color: '#4caf50' },
    { name: 'Mitjana', value: incidentStats.byPriority.MEDIUM || 0, color: '#ff9800' },
    { name: 'Alta', value: incidentStats.byPriority.HIGH || 0, color: '#f44336' },
    { name: 'Crítica', value: incidentStats.byPriority.URGENT || 0, color: '#b71c1c' },
  ].filter(d => d.value > 0) : [];

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack spacing={3}>
        <Typography variant={isMobile ? "h6" : "h5"}>Estadístiques del Sistema</Typography>

        {/* KPIs principals */}
        <Stack direction="column" spacing={2}>
          <Paper sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <ComputerIcon color="primary" sx={{ fontSize: isMobile ? 32 : 40 }} />
              <Box>
                <Typography variant="h4">{assetStats?.total || 0}</Typography>
                <Typography color="text.secondary">Total Dispositius</Typography>
              </Box>
            </Stack>
          </Paper>

          <Paper sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <CheckCircleIcon color="success" sx={{ fontSize: isMobile ? 32 : 40 }} />
              <Box>
                <Typography variant="h4">{assetStats?.byStatus?.OK || 0}</Typography>
                <Typography color="text.secondary">Correctes</Typography>
              </Box>
            </Stack>
          </Paper>

          <Paper sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <WarningIcon color="error" sx={{ fontSize: isMobile ? 32 : 40 }} />
              <Box>
                <Typography variant="h4">{assetStats?.byStatus?.ISSUE || 0}</Typography>
                <Typography color="text.secondary">Amb Problemes</Typography>
              </Box>
            </Stack>
          </Paper>

          <Paper sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <BuildIcon color="warning" sx={{ fontSize: isMobile ? 32 : 40 }} />
              <Box>
                <Typography variant="h4">{assetStats?.byStatus?.MAINTENANCE || 0}</Typography>
                <Typography color="text.secondary">Manteniment</Typography>
              </Box>
            </Stack>
          </Paper>
        </Stack>

        {/* Gràfics de Prioritat i Components */}
        <Stack direction="column" spacing={3}>
          <Box flex={1}>
            <Paper sx={{ p: { xs: 2, md: 3 }, height: '100%' }}>
              <Typography variant={isMobile ? "subtitle1" : "h6"} gutterBottom>Incidències per Prioritat</Typography>
              {priorityData.length > 0 ? (
                <IncidentsPriorityChart data={priorityData} />
              ) : (
                <Box display="flex" justifyContent="center" alignItems="center" height={280}>
                  <Typography color="text.secondary">No hi ha dades d'incidències</Typography>
                </Box>
              )}
            </Paper>
          </Box>

          <Box flex={1}>
            <Paper sx={{ p: { xs: 2, md: 3 }, height: '100%' }}>
              <Typography variant={isMobile ? "subtitle1" : "h6"} gutterBottom>Components per Tipus</Typography>
              {componentStats.length > 0 ? (
                <ComponentsChart data={componentStats} />
              ) : (
                <Box display="flex" justifyContent="center" alignItems="center" height={280}>
                  <Typography color="text.secondary">No hi ha dades de components</Typography>
                </Box>
              )}
            </Paper>
          </Box>
        </Stack>

        {/* Dispositius per tipus */}
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Dispositius per Tipus
          </Typography>
          <Stack spacing={2} mt={2}>
            {assetStats?.byDeviceType &&
              Object.entries(assetStats.byDeviceType).map(([type, count]) => (
                <Stack
                  key={type}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Typography>{DEVICE_TYPE_LABELS[type] || type}</Typography>
                  <Chip label={String(count)} color="primary" />
                </Stack>
              ))}
          </Stack>
        </Paper>

        {/* Incidències Detall */}
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Estadístiques d'Incidències (Detall)
          </Typography>
          <Stack spacing={2} mt={2}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography>Total Incidències</Typography>
              <Chip label={String(incidentStats?.total || 0)} />
            </Stack>
            {incidentStats?.byState &&
              Object.entries(incidentStats.byState).map(([state, count]) => (
                <Stack
                  key={state}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Typography>{state}</Typography>
                  <Chip
                    label={String(count)}
                    color={state === 'OPEN' ? 'warning' : state === 'RESOLVED' ? 'success' : 'default'}
                  />
                </Stack>
              ))}
          </Stack>
        </Paper>

        {/* Dispositius per aula */}
        {assetStats?.byRoom && Object.keys(assetStats.byRoom).length > 0 && (
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Dispositius per Aula
            </Typography>
            <Stack spacing={2} mt={2}>
              {Object.entries(assetStats.byRoom)
                .sort((a, b) => (b[1] as number) - (a[1] as number))
                .slice(0, 10)
                .map(([room, count]) => (
                  <Stack
                    key={room}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography>{room}</Typography>
                    <Chip label={String(count)} color="secondary" />
                  </Stack>
                ))}
            </Stack>
          </Paper>
        )}
      </Stack>
    </Box>
  );
}
