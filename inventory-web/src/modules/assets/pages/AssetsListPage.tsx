import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Divider,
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
  useMediaQuery,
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
  const isMobile = useMediaQuery('(max-width:480px)');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeviceTypes, setSelectedDeviceTypes] = useState<DeviceType[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<AssetStatus[]>([]);
  const [roomFilter, setRoomFilter] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | undefined>(undefined);

  const canEdit = user?.role === 'admin' || user?.role === 'operator';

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
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant={isMobile ? "h5" : "h4"} component="h1" mb={isMobile ? 2 : 0}>
          Dispositius
        </Typography>
        <Stack direction={isMobile ? "column" : "row"} spacing={isMobile ? 1 : 2} sx={{ mt: isMobile ? 0 : 0 }}>
          <Button
            variant="outlined"
            startIcon={!isMobile && <RefreshIcon />}
            onClick={loadAssets}
            size={isMobile ? "small" : "medium"}
            fullWidth={isMobile}
          >
            {isMobile ? '🔄 Actualitzar' : 'Actualitzar'}
          </Button>
          {canEdit && (
            <Button
              variant="contained"
              startIcon={!isMobile && <AddIcon />}
              onClick={handleCreateAsset}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              {isMobile ? '+ Nou Dispositiu' : 'Nou Dispositiu'}
            </Button>
          )}
        </Stack>
      </Box>

      {/* Filtres */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant={isMobile ? "subtitle1" : "h6"} gutterBottom>
            <FilterIcon sx={{ verticalAlign: 'middle', mr: 1, fontSize: isMobile ? '1.2rem' : undefined }} />
            Filtres
          </Typography>

          {/* Cerca */}
          <TextField
            fullWidth
            placeholder={isMobile ? "Cerca per SACE ID, marca, model..." : "Cerca per SACE ID, marca, model, número de sèrie, aula..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            sx={{ mb: 2 }}
            size={isMobile ? "small" : "medium"}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize={isMobile ? "small" : "medium"} />
                </InputAdornment>
              ),
            }}
          />

          {/* Tipus de dispositiu */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontSize: isMobile ? '0.875rem' : undefined }}>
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
                  size={isMobile ? "small" : "medium"}
                />
              ))}
            </Stack>
          </Box>

          {/* Estat */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontSize: isMobile ? '0.875rem' : undefined }}>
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
                  size={isMobile ? "small" : "medium"}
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
            fullWidth={isMobile}
            sx={{ mr: isMobile ? 0 : 2, mb: isMobile ? 2 : 0, minWidth: isMobile ? undefined : 200 }}
          />

          {/* Botons */}
          <Stack direction={isMobile ? "column" : "row"} spacing={isMobile ? 1 : 2} sx={{ mt: 2 }}>
            <Button
              variant="contained"
              startIcon={!isMobile && <SearchIcon />}
              onClick={handleSearch}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              {isMobile ? '🔍 Cercar' : 'Cercar'}
            </Button>
            <Button
              variant="text"
              onClick={handleClearFilters}
              size={isMobile ? "small" : "medium"}
              fullWidth={isMobile}
            >
              Netejar filtres
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* Taula d'actius */}
      <Card>
        <CardContent>
          <Typography variant={isMobile ? "subtitle1" : "h6"} gutterBottom>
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
          ) : isMobile ? (
            /* Vista móvil - Cards */
            <Stack spacing={2}>
              {assets.map((asset) => (
                <Card key={asset.id} sx={{ cursor: 'pointer' }} onClick={() => handleViewAsset(asset.id)}>
                  <CardContent>
                    <Stack spacing={1}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="h6" component="div">
                          {asset.saceId}
                        </Typography>
                        <Stack direction="row" spacing={1}>
                          <Chip
                            label={DEVICE_TYPE_LABELS[asset.deviceType]}
                            size="small"
                            variant="outlined"
                          />
                          {asset.openIncidentsCount > 0 && (
                            <Chip
                              label={asset.openIncidentsCount}
                              color="error"
                              size="small"
                            />
                          )}
                        </Stack>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {asset.brand || '-'} {asset.model || ''}
                      </Typography>
                      {asset.serialNumber && (
                        <Typography variant="caption" color="text.secondary">
                          S/N: {asset.serialNumber}
                        </Typography>
                      )}
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Chip
                          label={STATUS_LABELS[asset.status]}
                          color={STATUS_COLORS[asset.status]}
                          size="small"
                        />
                        <Typography variant="body2" color="text.secondary">
                          📍 {asset.room || '-'}
                        </Typography>
                      </Stack>
                    </Stack>
                  </CardContent>
                  <Divider />
                  <CardActions sx={{ justifyContent: 'flex-end', px: 2 }}>
                    {canEdit && (
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditAsset(asset);
                        }}
                        title="Editar"
                      >
                        <EditIcon />
                      </IconButton>
                    )}
                  </CardActions>
                </Card>
              ))}
            </Stack>
          ) : (
            /* Vista desktop - Tabla */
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
