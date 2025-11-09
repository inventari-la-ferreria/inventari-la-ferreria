import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  CircularProgress,
  Stack,
  Snackbar,
  Alert,
} from '@mui/material';
// firebase imports not required here (handled in services)
import { addAccessory, updateAccessory } from '../../../services/accessories';
import { DatePicker } from '@mui/x-date-pickers';
import type { Accessory, AccessoryType, AccessoryStatus } from '../../../shared/types';
import { useAuth } from '../../auth/useAuth';

const accessorySchema = z.object({
  type: z.enum(['cable', 'adapter', 'converter', 'charger', 'accessory_generic']),
  name: z.string().min(1, 'El nom és obligatori'),
  quantity: z.number().min(1, 'La quantitat ha de ser com a mínim 1'),
  serialNumber: z.string().optional(),
  status: z.enum(['active', 'spare', 'broken', 'lost']),
  specs: z.record(z.string(), z.string()).default({}),
  purchaseDate: z.date().optional(),
  installDate: z.date().optional(),
  warrantyUntil: z.date().optional(),
  price: z.union([z.number().min(0, 'El preu ha de ser superior o igual a 0'), z.undefined()]),
  vendor: z.string().optional(),
  notes: z.string().optional(),
  pcId: z.string().optional(),
});

// Tipus per al formulari
type AccessoryFormData = z.infer<typeof accessorySchema>;

interface AccessoryFormDialogProps {
  open: boolean;
  onClose: () => void;
  accessory?: Accessory;
  pcId?: string;
  onSuccess: () => void;
}

const accessoryTypes: { value: AccessoryType; label: string }[] = [
  { value: 'cable', label: 'Cable' },
  { value: 'adapter', label: 'Adaptador' },
  { value: 'converter', label: 'Convertidor' },
  { value: 'charger', label: 'Carregador' },
  { value: 'accessory_generic', label: 'Accessori (genèric)' },
];

