import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Stack,
  Tabs,
  Tab,
  Divider,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableRow,
  TableCell,
  IconButton,
  useMediaQuery,
} from '@mui/material';
import {
  Edit as EditIcon,
  ArrowBack as ArrowBackIcon,
  Computer as ComputerIcon,
  Link as LinkIcon,
  QrCode2 as QrCodeIcon,
} from '@mui/icons-material';
import type { Asset, Pc, MonitorSpecs } from '../../../shared/types';
import { getAsset } from '../../../services/assets';
import { getPC } from '../../../services/pcs';
import { getIncidentsByAsset } from '../../../services/assetIncidents';
import { getAssetActionLogs } from '../../../services/assetActionsLog';
import { useAuth } from '../../auth/useAuth';
import AssetQrViewerDialog from '../components/AssetQrViewerDialog';
import AssetFormDialog from '../components/AssetFormDialog';
import CreateIncidentDialog from '../components/CreateIncidentDialog';
import IncidentDetailDialog from '../components/IncidentDetailDialog';

const DEVICE_TYPE_LABELS: Record<string, string> = {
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

const STATUS_LABELS: Record<string, string> = {
  OK: 'Correcte',
  ISSUE: 'Amb problema',
  MAINTENANCE: 'Manteniment',
  RETIRED: 'Retirat',
};

const STATUS_COLORS: Record<string, 'success' | 'error' | 'warning' | 'default'> = {
  OK: 'success',
  ISSUE: 'error',
  MAINTENANCE: 'warning',
  RETIRED: 'default',
};

export default function AssetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMobile = useMediaQuery('(max-width:480px)');
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [createIncidentOpen, setCreateIncidentOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<any>(null);
  const [incidentDetailOpen, setIncidentDetailOpen] = useState(false);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [linkedPc, setLinkedPc] = useState<Pc | null>(null);

  const canEdit = user?.role === 'admin' || user?.role === 'operator';
  const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);

  const loadAsset = async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getAsset(id);
      if (data) {
        setAsset(data);
        
        // Si es un monitor con PC vinculado, cargar el PC
        if (data.deviceType === 'MONITOR' && data.specs) {
          const monitorSpecs = data.specs as MonitorSpecs;
          if (monitorSpecs.linkedPcId) {
            try {
              const pc = await getPC(monitorSpecs.linkedPcId);
              if (pc) {
                setLinkedPc(pc);
              }
            } catch (pcErr) {
              console.error('Error carregant PC vinculat:', pcErr);
            }
          }
        }
      } else {
        setError('Dispositiu no trobat');
      }
    } catch (err) {
      console.error('Error carregant dispositiu:', err);
      setError('Error en carregar el dispositiu');
    } finally {
      setLoading(false);
    }
  };

  const loadIncidents = async () => {
    if (!id) return;
    try {
      const data = await getIncidentsByAsset(id);
      setIncidents(data);
    } catch (err) {
      console.error('Error carregant incidències:', err);
    }
  };

  const loadLogs = async () => {
    if (!id) return;
    try {
      const data = await getAssetActionLogs(id, 'ASSET' as any, 20);
      setLogs(data);
    } catch (err) {
      console.error('Error carregant registre:', err);
    }
  };

  useEffect(() => {
    loadAsset();
  }, [id]);

  useEffect(() => {
    if (tabValue === 3) {
      loadIncidents();
    } else if (tabValue === 4) {
      loadLogs();
    }
  }, [tabValue]);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleEditSuccess = () => {
    setEditDialogOpen(false);
    loadAsset();
  };

  const handleCreateIncidentSuccess = () => {
    setCreateIncidentOpen(false);
    loadIncidents();
    loadAsset(); // Recargar para actualizar el contador de incidencias
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !asset) {
    return (
      <Box p={3}>
        <Alert severity="error">{error || 'Dispositiu no trobat'}</Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/assets')}
          sx={{ mt: 2 }}
        >
          Tornar
        </Button>
      </Box>
    );
  }

  return (
    <Box p={{ xs: 2, md: 3 }}>
      {/* Botón retroceso móvil */}
      {isMobile && (
        <IconButton 
          onClick={() => navigate('/assets')} 
          sx={{ 
            mb: 2,
            bgcolor: 'action.hover',
            '&:hover': { bgcolor: 'action.selected' }
          }}
        >
          <ArrowBackIcon />
        </IconButton>
      )}
      
      {/* Header */}
      <Stack direction={isMobile ? "column" : "row"} spacing={2} alignItems={isMobile ? "stretch" : "center"} mb={3}>
        {!isMobile && (
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/assets')}
          >
            Tornar
          </Button>
        )}
        <Box flex={1}>
          <Stack direction="row" spacing={2} alignItems="center">
            <ComputerIcon fontSize={isMobile ? "medium" : "large"} />
            <Box>
              <Typography variant={isMobile ? "h6" : "h5"}>
                {DEVICE_TYPE_LABELS[asset.deviceType]} - {asset.saceId}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {asset.brand} {asset.model}
              </Typography>
            </Box>
          </Stack>
        </Box>
        {canEdit && (
          <Button
            variant="contained"
            startIcon={<EditIcon />}
            onClick={() => setEditDialogOpen(true)}
            size={isMobile ? "small" : "medium"}
            fullWidth={isMobile}
          >
            Editar
          </Button>
        )}
      </Stack>

      {/* Tabs */}
      <Paper>
        <Tabs 
          value={tabValue} 
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTab-root': {
              fontSize: { xs: '0.875rem', md: '1rem' },
              minWidth: { xs: 80, md: 120 },
            }
          }}
        >
          <Tab label="General" />
          <Tab label="Especificacions" />
          <Tab label="Xarxa" />
          <Tab label="Incidències" />
          <Tab label="Registre" />
        </Tabs>
        <Divider />

        {/* Tab General */}
        {tabValue === 0 && (
          <Box p={3}>
            <Stack spacing={3}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Estat
                </Typography>
                <Chip
                  label={STATUS_LABELS[asset.status]}
                  color={STATUS_COLORS[asset.status]}
                  size="small"
                  sx={{ mt: 1 }}
                />
              </Box>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    ID SACE
                  </Typography>
                  <Typography>{asset.saceId}</Typography>
                </Box>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Tipus
                  </Typography>
                  <Typography>{DEVICE_TYPE_LABELS[asset.deviceType]}</Typography>
                </Box>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Marca
                  </Typography>
                  <Typography>{asset.brand || '-'}</Typography>
                </Box>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Model
                  </Typography>
                  <Typography>{asset.model || '-'}</Typography>
                </Box>
              </Stack>

              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Número de Sèrie
                </Typography>
                <Typography>{asset.serialNumber || '-'}</Typography>
              </Box>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Aula
                  </Typography>
                  <Typography>{asset.room || '-'}</Typography>
                </Box>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Edifici
                  </Typography>
                  <Typography>{asset.building || '-'}</Typography>
                </Box>
              </Stack>

              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Responsable
                </Typography>
                <Typography>{asset.owner || '-'}</Typography>
              </Box>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Incidències Obertes
                  </Typography>
                  <Typography>{asset.openIncidentsCount || 0}</Typography>
                </Box>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Data de Creació
                  </Typography>
                  <Typography>
                    {asset.createdAt ? new Date(asset.createdAt).toLocaleDateString('ca-ES') : '-'}
                  </Typography>
                </Box>
              </Stack>

              {asset.notes && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Notes
                  </Typography>
                  <Typography>{asset.notes}</Typography>
                </Box>
              )}

              <Divider sx={{ my: 2 }} />

              {/* Sección PC Vinculado (solo para monitores) */}
              {asset.deviceType === 'MONITOR' && (
                <Box>
                  <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                    <LinkIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
                    PC Vinculat
                  </Typography>
                  {linkedPc ? (
                    <Paper variant="outlined" sx={{ p: 2, mt: 1 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Box>
                          <Typography variant="subtitle2" color="text.secondary">
                            Identificador
                          </Typography>
                          <Typography fontWeight="medium">{linkedPc.tag}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="subtitle2" color="text.secondary">
                            Ubicació
                          </Typography>
                          <Typography>{linkedPc.location}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="subtitle2" color="text.secondary">
                            Propietari
                          </Typography>
                          <Typography>{linkedPc.owner}</Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<ComputerIcon />}
                          onClick={() => navigate(`/pcs/${linkedPc.id}`)}
                        >
                          Veure PC
                        </Button>
                      </Stack>
                    </Paper>
                  ) : (
                    <Alert severity="info" sx={{ mt: 1 }}>
                      Aquest monitor no està vinculat a cap PC
                    </Alert>
                  )}
                </Box>
              )}

              {/* Botón QR estilizado (igual visual que PCs) */}
              <Box>
                <Button
                  variant="outlined"
                  startIcon={<QrCodeIcon />}
                  onClick={() => setIsQrDialogOpen(true)}
                  sx={{
                    backgroundColor: '#2a2a2a',
                    color: '#fff',
                    borderColor: '#444',
                    borderRadius: 3,
                    px: 3,
                    py: 1.5,
                    textTransform: 'none',
                    '&:hover': {
                      backgroundColor: '#3a3a3a',
                      borderColor: '#555',
                    },
                  }}
                >
                  Veure QR
                </Button>
              </Box>
            </Stack>
          </Box>
        )}

        {/* Tab Especificacions */}
        {tabValue === 1 && (
          <Box p={3}>
            {asset.specs && Object.keys(asset.specs).length > 0 ? (
              <Table size="small">
                <TableBody>
                  {Object.entries(asset.specs).map(([key, value]) => (
                    <TableRow key={key}>
                      <TableCell component="th" scope="row" sx={{ fontWeight: 'bold' }}>
                        {key}
                      </TableCell>
                      <TableCell>
                        {Array.isArray(value)
                          ? value.map((v: any) => JSON.stringify(v)).join(', ')
                          : typeof value === 'object'
                          ? JSON.stringify(value)
                          : String(value)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <Typography color="text.secondary">
                No hi ha especificacions disponibles
              </Typography>
            )}
          </Box>
        )}

        {/* Tab Xarxa */}
        {tabValue === 2 && (
          <Box p={3}>
            {asset.network && Object.keys(asset.network).length > 0 ? (
              <Stack spacing={2}>
                {(asset.network as any).ip && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Adreça IP
                    </Typography>
                    <Typography>{(asset.network as any).ip}</Typography>
                  </Box>
                )}
                {(asset.network as any).mac && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Adreça MAC
                    </Typography>
                    <Typography>{(asset.network as any).mac}</Typography>
                  </Box>
                )}
                {(asset.network as any).hostname && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Nom d'Equip
                    </Typography>
                    <Typography>{(asset.network as any).hostname}</Typography>
                  </Box>
                )}
                {(asset.network as any).vlan && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      VLAN
                    </Typography>
                    <Typography>{(asset.network as any).vlan}</Typography>
                  </Box>
                )}
              </Stack>
            ) : (
              <Typography color="text.secondary">
                No hi ha informació de xarxa disponible
              </Typography>
            )}
          </Box>
        )}

        {/* Tab Incidències */}
        {tabValue === 3 && (
          <Box p={3}>
            {user && user.role === 'consultant' ? (
              <>
                {/* Botón para crear nueva incidencia */}
                {canEdit && (
                  <Box mb={2}>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => setCreateIncidentOpen(true)}
                    >
                      Nova Incidència
                    </Button>
                  </Box>
                )}

                {incidents.length > 0 ? (
                  <Stack spacing={2}>
                    {incidents.map((incident) => (
                      <Paper 
                        key={incident.id} 
                        variant="outlined" 
                        sx={{ 
                          p: 2,
                          cursor: 'pointer',
                          '&:hover': {
                            backgroundColor: 'action.hover',
                          },
                        }}
                        onClick={() => {
                          setSelectedIncident(incident);
                          setIncidentDetailOpen(true);
                        }}
                      >
                        <Stack spacing={2}>
                          <Stack direction="row" spacing={2} alignItems="center">
                            <Box flex={1}>
                              <Typography variant="subtitle1">{incident.title}</Typography>
                              <Typography variant="body2" color="text.secondary" noWrap>
                                {incident.description}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Prioritat: {incident.priority}
                              </Typography>
                            </Box>
                            <Chip
                              label={incident.state}
                              size="small"
                              color={incident.state === 'OPEN' ? 'warning' : 'default'}
                            />
                          </Stack>
                          
                          {/* Mostrar miniatura si hay fotos */}
                          {incident.attachments && incident.attachments.length > 0 && (
                            <Box>
                              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                {incident.attachments.slice(0, 3).map((attachment: any) => (
                                  <Box
                                    key={attachment.id}
                                    sx={{
                                      width: 60,
                                      height: 60,
                                      borderRadius: 1,
                                      overflow: 'hidden',
                                      border: '1px solid',
                                      borderColor: 'divider',
                                    }}
                                  >
                                    <Box
                                      component="img"
                                      src={`https://drive.google.com/thumbnail?id=${attachment.fileId}&sz=w200`}
                                      alt={attachment.fileName}
                                      sx={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                      }}
                                    />
                                  </Box>
                                ))}
                                {incident.attachments.length > 3 && (
                                  <Box
                                    sx={{
                                      width: 60,
                                      height: 60,
                                      borderRadius: 1,
                                      border: '1px solid',
                                      borderColor: 'divider',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      backgroundColor: 'action.hover',
                                    }}
                                  >
                                    <Typography variant="caption" color="text.secondary">
                                      +{incident.attachments.length - 3}
                                    </Typography>
                                  </Box>
                                )}
                              </Stack>
                            </Box>
                          )}
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>
                ) : (
                  <Typography color="text.secondary">
                    No hi ha incidències registrades
                  </Typography>
                )}
              </>
            ) : (
              <Alert severity="info">
                No tens permisos per veure les incidències
              </Alert>
            )}
          </Box>
        )}

        {/* Tab Registre */}
        {tabValue === 4 && (
          <Box p={3}>
            {logs.length > 0 ? (
              <Stack spacing={1}>
                {logs.map((log) => (
                  <Box key={log.id} sx={{ borderLeft: 2, borderColor: 'divider', pl: 2, py: 1 }}>
                    <Typography variant="body2">
                      <strong>{log.action}</strong> - {log.message || 'Sense missatge'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(log.timestamp).toLocaleString('ca-ES')}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            ) : (
              <Typography color="text.secondary">
                No hi ha registre d'accions disponible
              </Typography>
            )}
          </Box>
        )}
      </Paper>

      {/* Edit Dialog */}
      {editDialogOpen && (
        <AssetFormDialog
          open={editDialogOpen}
          onClose={() => setEditDialogOpen(false)}
          onSuccess={handleEditSuccess}
          asset={asset}
        />
      )}

      {/* Create Incident Dialog */}
      <CreateIncidentDialog
        open={createIncidentOpen}
        onClose={() => setCreateIncidentOpen(false)}
        onSuccess={handleCreateIncidentSuccess}
        assetId={asset.id}
      />

      {/* Incident Detail Dialog */}
      <IncidentDetailDialog
        open={incidentDetailOpen}
        onClose={() => {
          setIncidentDetailOpen(false);
          setSelectedIncident(null);
        }}
        incident={selectedIncident}
      />

      {/* QR Dialog - genera QR on-demand, sin guardarlo */}
      {asset && (
        <AssetQrViewerDialog
          open={isQrDialogOpen}
          onClose={() => setIsQrDialogOpen(false)}
          assetId={asset.id}
          saceId={asset.saceId}
          brand={asset.brand}
          model={asset.model}
          canEdit={canEdit}
        />
      )}
    </Box>
  );
}
