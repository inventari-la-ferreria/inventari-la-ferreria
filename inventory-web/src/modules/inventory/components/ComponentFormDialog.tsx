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
} from '@mui/material';
import { doc, collection, addDoc, setDoc } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { DatePicker } from '@mui/x-date-pickers';
import type { Component, ComponentOrAccessoryType } from '../../../shared/types';

const componentSchema = z.object({
  type: z.enum([
    'cable',
    'adapter',
    'converter',
    'charger',
    'accessory_generic',
    'cpu',
    'gpu',
    'ram',
    'storage',
    'motherboard',
    'psu',
    'case',
    'cooling',
    'peripheral',
    'other',
  ]),
  name: z.string().min(1, 'El nombre es requerido'),
  serialNumber: z.string().optional(),
  status: z.enum(['active', 'replaced', 'removed', 'spare']),
  specs: z.record(z.string(), z.string()),
  purchaseDate: z.date().nullable(),
  installDate: z.date().nullable(),
  warrantyUntil: z.date().nullable(),
  price: z.number().min(0, 'El precio debe ser mayor o igual a 0').nullable(),
  vendor: z.string().optional(),
  notes: z.string().optional(),
  pcId: z.string().optional(),
});

type ComponentFormData = z.infer<typeof componentSchema>;

interface ComponentFormDialogProps {
  open: boolean;
  onClose: () => void;
  component?: Component;
  pcId?: string;
  onSuccess: () => void;
}

const componentTypes: { value: ComponentOrAccessoryType; label: string }[] = [
  // Accesoris primer
  { value: 'cable', label: 'Cable' },
  { value: 'adapter', label: 'Adaptador' },
  { value: 'converter', label: 'Conversor' },
  { value: 'charger', label: 'Carregador' },
  { value: 'accessory_generic', label: 'Accessori (genèric)' },
  // Components tradicionals
  { value: 'cpu', label: 'Processador' },
  { value: 'gpu', label: 'Targeta Gràfica' },
  { value: 'ram', label: 'Memòria RAM' },
  { value: 'storage', label: 'Emmagatzematge' },
  { value: 'motherboard', label: 'Placa Base' },
  { value: 'psu', label: 'Font d\'Alimentació' },
  { value: 'case', label: 'Caixa/Xassís' },
  { value: 'cooling', label: 'Refrigeració' },
  { value: 'peripheral', label: 'Perifèric' },
  { value: 'other', label: 'Altre' },
];

