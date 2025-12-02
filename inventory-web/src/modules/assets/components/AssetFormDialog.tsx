import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Typography,
  Divider,
  Box,
  Stack,
  FormControlLabel,
  Checkbox,
  IconButton,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon, Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import type { Asset, DeviceType, AssetStatus, Pc, MonitorSpecs } from '../../../shared/types';
import { createAsset, updateAsset, listAssets, getNextAssetTag } from '../../../services/assets';
import { listPCs } from '../../../services/pcs';
import { listClassrooms } from '../../../services/classrooms';
import type { Classroom } from '../../../types/classroom';
import { useAuth } from '../../auth/useAuth';

interface AssetFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  asset?: Asset | null;
}

const DEVICE_TYPES: { value: DeviceType; label: string }[] = [
  { value: 'MONITOR', label: 'Monitor' },
  { value: 'ROUTER', label: 'Router' },
  { value: 'SWITCH', label: 'Switch' },
  { value: 'PRINTER', label: 'Impressora' },
  { value: 'PROJECTOR', label: 'Projector' },
  { value: 'AP', label: 'Punt d\'Accés' },
  { value: 'NAS', label: 'NAS' },
  { value: 'OTHER', label: 'Altres' },
];

const STATUSES: { value: AssetStatus; label: string }[] = [
  { value: 'OK', label: 'Correcte' },
  { value: 'ISSUE', label: 'Amb problema' },
  { value: 'MAINTENANCE', label: 'Manteniment' },
  { value: 'RETIRED', label: 'Retirat' },
];

