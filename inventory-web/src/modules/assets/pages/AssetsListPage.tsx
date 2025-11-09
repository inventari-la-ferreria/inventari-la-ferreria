import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Stack,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  Refresh as RefreshIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
  FilterList as FilterIcon,
  QrCode as QrCodeIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import type { Asset, DeviceType, AssetStatus } from '../../../shared/types';
import { listAssets, type AssetFilters } from '../../../services/assets';
import { useAuth } from '../../auth/useAuth';
import AssetFormDialog from '../components/AssetFormDialog';

// Traduccions
const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  PC: 'PC',
  MONITOR: 'Monitor',
  ROUTER: 'Router',
  SWITCH: 'Switch',
  PRINTER: 'Impressora',
  PROJECTOR: 'Projector',
  AP: 'Punt d\'Accés',
  NAS: 'NAS',
  OTHER: 'Altres',
};

// Tipus disponibles per filtrar (sense PC)
const FILTERABLE_DEVICE_TYPES: DeviceType[] = [
  'MONITOR',
  'ROUTER',
  'SWITCH',
  'PRINTER',
  'PROJECTOR',
  'AP',
  'NAS',
  'OTHER',
];

const STATUS_LABELS: Record<AssetStatus, string> = {
  OK: 'Correcte',
  ISSUE: 'Amb problema',
  MAINTENANCE: 'Manteniment',
  RETIRED: 'Retirat',
};

const STATUS_COLORS: Record<AssetStatus, 'success' | 'error' | 'warning' | 'default'> = {
  OK: 'success',
  ISSUE: 'error',
  MAINTENANCE: 'warning',
  RETIRED: 'default',
};