export const ComponentFormDialog = ({
  open,
  onClose,
  component,
  pcId,
  onSuccess,
}: ComponentFormDialogProps) => {
  const [selectedPreset, setSelectedPreset] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<ComponentFormData>({
    resolver: zodResolver(componentSchema),
    defaultValues: component
      ? {
          ...component,
          type: component.type,
          name: component.name,
          serialNumber: component.serialNumber || '',
          // Normalizar status: si no es uno de los valores esperados, dejar undefined
          status: ['active', 'replaced', 'removed', 'spare'].includes(String(component.status))
            ? (component.status as ComponentFormData['status'])
            : undefined,
          specs: component.specs || {},
          purchaseDate: component.purchaseDate ? new Date(component.purchaseDate) : null,
          installDate: component.installDate ? new Date(component.installDate) : null,
          warrantyUntil: component.warrantyUntil ? new Date(component.warrantyUntil) : null,
          price: component.price || null,
          vendor: component.vendor || '',
          notes: component.notes || '',
        }
      : {
          type: 'other',
          name: '',
          status: pcId ? 'active' : 'spare',
          specs: {},
          purchaseDate: null,
          installDate: null,
          warrantyUntil: null,
          price: null,
          pcId,
          vendor: '',
          notes: '',
          serialNumber: '',
        },
  });

  const componentType = watch('type');

  const presets: { key: string; label: string; data: Partial<ComponentFormData> }[] = [
    {
      key: 'hdmi_cable',
      label: 'Cable HDMI (1.8m)',
      data: {
        type: 'cable',
        name: 'Cable HDMI 1.8m',
        status: 'spare',
        specs: { length: '1.8m', standard: 'HDMI 2.0' },
        price: 5.99,
        vendor: '',
      },
    },
    {
      key: 'vga_hdmi_converter',
      label: 'Conversor VGA → HDMI',
      data: {
        type: 'converter',
        name: 'Conversor VGA a HDMI',
        status: 'spare',
        specs: { input: 'VGA', output: 'HDMI' },
        price: 12.5,
      },
    },
    {
      key: 'usb_c_charger',
      label: 'Carregador USB-C 65W',
      data: {
        type: 'charger',
        name: 'Carregador USB-C 65W',
        status: 'spare',
        specs: { power: '65W', connector: 'USB-C' },
        price: 19.99,
      },
    },
    {
      key: 'usb_ethernet_adapter',
      label: 'Adaptador USB → Ethernet',
      data: {
        type: 'adapter',
        name: 'Adaptador USB a Ethernet',
        status: 'spare',
        specs: { speed: '1Gbps' },
        price: 9.5,
      },
    },
  ];

  // Camps específics segons el tipus de component
  const getSpecificFields = () => {
    switch (componentType) {
      case 'cpu':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.cores"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Nuclis"
                  fullWidth
                />
              )}
            />
            <Controller
              name="specs.frequency"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Freqüència"
                  fullWidth
                />
              )}
            />
          </Box>
        );
      case 'ram':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.capacity"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Capacitat (GB)"
                  fullWidth
                />
              )}
            />
            <Controller
              name="specs.type"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Tipus (DDR4, DDR5, etc.)"
                  fullWidth
                />
              )}
            />
          </Box>
        );
      case 'storage':
        return (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Controller
              name="specs.capacity"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Capacitat (GB)"
                  fullWidth
                />
              )}
            />
            <Controller
              name="specs.type"
              control={control}
              defaultValue=""
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Tipus (SSD, HDD, etc.)"
                  fullWidth
                />
              )}
            />
          </Box>
        );
      default:
        return null;
    }
  };

  useEffect(() => {
    if (component) {
      reset({
        ...component,
        type: component.type,
        name: component.name,
        serialNumber: component.serialNumber || '',
        status: ['active', 'replaced', 'removed', 'spare'].includes(String(component.status))
          ? (component.status as ComponentFormData['status'])
          : undefined,
        specs: component.specs || {},
        purchaseDate: component.purchaseDate ? new Date(component.purchaseDate) : null,
        installDate: component.installDate ? new Date(component.installDate) : null,
        warrantyUntil: component.warrantyUntil ? new Date(component.warrantyUntil) : null,
        price: component.price || null,
        vendor: component.vendor || '',
        notes: component.notes || '',
      });
    }
  }, [component, reset]);

  const onSubmit = async (data: ComponentFormData) => {
    try {
      setIsSubmitting(true);
      
      // Limpiar datos antes de Desar
      const cleanedData = {
        ...data,
        pcId: data.pcId || null,  // Convertir undefined a null
        specs: Object.fromEntries(
    Object.entries(data.specs).filter(([, v]) => v !== undefined && v !== '')
        )
      };

      if (component) {
        // Actualitzar componente existente
        await setDoc(doc(db, 'components', component.id), {
          ...cleanedData,
          updatedAt: new Date(),
        }, { merge: true });

      } else {
        // Crear nuevo componente
        console.log('Guardando componente:', cleanedData); // Para debug
        await addDoc(collection(db, 'components'), {
          ...cleanedData,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      onSuccess();
      onClose();
      reset();
    } catch (error) {
      console.error('Error al Desar componente:', error);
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
      <DialogTitle>{component ? 'Editar Accessori' : 'Nou Accessori'}</DialogTitle>

      <form onSubmit={handleSubmit(onSubmit)}>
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
                    reset({
                      ...p.data,
                      purchaseDate: null,
                      installDate: null,
                      warrantyUntil: null,
                      pcId: pcId || undefined,
                      serialNumber: '',
                      notes: '',
                    } as ComponentFormData);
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
                    <InputLabel>Tipo</InputLabel>
                    <Select {...field} label="Tipo">
                      {componentTypes.map((type) => (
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
                    placeholder="Ej. Conversor VGA a HDMI"
                    error={!!errors.name}
                    helperText={errors.name?.message}
                    fullWidth
                  />
                )}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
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
                    <InputLabel>Estado</InputLabel>
                    <Select {...field} label="Estado">
                      <MenuItem value="active">Activo</MenuItem>
                      <MenuItem value="spare">Repuesto</MenuItem>
                      <MenuItem value="replaced">Reemplazado</MenuItem>
                      <MenuItem value="removed">Removido</MenuItem>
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
                    label="Data de Compra"
                    value={field.value}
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
                    value={field.value}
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
                    label="Precio (€)"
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
                    label="Proveedor"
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
                  label="Notas"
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
            {component ? 'Desar Canvis' : 'Crear Accessori'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};