export default function AssetFormDialog({ open, onClose, onSuccess, asset }: AssetFormDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [generatingId, setGeneratingId] = useState(false);
  const [deviceType, setDeviceType] = useState<DeviceType>('MONITOR');
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loadingClassrooms, setLoadingClassrooms] = useState(false);

  const { control, handleSubmit, watch, reset, setError, setValue, formState: { errors } } = useForm<any>({
    // No usar resolver aquí para evitar problemas con el discriminated union
    defaultValues: asset || {
      saceId: '',
      inventoryId: '',
      deviceType: 'MONITOR',
      brand: '',
      model: '',
      serialNumber: '',
      room: '',
      building: '',
      status: 'OK',
      specs: {
        sizeInches: '',
        resolution: '',
        inputs: '',
      },
      network: {},
    },
  });

  const watchDeviceType = watch('deviceType');

  useEffect(() => {
    setDeviceType(watchDeviceType as DeviceType);
  }, [watchDeviceType]);

  // Carregar aules
  useEffect(() => {
    const loadClassrooms = async () => {
      try {
        setLoadingClassrooms(true);
        const data = await listClassrooms();
        setClassrooms(data);
      } catch (error) {
        console.error('Error carregant aules:', error);
      } finally {
        setLoadingClassrooms(false);
      }
    };
    loadClassrooms();
  }, []);


  // Efecte per inicialitzar el formulari
  useEffect(() => {
    if (asset) {
      reset(asset);
      setDeviceType(asset.deviceType);
    } else if (open) {
      // Si és nou, generar ID inicial per al tipus per defecte (MONITOR) o el que estigui seleccionat
      const generateInitialId = async () => {
        try {
          setGeneratingId(true);
          const currentType = watch('deviceType') as DeviceType || 'MONITOR';
          const nextId = await getNextAssetTag(currentType);
          setValue('inventoryId', nextId);
        } catch (error) {
          console.error('Error generant ID inicial:', error);
        } finally {
          setGeneratingId(false);
        }
      };
      generateInitialId();
    }
  }, [asset, reset, open, setValue, watch]);

  // Efecte per actualitzar ID quan canvia el tipus
  useEffect(() => {
    const updateIdOnTypeChange = async () => {
      if (!asset && open) {
        try {
          setGeneratingId(true);
          const nextId = await getNextAssetTag(deviceType);
          setValue('inventoryId', nextId);
        } catch (error) {
          console.error('Error actualitzant ID per tipus:', error);
        } finally {
          setGeneratingId(false);
        }
      }
    };

    if (open && !asset) {
      updateIdOnTypeChange();
    }
  }, [deviceType, asset, open, setValue]);

  // Función auxiliar para limpiar objetos de valores undefined/null/vacíos
  const removeEmpty = (obj: any): any => {
    if (obj === null || obj === undefined || obj === '') return undefined;
    if (typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.length > 0 ? obj : undefined;

    const cleaned: any = {};
    Object.entries(obj).forEach(([key, value]) => {
      const cleanedValue = removeEmpty(value);
      if (cleanedValue !== undefined) {
        cleaned[key] = cleanedValue;
      }
    });

    return Object.keys(cleaned).length > 0 ? cleaned : undefined;
  };

  const onSubmit = async (data: any) => {
    if (!user) return;

    try {
      setLoading(true);

      // Preparar specs según el tipo de dispositivo
      let cleanSpecs: any = {};

      // Para MONITOR
      if (data.deviceType === 'MONITOR') {
        cleanSpecs.sizeInches = data.specs.sizeInches ? Number(data.specs.sizeInches) : 0;
        cleanSpecs.resolution = data.specs.resolution || '';
        cleanSpecs.inputs = data.specs.inputs
          ? (typeof data.specs.inputs === 'string' ? data.specs.inputs.split(',').map((s: string) => s.trim()) : data.specs.inputs)
          : [];
        if (data.specs.refreshRate) cleanSpecs.refreshRate = Number(data.specs.refreshRate);
        if (data.specs.panelType) cleanSpecs.panelType = data.specs.panelType;
        if (data.specs.linkedPcId) cleanSpecs.linkedPcId = data.specs.linkedPcId;
      }

      // Para ROUTER
      else if (data.deviceType === 'ROUTER') {
        cleanSpecs.ports = data.specs.ports ? Number(data.specs.ports) : 1;
        cleanSpecs.vlan = Boolean(data.specs.vlanSupport);
        cleanSpecs.managed = Boolean(data.specs.managed);
        if (data.specs.firmware) cleanSpecs.firmware = data.specs.firmware;
        if (data.specs.maxSpeed) cleanSpecs.maxSpeed = data.specs.maxSpeed;
      }

      // Para SWITCH
      else if (data.deviceType === 'SWITCH') {
        cleanSpecs.ports = data.specs.ports ? Number(data.specs.ports) : 1;
        cleanSpecs.vlan = Boolean(data.specs.vlanSupport);
        cleanSpecs.managed = Boolean(data.specs.managed);
        cleanSpecs.poe = Boolean(data.specs.poe);
        if (data.specs.firmware) cleanSpecs.firmware = data.specs.firmware;
        if (data.specs.maxSpeed) cleanSpecs.maxSpeed = data.specs.maxSpeed;
      }

      // Para PRINTER
      else if (data.deviceType === 'PRINTER') {
        cleanSpecs.technology = data.specs.technology || 'Inkjet';
        cleanSpecs.color = Boolean(data.specs.color);
        if (data.specs.counter) cleanSpecs.counter = Number(data.specs.counter);
        if (data.specs.toner) cleanSpecs.toner = data.specs.toner;
        if (data.specs.scanner !== undefined) cleanSpecs.scanner = Boolean(data.specs.scanner);
      }

      // Para PROJECTOR
      else if (data.deviceType === 'PROJECTOR') {
        cleanSpecs.brightness = data.specs.brightness ? Number(data.specs.brightness) : 1000;
        cleanSpecs.resolution = data.specs.resolution || '1920x1080';
        cleanSpecs.inputs = data.specs.inputs
          ? (typeof data.specs.inputs === 'string' ? data.specs.inputs.split(',').map((s: string) => s.trim()) : data.specs.inputs)
          : ['HDMI'];
        if (data.specs.lampHours) cleanSpecs.lampHours = Number(data.specs.lampHours);
        if (data.specs.lampMaxHours) cleanSpecs.lampMaxHours = Number(data.specs.lampMaxHours);
      }

      // Para AP
      else if (data.deviceType === 'AP') {
        cleanSpecs.standard = data.specs.standard || 'Wi-Fi 5';
        cleanSpecs.bands = data.specs.bands
          ? (typeof data.specs.bands === 'string' ? data.specs.bands.split(',').map((s: string) => s.trim()) : data.specs.bands)
          : ['2.4GHz', '5GHz'];
        cleanSpecs.poe = Boolean(data.specs.poe);
        if (data.specs.maxDevices) cleanSpecs.maxDevices = Number(data.specs.maxDevices);
        if (data.specs.firmware) cleanSpecs.firmware = data.specs.firmware;
      }

      // Para NAS
      else if (data.deviceType === 'NAS') {
        cleanSpecs.capacityTotalGB = data.specs.capacityTotalGB ? Number(data.specs.capacityTotalGB) : 1000;
        if (data.specs.capacityUsedGB) cleanSpecs.capacityUsedGB = Number(data.specs.capacityUsedGB);
        if (data.specs.raid) cleanSpecs.raid = data.specs.raid;
        if (data.specs.disks) cleanSpecs.disks = Number(data.specs.disks);
        if (data.specs.firmware) cleanSpecs.firmware = data.specs.firmware;
      }

      // Para OTHER
      else if (data.deviceType === 'OTHER') {
        cleanSpecs.description = data.specs.description || '';
      }

      // Limpiar network (eliminar campos vacíos)
      const cleanNetwork: any = {};
      if (data.network?.ip) cleanNetwork.ip = data.network.ip;
      if (data.network?.mac) cleanNetwork.mac = data.network.mac;
      if (data.network?.hostname) cleanNetwork.hostname = data.network.hostname;
      if (data.network?.vlan) cleanNetwork.vlan = data.network.vlan;
      if (data.network?.subnet) cleanNetwork.subnet = data.network.subnet;
      if (data.network?.gateway) cleanNetwork.gateway = data.network.gateway;
      if (data.network?.dns && data.network.dns.length > 0) cleanNetwork.dns = data.network.dns;

      const cleanData: any = {
        saceId: data.saceId,
        inventoryId: data.inventoryId,
        deviceType: data.deviceType,
        status: data.status,
        specs: cleanSpecs,
      };

      // Campos opcionales de nivel superior
      if (data.brand) cleanData.brand = data.brand;
      if (data.model) cleanData.model = data.model;
      if (data.serialNumber) cleanData.serialNumber = data.serialNumber;
      if (data.room) cleanData.room = data.room;
      if (data.building) cleanData.building = data.building;
      if (data.notes) cleanData.notes = data.notes;
      if (data.tags && data.tags.length > 0) cleanData.tags = data.tags;
      if (Object.keys(cleanNetwork).length > 0) cleanData.network = cleanNetwork;

      console.log('Guardant dispositiu:', cleanData);

      if (asset) {
        await updateAsset(asset.id, cleanData, user.uid);
      } else {
        await createAsset(cleanData, user.uid);
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error guardant dispositiu:', error);

      // Mostrar error específico de Firestore
      let errorMessage = (error as any).message || 'Error desconegut';

      // Intentar parsejar errors de validació (Zod)
      try {
        // Si l'error ve del servei, pot tenir un prefix "Validació fallida: "
        const prefix = "Validació fallida: ";
        if (errorMessage.startsWith(prefix)) {
          errorMessage = errorMessage.substring(prefix.length);
        }

        const parsedError = JSON.parse(errorMessage);
        if (Array.isArray(parsedError)) {
          let handled = false;
          parsedError.forEach((err: any) => {
            if (err.path && err.message) {
              // Mapejar el path al nom del camp del formulari
              // Zod retorna path com array, ex: ['saceId']
              const fieldName = err.path.join('.');
              setError(fieldName, {
                type: 'manual',
                message: err.message
              });
              handled = true;
            }
          });
          if (handled) return;
        }
      } catch (e) {
        // No és un JSON vàlid, ignorem
      }

      if (errorMessage.includes('Ja existeix un actiu amb l\'ID')) {
        setError('saceId', {
          type: 'manual',
          message: 'Aquest ID ja està registrat'
        });
        return;
      }

      // Extraer el campo que falló si es posible
      const fieldMatch = errorMessage.match(/field ([\w.]+)/);
      const field = fieldMatch ? fieldMatch[1] : '';

      alert(`❌ Error en guardar el dispositiu:\n\n${errorMessage}\n\n${field ? `Camp problemàtic: ${field}` : ''}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">
            {asset ? 'Editar Dispositiu' : 'Nou Dispositiu'}
          </Typography>
          <IconButton onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={3}>
            {/* Informació general */}
            <Box>
              <Typography variant="subtitle1" gutterBottom fontWeight="bold">
                Informació General
              </Typography>
              <Stack spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="saceId"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="ID SACE"
                        fullWidth
                        error={!!errors.saceId}
                        helperText={errors.saceId?.message as string}
                        placeholder="Introdueix l'ID SACE manualment"
                      />
                    )}
                  />
                  <Controller
                    name="inventoryId"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="ID Inventari (Etiqueta)"
                        fullWidth
                        InputProps={{
                          readOnly: true,
                          endAdornment: generatingId ? <CircularProgress size={20} /> : null,
                        }}
                        helperText={generatingId ? 'Generant ID...' : 'Generat automàticament'}
                        disabled={generatingId}
                      />
                    )}
                  />
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="deviceType"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        select
                        label="Tipus de Dispositiu"
                        fullWidth
                        error={!!errors.deviceType}
                        helperText={errors.deviceType?.message as string}
                      >
                        {DEVICE_TYPES.map((type) => (
                          <MenuItem key={type.value} value={type.value}>
                            {type.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="brand"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Marca"
                        fullWidth
                        error={!!errors.brand}
                        helperText={errors.brand?.message as string}
                      />
                    )}
                  />
                  <Controller
                    name="model"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Model"
                        fullWidth
                        error={!!errors.model}
                        helperText={errors.model?.message as string}
                      />
                    )}
                  />
                </Stack>

                <Controller
                  name="serialNumber"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Número de Sèrie"
                      fullWidth
                      error={!!errors.serialNumber}
                      helperText={errors.serialNumber?.message as string}
                    />
                  )}
                />

                <Controller
                  name="room"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      select
                      label="Aula"
                      fullWidth
                      error={!!errors.room}
                      helperText={errors.room?.message as string}
                      disabled={loadingClassrooms}
                      onChange={(e) => {
                        field.onChange(e);
                        // Auto-omplir edifici
                        const selectedClassroom = classrooms.find(c => c.name === e.target.value);
                        if (selectedClassroom) {
                          setValue('building', selectedClassroom.building);
                        }
                      }}
                    >
                      {classrooms.map((classroom) => (
                        <MenuItem key={classroom.id} value={classroom.name}>
                          {classroom.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />

                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      select
                      label="Estat"
                      fullWidth
                      error={!!errors.status}
                      helperText={errors.status?.message as string}
                    >
                      {STATUSES.map((status) => (
                        <MenuItem key={status.value} value={status.value}>
                          {status.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Stack>
            </Box>

            <Divider />

            {/* Especificacions per tipus de dispositiu */}
            {deviceType === 'PC' && <PcSpecsFields control={control} />}
            {deviceType === 'MONITOR' && <MonitorSpecsFields control={control} currentAssetId={asset?.id} />}
            {deviceType === 'ROUTER' && <RouterSpecsFields control={control} />}
            {deviceType === 'SWITCH' && <SwitchSpecsFields control={control} />}
            {deviceType === 'PRINTER' && <PrinterSpecsFields control={control} />}
            {deviceType === 'PROJECTOR' && <ProjectorSpecsFields control={control} />}
            {deviceType === 'AP' && <ApSpecsFields control={control} />}
            {deviceType === 'NAS' && <NasSpecsFields control={control} />}
            {deviceType === 'OTHER' && <OtherSpecsFields control={control} />}

            {/* Configuració de xarxa - només per dispositius de xarxa */}
            {['ROUTER', 'SWITCH', 'AP', 'NAS', 'PRINTER'].includes(deviceType) && (
              <>
                <Divider />
                <Box>
                  <Typography variant="subtitle1" gutterBottom fontWeight="bold">
                    Configuració de Xarxa
                  </Typography>
                  <Stack spacing={2}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <Controller
                        name={'network.ip' as any}
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            label="Adreça IP"
                            fullWidth
                            placeholder="192.168.1.100"
                          />
                        )}
                      />
                      <Controller
                        name={'network.mac' as any}
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            label="Adreça MAC"
                            fullWidth
                            placeholder="00:1A:2B:3C:4D:5E"
                          />
                        )}
                      />
                    </Stack>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <Controller
                        name={'network.hostname' as any}
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            label="Nom d'Equip"
                            fullWidth
                          />
                        )}
                      />
                      <Controller
                        name={'network.vlan' as any}
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            label="VLAN"
                            fullWidth
                            type="number"
                          />
                        )}
                      />
                    </Stack>
                  </Stack>
                </Box>
              </>
            )}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} disabled={loading}>
            Cancel·lar
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? 'Guardant...' : 'Guardar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

// Componentes para especificaciones de PC
function PcSpecsFields({ control }: any) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'specs.storage',
  });

  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions PC
      </Typography>
      <Stack spacing={2}>
        <Controller
          name="specs.cpu"
          control={control}
          render={({ field }) => (
            <TextField {...field} label="Processador" fullWidth />
          )}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.ramGB"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="RAM (GB)"
                type="number"
                fullWidth
              />
            )}
          />
          <Controller
            name="specs.gpu"
            control={control}
            render={({ field }) => (
              <TextField {...field} label="GPU" fullWidth />
            )}
          />
        </Stack>

        <Box>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
            <Typography variant="body2">Emmagatzematge</Typography>
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => append({ type: 'HDD', capacityGB: 0 })}
            >
              Afegir
            </Button>
          </Box>
          <Stack spacing={1}>
            {fields.map((field, index) => (
              <Stack key={field.id} direction="row" spacing={1} alignItems="center">
                <Controller
                  name={`specs.storage.${index}.type`}
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      select
                      label="Tipus"
                      size="small"
                      sx={{ minWidth: 100 }}
                    >
                      <MenuItem value="HDD">HDD</MenuItem>
                      <MenuItem value="SSD">SSD</MenuItem>
                      <MenuItem value="NVMe">NVMe</MenuItem>
                    </TextField>
                  )}
                />
                <Controller
                  name={`specs.storage.${index}.capacityGB`}
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Capacitat (GB)"
                      type="number"
                      size="small"
                      fullWidth
                    />
                  )}
                />
                <IconButton size="small" onClick={() => remove(index)} color="error">
                  <DeleteIcon />
                </IconButton>
              </Stack>
            ))}
          </Stack>
        </Box>

        <Controller
          name="specs.os"
          control={control}
          render={({ field }) => (
            <TextField {...field} label="Sistema Operatiu" fullWidth />
          )}
        />
      </Stack>
    </Box>
  );
}

// Componentes para Monitor
function MonitorSpecsFields({ control, currentAssetId }: { control: any; currentAssetId?: string }) {
  const [pcs, setPcs] = useState<Pc[]>([]);
  const [loadingPcs, setLoadingPcs] = useState(false);

  useEffect(() => {
    const loadPcs = async () => {
      try {
        setLoadingPcs(true);
        // Cargar TODOS los PCs (aumentar pageSize para obtener todos)
        const pcsResult = await listPCs({ pageSize: 1000 });
        // Cargar todos los monitores para saber qué PCs ya tienen monitor vinculado
        const monitorsResult = await listAssets({
          filters: { deviceType: 'MONITOR' },
          limitCount: 1000 // Cargar todos los monitores
        });

        // Crear Set de IDs de PCs que ya tienen monitor (excluyendo el monitor actual si estamos editando)
        const pcsWithMonitor = new Set<string>();
        monitorsResult.assets.forEach((monitor: Asset) => {
          // Si estamos editando, no contar el PC del monitor actual como "ocupado"
          if (currentAssetId && monitor.id === currentAssetId) return;

          const specs = monitor.specs as MonitorSpecs;
          if (specs?.linkedPcId) {
            pcsWithMonitor.add(specs.linkedPcId);
          }
        });

        // Filtrar PCs que NO tienen monitor vinculado
        const availablePcs = pcsResult.pcs.filter(pc => !pcsWithMonitor.has(pc.id));
        setPcs(availablePcs);
      } catch (error) {
        console.error('Error carregant PCs:', error);
      } finally {
        setLoadingPcs(false);
      }
    };
    loadPcs();
  }, [currentAssetId]);

  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions Monitor
      </Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.sizeInches"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Mida (polzades)"
                type="number"
                fullWidth
              />
            )}
          />
          <Controller
            name="specs.resolution"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Resolució"
                placeholder="1920x1080"
                fullWidth
              />
            )}
          />
        </Stack>

        <Controller
          name="specs.inputs"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Entrades"
              placeholder="HDMI, DisplayPort, VGA"
              fullWidth
            />
          )}
        />

        <Controller
          name="specs.linkedPcId"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              select
              label="PC Vinculat (opcional)"
              fullWidth
              disabled={loadingPcs}
              helperText="Selecciona el PC al qual està connectat aquest monitor"
            >
              <MenuItem value="">
                <em>Cap</em>
              </MenuItem>
              {pcs.map((pc) => (
                <MenuItem key={pc.id} value={pc.id}>
                  {pc.tag} - {pc.location}
                </MenuItem>
              ))}
            </TextField>
          )}
        />
      </Stack>
    </Box>
  );
}



// Componentes para Router
function RouterSpecsFields({ control }: any) {
  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions Router
      </Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.ports"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Nombre de Ports"
                type="number"
                fullWidth
              />
            )}
          />
          <Controller
            name="specs.maxSpeed"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Velocitat Màxima"
                placeholder="1000 Mbps"
                fullWidth
              />
            )}
          />
        </Stack>

        <Controller
          name="specs.firmware"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Versió Firmware"
              placeholder="v1.0.0"
              fullWidth
            />
          )}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.vlanSupport"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Checkbox {...field} checked={field.value || false} />}
                label="Suport VLAN"
              />
            )}
          />

          <Controller
            name="specs.managed"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Checkbox {...field} checked={field.value || false} />}
                label="Router Gestionat"
              />
            )}
          />
        </Stack>
      </Stack>
    </Box>
  );
}

// Componentes para Switch
function SwitchSpecsFields({ control }: any) {
  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions Switch
      </Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.ports"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Nombre de Ports"
                type="number"
                fullWidth
              />
            )}
          />
          <Controller
            name="specs.maxSpeed"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Velocitat Màxima"
                placeholder="1000 Mbps"
                fullWidth
              />
            )}
          />
        </Stack>

        <Controller
          name="specs.firmware"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Versió Firmware"
              placeholder="v1.0.0"
              fullWidth
            />
          )}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.vlanSupport"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Checkbox {...field} checked={field.value || false} />}
                label="Suport VLAN"
              />
            )}
          />

          <Controller
            name="specs.managed"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Checkbox {...field} checked={field.value || false} />}
                label="Switch Gestionat"
              />
            )}
          />

          <Controller
            name="specs.poe"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Checkbox {...field} checked={field.value || false} />}
                label="Suport PoE"
              />
            )}
          />
        </Stack>
      </Stack>
    </Box>
  );
}

// Componentes para Printer
function PrinterSpecsFields({ control }: any) {
  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions Impressora
      </Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.technology"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                select
                label="Tecnologia"
                fullWidth
              >
                <MenuItem value="Làser">Làser</MenuItem>
                <MenuItem value="Injecció de tinta">Injecció de tinta</MenuItem>
                <MenuItem value="Tèrmic">Tèrmic</MenuItem>
              </TextField>
            )}
          />
          <Controller
            name="specs.pageCounter"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Comptador de Pàgines"
                type="number"
                fullWidth
              />
            )}
          />
        </Stack>

        <Controller
          name="specs.color"
          control={control}
          render={({ field }) => (
            <FormControlLabel
              control={<Checkbox {...field} checked={field.value || false} />}
              label="Color"
            />
          )}
        />

        <Controller
          name="specs.duplex"
          control={control}
          render={({ field }) => (
            <FormControlLabel
              control={<Checkbox {...field} checked={field.value || false} />}
              label="Dúplex"
            />
          )}
        />
      </Stack>
    </Box>
  );
}

// Componentes para Projector
function ProjectorSpecsFields({ control }: any) {
  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions Projector
      </Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.lumens"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Lluminositat (lúmens)"
                type="number"
                fullWidth
              />
            )}
          />
          <Controller
            name="specs.resolution"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Resolució"
                placeholder="1920x1080"
                fullWidth
              />
            )}
          />
        </Stack>

        <Controller
          name="specs.lampHours"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Hores de Llàntia"
              type="number"
              fullWidth
            />
          )}
        />
      </Stack>
    </Box>
  );
}

// Componentes para Access Point
function ApSpecsFields({ control }: any) {
  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions Punt d'Accés
      </Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.standard"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Estàndard WiFi"
                placeholder="802.11ac"
                fullWidth
              />
            )}
          />
          <Controller
            name="specs.frequency"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Freqüència"
                placeholder="2.4GHz / 5GHz"
                fullWidth
              />
            )}
          />
        </Stack>

        <Controller
          name="specs.maxClients"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Màxim de Clients"
              type="number"
              fullWidth
            />
          )}
        />
      </Stack>
    </Box>
  );
}

// Componentes para NAS
function NasSpecsFields({ control }: any) {
  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions NAS
      </Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="specs.bays"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Nombre de Badies"
                type="number"
                fullWidth
              />
            )}
          />
          <Controller
            name="specs.capacityTotalGB"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Capacitat Total (GB)"
                type="number"
                fullWidth
              />
            )}
          />
        </Stack>

        <Controller
          name="specs.raid"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Configuració RAID"
              placeholder="RAID 5"
              fullWidth
            />
          )}
        />
      </Stack>
    </Box>
  );
}

// Componentes para Other
function OtherSpecsFields({ control }: any) {
  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom fontWeight="bold">
        Especificacions Altres
      </Typography>
      <Stack spacing={2}>
        <Controller
          name="specs.description"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Descripció"
              multiline
              rows={3}
              fullWidth
            />
          )}
        />

        <Controller
          name="specs.capabilities"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Capacitats"
              placeholder="Separar per comes"
              fullWidth
            />
          )}
        />
      </Stack>
    </Box>
  );
}
