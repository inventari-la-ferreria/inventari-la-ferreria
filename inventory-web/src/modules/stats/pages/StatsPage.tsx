import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Stack,
  CircularProgress,
  Alert,
  Chip,
} from '@mui/material';
import {
  Computer as ComputerIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Build as BuildIcon,
} from '@mui/icons-material';
import { getAssetsStats } from '../../../services/assets';
import { getIncidentsStats } from '../../../services/assetIncidents';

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assetStats, setAssetStats] = useState<any>(null);
  const [incidentStats, setIncidentStats] = useState<any>(null);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const [assets, incidents] = await Promise.all([
        getAssetsStats(),
        getIncidentsStats(),
      ]);
      setAssetStats(assets);
      setIncidentStats(incidents);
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

  return (
    <Box p={3}>
      <Stack spacing={3}>
        <Typography variant="h5">Estadístiques del Sistema</Typography>

        {/* KPIs principals */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Paper sx={{ p: 3, flex: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <ComputerIcon color="primary" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4">{assetStats?.total || 0}</Typography>
                <Typography color="text.secondary">Total Dispositius</Typography>
              </Box>
            </Stack>
          </Paper>

          <Paper sx={{ p: 3, flex: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <CheckCircleIcon color="success" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4">{assetStats?.byStatus?.OK || 0}</Typography>
                <Typography color="text.secondary">Correctes</Typography>
              </Box>
            </Stack>
          </Paper>

          <Paper sx={{ p: 3, flex: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <WarningIcon color="error" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4">{assetStats?.byStatus?.ISSUE || 0}</Typography>
                <Typography color="text.secondary">Amb Problemes</Typography>
              </Box>
            </Stack>
          </Paper>

          <Paper sx={{ p: 3, flex: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <BuildIcon color="warning" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4">{assetStats?.byStatus?.MAINTENANCE || 0}</Typography>
                <Typography color="text.secondary">Manteniment</Typography>
              </Box>
            </Stack>
          </Paper>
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

        {/* Incidències */}
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Estadístiques d'Incidències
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
