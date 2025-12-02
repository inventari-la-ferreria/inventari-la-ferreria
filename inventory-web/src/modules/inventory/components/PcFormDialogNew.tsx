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
  IconButton,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { addDoc, collection, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useAuth } from '../../auth/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { useQrGenerator } from '../../qr/useQrGenerator';
import type { Pc, PcStatus } from '../../../shared/types';
import { logAction } from '../../../services/logs';
import { getNextPcTag } from '../../../services/pcs';

const pcSchema = z.object({
  tag: z.string().min(1, 'El tag és obligatori'),
  status: z.enum(['ok', 'maintenance', 'down', 'retired'] as const),
  location: z.string().min(1, 'La ubicació és obligatòria'),
  saceNumber: z.string().optional(),
  specs: z.object({
    cpu: z.string().min(1, 'CPU és obligatori'),
    ram: z.string().min(1, 'RAM és obligatòria'),
    storage: z.string().min(1, 'Emmagatzematge és obligatori'),
    gpu: z.string().optional(),
    os: z.string().min(1, 'Sistema operatiu és obligatori'),
    model: z.string().min(1, 'Model és obligatori'),
  }),
  network: z.object({
    ipAddress: z.string().optional(),
    macAddress: z.string().optional(),
    hostname: z.string().optional(),
  }).optional(),
});

type PcFormData = z.infer<typeof pcSchema>;

interface PcFormDialogProps {
  open: boolean;
  onClose: () => void;
  pc?: Pc;
  onSuccess: () => void;
}

const STATUSES: { value: PcStatus; label: string }[] = [
  { value: 'ok', label: 'Correcte' },
  { value: 'maintenance', label: 'Manteniment' },
  { value: 'down', label: 'Avariat' },
  { value: 'retired', label: 'Retirat' },
];