export const AccessoryFormDialog = ({
  open,
  onClose,
  accessory,
  pcId,
  onSuccess,
}: AccessoryFormDialogProps) => {
  const [selectedPreset, setSelectedPreset] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const { user } = useAuth();
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<AccessoryFormData>({
    mode: 'onChange',
    // zodResolver typing can be strict with react-hook-form generics in some TS setups;
    // cast to any to avoid a type incompatibility error while the runtime schema is correct.
    resolver: zodResolver(accessorySchema) as any,
    defaultValues: {
      type: accessory?.type || 'cable',
      name: accessory?.name || '',
      quantity: accessory?.quantity || 1,
      serialNumber: accessory?.serialNumber || '',
      status: accessory?.status || (pcId ? 'active' : 'spare'),
      specs: accessory?.specs || {},
      purchaseDate: accessory?.purchaseDate ? new Date(accessory.purchaseDate) : undefined,
      installDate: accessory?.installDate ? new Date(accessory.installDate) : undefined,
      warrantyUntil: accessory?.warrantyUntil ? new Date(accessory.warrantyUntil) : undefined,
      price: accessory?.price,
      vendor: accessory?.vendor || '',
      notes: accessory?.notes || '',
      pcId: accessory?.pcId || pcId,
    },
  });

  const accessoryType = watch('type');

  // Reiniciem el formulari quan s'obre el diàleg
  useEffect(() => {
    if (open) {
      reset({
        type: accessory?.type || 'cable',
        name: accessory?.name || '',
        quantity: accessory?.quantity || 1,
        serialNumber: accessory?.serialNumber || '',
        status: accessory?.status || (pcId ? 'active' : 'spare'),
        specs: accessory?.specs || {},
        purchaseDate: accessory?.purchaseDate ? new Date(accessory.purchaseDate) : undefined,
        installDate: accessory?.installDate ? new Date(accessory.installDate) : undefined,
        warrantyUntil: accessory?.warrantyUntil ? new Date(accessory.warrantyUntil) : undefined,
        price: accessory?.price,
        vendor: accessory?.vendor || '',
        notes: accessory?.notes || '',
        pcId: accessory?.pcId || pcId,
      });
      setSelectedPreset('');
    }
  }, [open, accessory, pcId, reset]);

  const presets: { key: string; label: string; data: Partial<AccessoryFormData> }[] = [
    {
      key: 'hdmi_cable',
      label: 'Cable HDMI (1.8m)',
      data: {
        type: 'cable' as const,
        name: 'Cable HDMI 1.8m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1.8m', standard: 'HDMI 2.0' },
        price: 5.99,
      },
    },
    {
      key: 'vga_cable',
      label: 'Cable VGA (1.8m)',
      data: {
        type: 'cable' as const,
        name: 'Cable VGA 1.8m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1.8m', standard: 'VGA' },
        price: 4.99,
      },
    },
    {
      key: 'displayport_cable',
      label: 'Cable DisplayPort (1.8m)',
      data: {
        type: 'cable' as const,
        name: 'Cable DisplayPort 1.8m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1.8m', standard: 'DisplayPort 1.4' },
        price: 7.99,
      },
    },
    {
      key: 'mini_displayport_cable',
      label: 'Cable Mini DisplayPort (1.8m)',
      data: {
        type: 'cable' as const,
        name: 'Cable Mini DisplayPort 1.8m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1.8m', standard: 'Mini DP 1.2' },
        price: 8.99,
      },
    },
    {
      key: 'ethernet_cable',
      label: 'Cable Ethernet CAT6 (2m)',
      data: {
        type: 'cable' as const,
        name: 'Cable Ethernet CAT6 2m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '2m', standard: 'CAT6', speed: '1Gbps' },
        price: 3.99,
      },
    },
    {
      key: 'usb_c_cable',
      label: 'Cable USB-C a USB-C (1m)',
      data: {
        type: 'cable' as const,
        name: 'Cable USB-C a USB-C 1m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1m', standard: 'USB 3.2', power: '100W' },
        price: 8.99,
      },
    },
    {
      key: 'usb_a_to_c_cable',
      label: 'Cable USB-A a USB-C (1m)',
      data: {
        type: 'cable' as const,
        name: 'Cable USB-A a USB-C 1m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1m', standard: 'USB 3.0' },
        price: 5.99,
      },
    },
    {
      key: 'power_cable',
      label: 'Cable d\'Alimentació (1.5m)',
      data: {
        type: 'cable' as const,
        name: 'Cable d\'Alimentació 1.5m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1.5m', voltage: '230V', connector: 'Schuko' },
        price: 4.50,
      },
    },
    {
      key: 'audio_jack',
      label: 'Cable Àudio Jack 3.5mm (1m)',
      data: {
        type: 'cable' as const,
        name: 'Cable Àudio Jack 3.5mm 1m',
        quantity: 1,
        status: 'spare' as const,
        specs: { length: '1m', connector: '3.5mm estèreo' },
        price: 2.99,
      },
    },
    {
      key: 'vga_hdmi_converter',
      label: 'Convertidor VGA → HDMI',
      data: {
        type: 'converter' as const,
        name: 'Convertidor VGA a HDMI',
        quantity: 1,
        status: 'spare' as const,
        specs: { input: 'VGA', output: 'HDMI' },
        price: 12.5,
      },
    },
    {
      key: 'hdmi_vga_adapter',
      label: 'Adaptador HDMI → VGA',
      data: {
        type: 'adapter' as const,
        name: 'Adaptador HDMI a VGA',
        quantity: 1,
        status: 'spare' as const,
        specs: { input: 'HDMI', output: 'VGA' },
        price: 9.99,
      },
    },
    {
      key: 'usb_c_hdmi_adapter',
      label: 'Adaptador USB-C → HDMI',
      data: {
        type: 'adapter' as const,
        name: 'Adaptador USB-C a HDMI',
        quantity: 1,
        status: 'spare' as const,
        specs: { input: 'USB-C', output: 'HDMI', resolution: '4K@60Hz' },
        price: 15.99,
      },
    },
    {
      key: 'usb_c_charger',
      label: 'Carregador USB-C 65W',
      data: {
        type: 'charger' as const,
        name: 'Carregador USB-C 65W',
        quantity: 1,
        status: 'spare' as const,
        specs: { power: '65W', connector: 'USB-C' },
        price: 19.99,
      },
    },
    {
      key: 'usb_ethernet_adapter',
      label: 'Adaptador USB → Ethernet',
      data: {
        type: 'adapter' as const,
        name: 'Adaptador USB a Ethernet',
        quantity: 1,
        status: 'spare' as const,
        specs: { speed: '1Gbps' },
        price: 9.5,
      },
    },
  ];

  // Campos específicos según el tipo de accesorio
  const getSpecificFields = () => {
    switch (accessoryType) {
      case 'cable':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.length"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Longitud"
                  fullWidth
                  placeholder="Ex. 1.8m"
                />
              )}
            />
            <Controller
              name="specs.standard"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Estándar"
                  fullWidth
                  placeholder="Ex. HDMI 2.0, USB 3.0"
                />
              )}
            />
          </Box>
        );
      case 'converter':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.input"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Entrada"
                  fullWidth
                  placeholder="Ex. VGA, HDMI"
                />
              )}
            />
            <Controller
              name="specs.output"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Salida"
                  fullWidth
                  placeholder="Ex. HDMI, DisplayPort"
                />
              )}
            />
          </Box>
        );
      case 'charger':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.power"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Potencia"
                  fullWidth
                  placeholder="Ex. 65W"
                />
              )}
            />
            <Controller
              name="specs.connector"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Conector"
                  fullWidth
                  placeholder="Ex. USB-C, DC"
                />
              )}
            />
          </Box>
        );
      case 'adapter':
        return (
          <Controller
            name="specs.speed"
            control={control}
            defaultValue=""
            render={({ field }) => (
              <TextField
                {...field}
                label="Velocidad"
                fullWidth
                placeholder="Ex. 1Gbps"
              />
            )}
          />
        );
      default:
        return null;
    }
  };

  useEffect(() => {
    if (accessory) {
      reset({
        type: accessory.type,
        name: accessory.name,
        quantity: accessory.quantity || 1,
        serialNumber: accessory.serialNumber || '',
        status: accessory.status,
        specs: accessory.specs || {},
        purchaseDate: accessory.purchaseDate ? new Date(accessory.purchaseDate) : undefined,
        installDate: accessory.installDate ? new Date(accessory.installDate) : undefined,
        warrantyUntil: accessory.warrantyUntil ? new Date(accessory.warrantyUntil) : undefined,
        price: accessory.price,
        vendor: accessory.vendor || '',
        notes: accessory.notes || '',
        pcId: accessory.pcId,
      });
    }
  }, [accessory, reset]);

  const onSubmit = async (data: AccessoryFormData) => {
    console.log('onSubmit llamado con:', data);
    console.log('Errors del formulari:', errors);
    
    if (!user) {
      setNotification({ type: 'error', message: 'Usuari no autenticado' });
      return;
    }

    try {
      setIsSubmitting(true);
      
      console.log('Guardando accesorio:', data);
      
      // Neteja les dades abans de desar
      // Preparar los datos para enviar a Firestore
      const cleanedData: Omit<Accessory, 'id'> = {
        type: data.type,
        name: data.name,
        quantity: Math.max(1, data.quantity || 1),
        status: data.status,
        specs: Object.fromEntries(
          Object.entries(data.specs || {}).filter(([, v]) => v !== undefined && v !== '')
        ),
        serialNumber: data.serialNumber || null,
        purchaseDate: data.purchaseDate || null,
        installDate: data.installDate || null,
        warrantyUntil: data.warrantyUntil || null,
        removalDate: null,
        ...(typeof data.price === 'number' && { price: data.price }),
        ...(data.vendor && { vendor: data.vendor }),
        ...(data.notes && { notes: data.notes }),
        ...(data.pcId && { pcId: data.pcId }),
      } as Omit<Accessory, 'id'>;

      console.log('Datos limpios:', cleanedData);

      if (accessory) {
        // Actualitzar accesorio existente
        console.log('Actualizando accesorio:', accessory.id);
        await updateAccessory(accessory.id, cleanedData, user.uid, user.email || '');
        console.log('Accessori actualitzat');
        setNotification({ type: 'success', message: 'Accessori actualitzat correctament' });
      } else {
        // Crear un nou accessori
        console.log('Creant un nou accessori');
        await addAccessory(cleanedData, user.uid, user.email || '');
        console.log('Accessori creat');
        setNotification({ type: 'success', message: 'Accessori creat correctament' });
      }

      // Reiniciem el formulari
      reset();
      
      // Actualitzar la lista
      onSuccess();
      
      // Cerrar el diálogo
      onClose();
      
    } catch (error) {
      console.error("Error en desar l'accessori:", error);
      setNotification({ 
        type: 'error', 
        message: `Error en desar l'accessori: ${error instanceof Error ? error.message : 'Error desconegut'}` 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 },
      }}
    >
      <DialogTitle>{accessory ? 'Editar Accessori' : 'Nou Accessori'}</DialogTitle>

  <form onSubmit={handleSubmit(onSubmit as any)}>
        <DialogContent>
            <Stack spacing={2}>
              {/* Plantillas rápidas */}
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <FormControl sx={{ minWidth: 240 }}>
                  <InputLabel>Plantilla</InputLabel>
                  <Select
                    value={selectedPreset}
                    label="Plantilla"
                    onChange={(e) => setSelectedPreset(e.target.value)}
                  >
                    <MenuItem value="">-- Seleccionar --</MenuItem>
                    {presets.map((p) => (
                      <MenuItem key={p.key} value={p.key}>{p.label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  variant="outlined"
                  onClick={() => {
                    const p = presets.find((x) => x.key === selectedPreset);
                    if (!p) return;
                    // aplicar valores de la plantilla
                    const preset = presets.find((x) => x.key === selectedPreset);
                    if (!preset) return;
                    
                    reset({
                      type: preset.data.type!,
                      name: preset.data.name!,
                      quantity: preset.data.quantity || 1,
                      status: (pcId ? 'active' : 'spare') as AccessoryStatus,
                      specs: preset.data.specs || {},
                      serialNumber: '',
                      purchaseDate: undefined,
                      installDate: undefined,
                      warrantyUntil: undefined,
                      price: preset.data.price,
                      vendor: '',
                      notes: '',
                      pcId: pcId
                    });
                  }}
                  disabled={!selectedPreset}
                >
                  Cargar plantilla
                </Button>
              </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth error={!!errors.type}>
                    <InputLabel>Tipus</InputLabel>
                    <Select {...field} label="Tipus">
                      {accessoryTypes.map((type) => (
                        <MenuItem key={type.value} value={type.value}>
                          {type.label}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.type && (
                      <FormHelperText>{errors.type.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />

              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Nom"
                    placeholder="Ex. Convertidor VGA a HDMI"
                    error={!!errors.name}
                    helperText={errors.name?.message}
                    fullWidth
                  />
                )}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Controller
                name="quantity"
                control={control}
                render={({ field: { value, onChange, ...field } }) => (
                  <TextField
                    {...field}
                    value={value}
                    onChange={(e) => {
                      const newValue = e.target.value;
                      onChange(newValue === '' ? 1 : Math.max(1, parseInt(newValue)));
                    }}
                    label="Quantitat"
                    type="number"
                    fullWidth
                    inputProps={{ 
                      min: 1,
                      step: 1
                    }}
                  />
                )}
              />
              <Controller
                name="serialNumber"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Número de Serie"
                    fullWidth
                  />
                )}
              />

              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth error={!!errors.status}>
                    <InputLabel>Estat</InputLabel>
                    <Select {...field} label="Estat">
                      <MenuItem value="active">Activo</MenuItem>
                      <MenuItem value="spare">Repuesto</MenuItem>
                      <MenuItem value="broken">Roto</MenuItem>
                      <MenuItem value="lost">Perdido</MenuItem>
                    </Select>
                    {errors.status && (
                      <FormHelperText>{errors.status.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Box>

            {getSpecificFields()}

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Controller
                name="purchaseDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label="Fecha de Compra"
                    value={field.value || null}
                    onChange={(date) => field.onChange(date)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        error: !!errors.purchaseDate,
                        helperText: errors.purchaseDate?.message,
                      },
                    }}
                  />
                )}
              />

              <Controller
                name="warrantyUntil"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label="Garantía Hasta"
                    value={field.value || null}
                    onChange={(date) => field.onChange(date)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        error: !!errors.warrantyUntil,
                        helperText: errors.warrantyUntil?.message,
                      },
                    }}
                  />
                )}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Controller
                name="price"
                control={control}
                render={({ field: { value, onChange, ...field } }) => (
                  <TextField
                    {...field}
                    value={value ?? ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      onChange(value === '' ? null : Number(value));
                    }}
                    label="Preu (€)"
                    type="number"
                    error={!!errors.price}
                    helperText={errors.price?.message}
                    fullWidth
                    InputProps={{
                      endAdornment: '€',
                    }}
                    inputProps={{ 
                      min: 0,
                      step: 0.01,
                      lang: 'es-ES',
                    }}
                  />
                )}
              />

              <Controller
                name="vendor"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Proveïdor"
                    fullWidth
                  />
                )}
              />
            </Box>

            <Controller
              name="notes"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Notes"
                  multiline
                  rows={4}
                  fullWidth
                />
              )}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>CancelÂ·lar</Button>
          <Button variant="contained" type="submit" disabled={isSubmitting} startIcon={isSubmitting ? <CircularProgress size={20} /> : null}>
            {accessory ? 'Desar canvis' : 'Crear Accessori'}
          </Button>
        </DialogActions>
      </form>
      
      <Snackbar 
        open={!!notification} 
        autoHideDuration={4000} 
        onClose={() => setNotification(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={notification?.type ?? 'success'} onClose={() => setNotification(null)}>
          {notification?.message}
        </Alert>
      </Snackbar>
    </Dialog>
  );
};