export default function AssetsListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeviceTypes, setSelectedDeviceTypes] = useState<DeviceType[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<AssetStatus[]>([]);
  const [roomFilter, setRoomFilter] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | undefined>(undefined);

  const canEdit = user?.role === 'admin' || user?.role === 'teacher' || user?.role === 'intern';

  // Carrega els actius
  const loadAssets = async () => {
    try {
      setLoading(true);
      const filters: AssetFilters = {};

      if (selectedDeviceTypes.length > 0) {
        filters.deviceType = selectedDeviceTypes;
      }
      if (selectedStatuses.length > 0) {
        filters.status = selectedStatuses;
      }
      if (roomFilter) {
        filters.room = roomFilter;
      }
      if (searchTerm) {
        filters.searchTerm = searchTerm;
      }

      const result = await listAssets({
        filters,
        orderByField: 'updatedAt',
        orderDirection: 'desc',
        limitCount: 100,
      });

      setAssets(result.assets);
    } catch (error) {
      console.error('Error carregant actius:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
  }, [selectedDeviceTypes, selectedStatuses, roomFilter]);

  const handleSearch = () => {
    loadAssets();
  };

  const handleDeviceTypeToggle = (type: DeviceType) => {
    setSelectedDeviceTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const handleStatusToggle = (status: AssetStatus) => {
    setSelectedStatuses(prev =>
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
  };

  const handleClearFilters = () => {
    setSelectedDeviceTypes([]);
    setSelectedStatuses([]);
    setRoomFilter('');
    setSearchTerm('');
  };

  const handleViewAsset = (assetId: string) => {
    navigate(`/assets/${assetId}`);
  };

  const handleCreateAsset = () => {
    setCreateDialogOpen(true);
  };

  const handleCreateSuccess = () => {
    setCreateDialogOpen(false);
    loadAssets();
  };

  const handleEditAsset = (asset: Asset) => {
    setSelectedAsset(asset);
    setEditDialogOpen(true);
  };

  const handleEditSuccess = () => {
    setEditDialogOpen(false);
    setSelectedAsset(undefined);
    loadAssets();
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Dispositius
        </Typography>
        <Stack direction="row" spacing={2}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadAssets}
          >
            Actualitzar
          </Button>
          {canEdit && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleCreateAsset}
            >
              Nou Dispositiu
            </Button>
          )}
        </Stack>
      </Box>

      {/* Filtres */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            <FilterIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
            Filtres
          </Typography>

          {/* Cerca */}
          <TextField
            fullWidth
            placeholder="Cerca per SACE ID, marca, model, número de sèrie, aula..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            sx={{ mb: 2 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />

          {/* Tipus de dispositiu */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Tipus de dispositiu:
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {FILTERABLE_DEVICE_TYPES.map((type) => (
                <Chip
                  key={type}
                  label={DEVICE_TYPE_LABELS[type]}
                  onClick={() => handleDeviceTypeToggle(type)}
                  color={selectedDeviceTypes.includes(type) ? 'primary' : 'default'}
                  variant={selectedDeviceTypes.includes(type) ? 'filled' : 'outlined'}
                />
              ))}
            </Stack>
          </Box>

          {/* Estat */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Estat:
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {(Object.keys(STATUS_LABELS) as AssetStatus[]).map((status) => (
                <Chip
                  key={status}
                  label={STATUS_LABELS[status]}
                  onClick={() => handleStatusToggle(status)}
                  color={selectedStatuses.includes(status) ? STATUS_COLORS[status] : 'default'}
                  variant={selectedStatuses.includes(status) ? 'filled' : 'outlined'}
                />
              ))}
            </Stack>
          </Box>

          {/* Aula */}
          <TextField
            label="Aula"
            placeholder="Filtrar per aula..."
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            size="small"
            sx={{ mr: 2, minWidth: 200 }}
          />

          {/* Botons */}
          <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
            <Button
              variant="contained"
              startIcon={<SearchIcon />}
              onClick={handleSearch}
            >
              Cercar
            </Button>
            <Button
              variant="text"
              onClick={handleClearFilters}
            >
              Netejar filtres
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Taula d'actius */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Resultats ({assets.length})
          </Typography>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : assets.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography color="text.secondary">
                No s'han trobat dispositius amb aquests filtres
              </Typography>
            </Box>
          ) : (
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>SACE ID</TableCell>
                    <TableCell>Tipus</TableCell>
                    <TableCell>Marca / Model</TableCell>
                    <TableCell>Aula</TableCell>
                    <TableCell>Estat</TableCell>
                    <TableCell>Incidències</TableCell>
                    <TableCell align="right">Accions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {assets.map((asset) => (
                    <TableRow
                      key={asset.id}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => handleViewAsset(asset.id)}
                    >
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="body2" fontWeight="medium">
                            {asset.saceId}
                          </Typography>
                          {/* QR sempre disponible (es genera on-demand) */}
                          <Tooltip title="Veure codi QR">
                            <QrCodeIcon fontSize="small" color="primary" />
                          </Tooltip>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={DEVICE_TYPE_LABELS[asset.deviceType]}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {asset.brand || '-'} {asset.model || ''}
                        </Typography>
                        {asset.serialNumber && (
                          <Typography variant="caption" color="text.secondary">
                            S/N: {asset.serialNumber}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {asset.room || '-'}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={STATUS_LABELS[asset.status]}
                          color={STATUS_COLORS[asset.status]}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {asset.openIncidentsCount > 0 ? (
                          <Chip
                            label={asset.openIncidentsCount}
                            color="error"
                            size="small"
                          />
                        ) : (
                          <Typography variant="body2" color="text.secondary">
                            -
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="Veure detalls">
                          <IconButton
                            size="small"
                            onClick={() => handleViewAsset(asset.id)}
                          >
                            <ViewIcon />
                          </IconButton>
                        </Tooltip>
                        {canEdit && (
                          <Tooltip title="Editar">
                            <IconButton
                              size="small"
                              onClick={() => handleEditAsset(asset)}
                            >
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Diàleg per crear nou dispositiu */}
      <AssetFormDialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        onSuccess={handleCreateSuccess}
      />

      {/* Diàleg per editar dispositiu */}
      <AssetFormDialog
        open={editDialogOpen}
        onClose={() => {
          setEditDialogOpen(false);
          setSelectedAsset(undefined);
        }}
        onSuccess={handleEditSuccess}
        asset={selectedAsset}
      />
    </Box>
  );
}