export const PcFormDialog = ({ open, onClose, pc, onSuccess }: PcFormDialogProps) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [loadingTag, setLoadingTag] = useState(false);
  const queryClient = useQueryClient();
  const { generateAndUploadQr } = useQrGenerator();

  const { control, handleSubmit, reset, setValue, formState: { errors } } = useForm<PcFormData>({
    resolver: zodResolver(pcSchema),
    defaultValues: pc
      ? {
          tag: pc.tag || '',
          status: pc.status || 'ok',
          location: pc.location || '',
          saceNumber: (pc as any).saceNumber || '',
          specs: {
            cpu: (pc as any).specs?.cpu || (pc as any).cpu || '',
            ram: (pc as any).specs?.ram || (pc as any).ram || '',
            storage: (pc as any).specs?.storage || (pc as any).storage || '',
            gpu: (pc as any).specs?.gpu || (pc as any).gpu || '',
            os: (pc as any).specs?.os || (pc as any).os || '',
            model: (pc as any).specs?.model || (pc as any).model || (pc as any).brand_model || '',
          },
          network: {
            ipAddress: (pc as any).network?.ipAddress || '',
            macAddress: (pc as any).network?.macAddress || '',
            hostname: (pc as any).network?.hostname || '',
          },
        }
      : {
          tag: '',
          status: 'ok',
          location: '',
          saceNumber: '',
          specs: { cpu: '', ram: '', storage: '', gpu: '', os: '', model: '' },
          network: { ipAddress: '', macAddress: '', hostname: '' },
        },
  });

  // Generar TAG automáticamente al abrir el diálogo para nuevo PC
  useEffect(() => {
    const generateTag = async () => {
      if (open && !pc) {
        setLoadingTag(true);
        try {
          const nextTag = await getNextPcTag();
          setValue('tag', nextTag);
        } catch (error) {
          console.error('Error generant TAG automàtic:', error);
        } finally {
          setLoadingTag(false);
        }
      }
    };
    generateTag();
  }, [open, pc, setValue]);

  useEffect(() => {
    if (open && pc) {
      reset({
        tag: pc.tag || '',
        status: pc.status || 'ok',
        location: pc.location || '',
        saceNumber: (pc as any).saceNumber || '',
        specs: {
          cpu: (pc as any).specs?.cpu || (pc as any).cpu || '',
          ram: (pc as any).specs?.ram || (pc as any).ram || '',
          storage: (pc as any).specs?.storage || (pc as any).storage || '',
          gpu: (pc as any).specs?.gpu || (pc as any).gpu || '',
          os: (pc as any).specs?.os || (pc as any).os || '',
          model: (pc as any).specs?.model || (pc as any).model || (pc as any).brand_model || '',
        },
        network: {
          ipAddress: (pc as any).network?.ipAddress || '',
          macAddress: (pc as any).network?.macAddress || '',
          hostname: (pc as any).network?.hostname || '',
        },
      });
    }
  }, [open, pc, reset]);

  const onSubmit = async (data: PcFormData) => {
    if (!user) return;

    try {
      setLoading(true);

      const pcData = {
        tag: data.tag,
        status: data.status,
        location: data.location,
        saceNumber: data.saceNumber || null,
        specs: data.specs,
        network: data.network || {},
        updatedAt: Timestamp.now(),
      };

      if (pc) {
        // Actualizar PC existente
        const pcRef = doc(db, 'pcs', pc.id);

        // Capturar estados ANTES de actualizar (normalizados en minúsculas)
        const fromStatus = (pc.status || '').toLowerCase();
        const toStatus = (data.status || '').toLowerCase();

        await updateDoc(pcRef, pcData);

        // Generar mensaje de log con detalles de cambio de estado
        let logMessage = `PC "${data.tag}" actualitzat`;
        let additionalData: any | undefined;
        if (fromStatus !== toStatus) {
          logMessage = `PC "${data.tag}": ${fromStatus} → ${toStatus}`;
          additionalData = { statusFrom: fromStatus, statusTo: toStatus };
        }

        await logAction(
          { uid: user.uid, email: user.email || '', displayName: user.displayName || '' },
          'PC_EDIT',
          logMessage,
          pc.id,
          data.tag,
          additionalData
        );
      } else {
        // Crear nuevo PC
        const newPcData = {
          ...pcData,
          createdAt: Timestamp.now(),
          createdBy: user.uid,
        };

        const docRef = await addDoc(collection(db, 'pcs'), newPcData);

        // Generar QR
        try {
          await generateAndUploadQr(docRef.id, data.tag);
        } catch (qrError) {
          console.error('Error generant QR:', qrError);
        }

        await logAction(
          { uid: user.uid, email: user.email || '', displayName: user.displayName || '' },
          'PC_CREATE',
          `PC "${data.tag}" creat`,
          docRef.id,
          data.tag
        );
      }

  // Refrescar caches relevantes
  queryClient.invalidateQueries({ queryKey: ['pcs'] });
  queryClient.invalidateQueries({ queryKey: ['stats'] });
  queryClient.invalidateQueries({ queryKey: ['latest-actions'] });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error guardant PC:', error);
      alert('Error en guardar el PC');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">
            {pc ? 'Editar PC' : 'Nou PC'}
          </Typography>
          <IconButton onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={3}>
            {/* Informació General */}
            <Box>
              <Typography variant="subtitle1" gutterBottom fontWeight="bold">
                Informació General
              </Typography>
              <Stack spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="tag"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Tag / Identificador"
                        fullWidth
                        error={!!errors.tag}
                        helperText={errors.tag?.message || (!pc ? 'Generat automàticament' : '')}
                        InputProps={{
                          readOnly: !pc,
                          endAdornment: loadingTag ? <CircularProgress size={20} /> : null,
                        }}
                        disabled={loadingTag}
                      />
                    )}
                  />
                  <Controller
                    name="saceNumber"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="ID SACE"
                        fullWidth
                        error={!!errors.saceNumber}
                        helperText={errors.saceNumber?.message}
                      />
                    )}
                  />
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="location"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Ubicació / Aula"
                        fullWidth
                        error={!!errors.location}
                        helperText={errors.location?.message}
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
                        helperText={errors.status?.message}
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

            {/* Especificacions PC */}
            <Box>
              <Typography variant="subtitle1" gutterBottom fontWeight="bold">
                Especificacions PC
              </Typography>
              <Stack spacing={2}>
                <Controller
                  name="specs.model"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Marca / Model"
                      fullWidth
                      error={!!errors.specs?.model}
                      helperText={errors.specs?.model?.message}
                    />
                  )}
                />

                <Controller
                  name="specs.cpu"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Processador"
                      fullWidth
                      error={!!errors.specs?.cpu}
                      helperText={errors.specs?.cpu?.message}
                      placeholder="Intel Core i5-10400, AMD Ryzen 5 3600..."
                    />
                  )}
                />

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="specs.ram"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="RAM"
                        fullWidth
                        error={!!errors.specs?.ram}
                        helperText={errors.specs?.ram?.message}
                        placeholder="16 GB DDR4"
                      />
                    )}
                  />
                  <Controller
                    name="specs.gpu"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="GPU (opcional)"
                        fullWidth
                        placeholder="NVIDIA GTX 1660, Intel UHD..."
                      />
                    )}
                  />
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="specs.storage"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Emmagatzematge"
                        fullWidth
                        error={!!errors.specs?.storage}
                        helperText={errors.specs?.storage?.message}
                        placeholder="512 GB SSD, 1 TB HDD..."
                      />
                    )}
                  />
                  <Controller
                    name="specs.os"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Sistema Operatiu"
                        fullWidth
                        error={!!errors.specs?.os}
                        helperText={errors.specs?.os?.message}
                        placeholder="Windows 11, Ubuntu 22.04..."
                      />
                    )}
                  />
                </Stack>
              </Stack>
            </Box>

            <Divider />

            {/* Configuració de Xarxa */}
            <Box>
              <Typography variant="subtitle1" gutterBottom fontWeight="bold">
                Configuració de Xarxa
              </Typography>
              <Stack spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="network.ipAddress"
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
                    name="network.macAddress"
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

                <Controller
                  name="network.hostname"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Nom d'Equip"
                      fullWidth
                      placeholder="PC-AULA-01"
                    />
                  )}
                />
              </Stack>
            </Box>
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
};
