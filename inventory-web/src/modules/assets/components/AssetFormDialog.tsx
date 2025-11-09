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
} from '@mui/material';
import { Close as CloseIcon, Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import type { Asset, DeviceType, AssetStatus, Pc, MonitorSpecs } from '../../../shared/types';
import { createAsset, updateAsset, listAssets } from '../../../services/assets';
import { listPCs } from '../../../services/pcs';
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
  const [deviceType, setDeviceType] = useState<DeviceType>('MONITOR');

  const { control, handleSubmit, watch, reset, formState: { errors } } = useForm<any>({
    // No usar resolver aquí para evitar problemas con el discriminated union
    defaultValues: asset || {
      saceId: '',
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

  useEffect(() => {
    if (asset) {
      reset(asset);
      setDeviceType(asset.deviceType);
    }
  }, [asset, reset]);

  const onSubmit = async (data: any) => {
    if (!user) return;

    try {
      setLoading(true);

      // Preparar specs según el tipo de dispositivo
      let cleanSpecs = { ...data.specs };
      
      // Para MONITOR: convertir inputs de string a array y sizeInches a número
      if (data.deviceType === 'MONITOR') {
        cleanSpecs = {
          sizeInches: cleanSpecs.sizeInches ? Number(cleanSpecs.sizeInches) : 0,
          resolution: cleanSpecs.resolution || '',
          inputs: cleanSpecs.inputs 
            ? (typeof cleanSpecs.inputs === 'string' ? cleanSpecs.inputs.split(',').map((s: string) => s.trim()) : cleanSpecs.inputs)
            : [],
          linkedPcId: cleanSpecs.linkedPcId || null,
        };
      }
      
      // Para ROUTER
      if (data.deviceType === 'ROUTER') {
        cleanSpecs = {
          ports: cleanSpecs.ports ? Number(cleanSpecs.ports) : 1,
          vlan: Boolean(cleanSpecs.vlanSupport),
          managed: Boolean(cleanSpecs.managed),
          firmware: cleanSpecs.firmware || null,
          maxSpeed: cleanSpecs.maxSpeed || null,
        };
      }
      
      // Para SWITCH
      if (data.deviceType === 'SWITCH') {
        cleanSpecs = {
          ports: cleanSpecs.ports ? Number(cleanSpecs.ports) : 1,
          vlan: Boolean(cleanSpecs.vlanSupport),
          managed: Boolean(cleanSpecs.managed),
          poe: Boolean(cleanSpecs.poe),
          firmware: cleanSpecs.firmware || null,
          maxSpeed: cleanSpecs.maxSpeed || null,
        };
      }
      
      // Para PRINTER
      if (data.deviceType === 'PRINTER') {
        cleanSpecs = {
          technology: cleanSpecs.technology || 'Inkjet',
          color: Boolean(cleanSpecs.color),
          counter: cleanSpecs.counter ? Number(cleanSpecs.counter) : undefined,
          toner: cleanSpecs.toner || null,
          scanner: Boolean(cleanSpecs.scanner),
        };
      }
      
      // Para PROJECTOR
      if (data.deviceType === 'PROJECTOR') {
        cleanSpecs = {
          brightness: cleanSpecs.brightness ? Number(cleanSpecs.brightness) : 1000,
          resolution: cleanSpecs.resolution || '1920x1080',
          lampHours: cleanSpecs.lampHours ? Number(cleanSpecs.lampHours) : undefined,
          lampMaxHours: cleanSpecs.lampMaxHours ? Number(cleanSpecs.lampMaxHours) : undefined,
          inputs: cleanSpecs.inputs 
            ? (typeof cleanSpecs.inputs === 'string' ? cleanSpecs.inputs.split(',').map((s: string) => s.trim()) : cleanSpecs.inputs)
            : ['HDMI'],
        };
      }
      
      // Para AP
      if (data.deviceType === 'AP') {
        cleanSpecs = {
          standard: cleanSpecs.standard || 'Wi-Fi 5',
          bands: cleanSpecs.bands 
            ? (typeof cleanSpecs.bands === 'string' ? cleanSpecs.bands.split(',').map((s: string) => s.trim()) : cleanSpecs.bands)
            : ['2.4GHz', '5GHz'],
          maxDevices: cleanSpecs.maxDevices ? Number(cleanSpecs.maxDevices) : undefined,
          poe: Boolean(cleanSpecs.poe),
          firmware: cleanSpecs.firmware || null,
        };
      }
      
      // Para NAS
      if (data.deviceType === 'NAS') {
        cleanSpecs = {
          capacityTotalGB: cleanSpecs.capacityTotalGB ? Number(cleanSpecs.capacityTotalGB) : 1000,
          capacityUsedGB: cleanSpecs.capacityUsedGB ? Number(cleanSpecs.capacityUsedGB) : undefined,
          raid: cleanSpecs.raid || null,
          disks: cleanSpecs.disks ? Number(cleanSpecs.disks) : undefined,
          firmware: cleanSpecs.firmware || null,
        };
      }
      
      // Para OTHER
      if (data.deviceType === 'OTHER') {
        cleanSpecs = {
          description: cleanSpecs.description || '',
        };
      }

      const cleanData = {
        ...data,
        specs: cleanSpecs,
        network: data.network || {},
      };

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
      alert('Error en guardar el dispositiu: ' + (error as Error).message);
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
                      />
                    )}
                  />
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

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="room"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Aula"
                        fullWidth
                        error={!!errors.room}
                        helperText={errors.room?.message as string}
                      />
                    )}
                  />
                  <Controller
                    name="building"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Edifici"
                        fullWidth
                        error={!!errors.building}
                        helperText={errors.building?.message as string}
                      />
                    )}
                  />
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="owner"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Responsable"
                        fullWidth
                      />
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
                        name={'network.ipAddress' as any}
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
                        name={'network.macAddress' as any}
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
