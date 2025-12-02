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
import { checkDuplicatePC, getNextPcTag } from '../../../services/pcs';
import { listClassrooms } from '../../../services/classrooms';
import type { Classroom } from '../../../types/classroom';
import { collection as firestoreCollection, query as firestoreQuery, where, getDocs } from 'firebase/firestore';

/**
 * Sincronizar PC con aula: actualizar assignedPCs en la aula correspondiente
 */
const syncPCWithClassroom = async (
  pcId: string,
  oldLocation: string,
  newLocation: string,
  userId: string
) => {
  if (oldLocation === newLocation) return;

  try {
    const classroomsRef = firestoreCollection(db, 'classrooms');

    // Remover de aula anterior si existe
    if (oldLocation) {
      const oldQuery = firestoreQuery(classroomsRef, where('name', '==', oldLocation));
      const oldSnapshot = await getDocs(oldQuery);
      
      for (const classroomDoc of oldSnapshot.docs) {
        const assignedPCs = classroomDoc.data().assignedPCs || [];
        if (assignedPCs.includes(pcId)) {
          await updateDoc(doc(db, 'classrooms', classroomDoc.id), {
            assignedPCs: assignedPCs.filter((id: string) => id !== pcId),
            updatedAt: Timestamp.now(),
            updatedBy: userId,
          });
        }
      }
    }

    // Agregar a nueva aula si existe
    if (newLocation) {
      const newQuery = firestoreQuery(classroomsRef, where('name', '==', newLocation));
      const newSnapshot = await getDocs(newQuery);
      
      for (const classroomDoc of newSnapshot.docs) {
        const assignedPCs = classroomDoc.data().assignedPCs || [];
        if (!assignedPCs.includes(pcId)) {
          await updateDoc(doc(db, 'classrooms', classroomDoc.id), {
            assignedPCs: [...assignedPCs, pcId],
            updatedAt: Timestamp.now(),
            updatedBy: userId,
          });
        }
      }
    }
  } catch (error) {
    console.error('Error sincronitzant PC amb aula:', error);
    // No lanzar error para no bloquear el guardado del PC
  }
};

const pcSchema = z.object({
  tag: z.string().min(1, 'El tag és obligatori'),
  status: z.enum(['ok', 'maintenance', 'down', 'retired'] as const),
  location: z.string().min(1, 'La ubicació és obligatòria'),
  saceNumber: z.string().optional(),
  specs: z.object({
    cpu: z.string().min(1, 'CPU és obligatori'),
    ramCapacity: z.string().min(1, 'Capacitat RAM és obligatòria'),
    ramType: z.string().min(1, 'Tipus de RAM és obligatori'),
    storageCapacity: z.string().min(1, 'Capacitat emmagatzematge és obligatòria'),
    storageType: z.string().min(1, 'Tipus d\'emmagatzematge és obligatori'),
    gpu: z.string().optional(),
    psu: z.string().optional(),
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

const RAM_TYPES = ['DDR3', 'DDR4', 'DDR5'];
const STORAGE_TYPES = ['HDD', 'SSD', 'NVMe', 'M.2 SSD', 'SATA SSD'];

export const PcFormDialog = ({ open, onClose, pc, onSuccess }: PcFormDialogProps) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [loadingTag, setLoadingTag] = useState(false);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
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
            ramCapacity: String((pc as any).specs?.ramCapacity || (pc as any).ram_gb || ''),
            ramType: (pc as any).specs?.ramType || (pc as any).ram_type || 'DDR4',
            storageCapacity: String((pc as any).specs?.storageCapacity || (pc as any).storage_capacity_gb || ''),
            storageType: (pc as any).specs?.storageType || (pc as any).storage_type || 'SSD',
            gpu: (pc as any).specs?.gpu || (pc as any).gpu || '',
            psu: (pc as any).specs?.psu || '',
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
          specs: { cpu: '', ramCapacity: '', ramType: 'DDR4', storageCapacity: '', storageType: 'SSD', gpu: '', psu: '', os: '', model: '' },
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
    if (open) {
      setDuplicateError(null);
      // Cargar aulas
      listClassrooms().then(setClassrooms).catch(console.error);
      if (pc) {
        reset({
        tag: pc.tag || '',
        status: pc.status || 'ok',
        location: pc.location || '',
        saceNumber: (pc as any).saceNumber || '',
        specs: {
          cpu: (pc as any).specs?.cpu || (pc as any).cpu || '',
          ramCapacity: String((pc as any).specs?.ramCapacity || (pc as any).ram_gb || ''),
          ramType: (pc as any).specs?.ramType || (pc as any).ram_type || 'DDR4',
          storageCapacity: String((pc as any).specs?.storageCapacity || (pc as any).storage_capacity_gb || ''),
          storageType: (pc as any).specs?.storageType || (pc as any).storage_type || 'SSD',
          gpu: (pc as any).specs?.gpu || (pc as any).gpu || '',
          psu: (pc as any).specs?.psu || '',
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
    }
  }, [open, pc, reset]);

  const onSubmit = async (data: PcFormData) => {
    if (!user) return;

    try {
      setLoading(true);
      setDuplicateError(null);

      // Verificar duplicados antes de guardar
      const duplicateCheck = await checkDuplicatePC(
        data.tag,
        data.saceNumber,
        pc?.id // Excluir el PC actual si estamos editando
      );

      if (duplicateCheck.isDuplicate) {
        const fieldName = duplicateCheck.duplicateField === 'identifier' ? 'identificador' : 'número SACE';
        const existingTag = duplicateCheck.existingPc?.tag || 'desconegut';
        setDuplicateError(`Ja existeix un PC amb aquest ${fieldName}: ${existingTag}`);
        setLoading(false);
        return;
      }

      // Convertir los datos del formulario al formato de la BD
      const pcData = {
        tag: data.tag,
        status: data.status,
        location: data.location,
        owner: '',
        saceNumber: data.saceNumber || null,
        cpu: data.specs.cpu,
        gpu: data.specs.gpu || '',
        ram_gb: Number(data.specs.ramCapacity),
        ram_type: data.specs.ramType,
        storage_capacity_gb: Number(data.specs.storageCapacity),
        storage_type: data.specs.storageType,
        brand_model: data.specs.model,
        specs: data.specs, // Guardar también en specs para compatibilidad
        network: data.network || {},
        updatedAt: Timestamp.now(),
      };

      if (pc) {
        // Actualizar PC existente
        const pcRef = doc(db, 'pcs', pc.id);

        // Capturar estados ANTES de actualizar (evita invertir flecha por re-render)
        const fromStatus = (pc.status || '').toLowerCase();
        const toStatus = (data.status || '').toLowerCase();

        await updateDoc(pcRef, pcData);

        // Sincronizar con aula si cambió la ubicación
        await syncPCWithClassroom(pc.id, pc.location || '', data.location || '', user.uid);

        // Mensaje de log con detalle del cambio de estado si aplica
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

        // Sincronizar con aula si se asignó ubicación
        if (data.location) {
          await syncPCWithClassroom(docRef.id, '', data.location, user.uid);
        }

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

  // Refrescar caches relevantes para que los gráficos y listas se actualicen al instante
  queryClient.invalidateQueries({ queryKey: ['pcs'] });
  queryClient.invalidateQueries({ queryKey: ['stats'] });
  queryClient.invalidateQueries({ queryKey: ['latest-actions'] });
  queryClient.invalidateQueries({ queryKey: ['classrooms'] });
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
            {duplicateError && (
              <Box
                sx={{
                  p: 2,
                  borderRadius: 1,
                  bgcolor: 'error.light',
                  color: 'error.contrastText',
                  border: '1px solid',
                  borderColor: 'error.main',
                }}
              >
                <Typography variant="body2" fontWeight="bold">
                  ⚠️ Error: {duplicateError}
                </Typography>
              </Box>
            )}
            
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
                        select
                        label="Ubicació / Aula"
                        fullWidth
                        error={!!errors.location}
                        helperText={errors.location?.message || 'Selecciona una aula o escriu una ubicació personalitzada'}
                      >
                        <MenuItem value="">
                          <em>Sense assignar</em>
                        </MenuItem>
                        {classrooms.map((classroom) => (
                          <MenuItem key={classroom.id} value={classroom.name}>
                            {classroom.name} (Edifici {classroom.building}, Pis {classroom.floor})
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
                    name="specs.ramCapacity"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Capacitat RAM (GB)"
                        fullWidth
                        type="number"
                        error={!!errors.specs?.ramCapacity}
                        helperText={errors.specs?.ramCapacity?.message}
                        placeholder="8, 16, 32..."
                      />
                    )}
                  />
                  <Controller
                    name="specs.ramType"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        select
                        label="Tipus de RAM"
                        fullWidth
                        error={!!errors.specs?.ramType}
                        helperText={errors.specs?.ramType?.message}
                      >
                        {RAM_TYPES.map((type) => (
                          <MenuItem key={type} value={type}>
                            {type}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Stack>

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

                <Controller
                  name="specs.psu"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Font d'Alimentació (opcional)"
                      fullWidth
                      placeholder="500W, 650W 80+ Bronze..."
                    />
                  )}
                />

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    name="specs.storageCapacity"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Capacitat Emmagatzematge (GB)"
                        fullWidth
                        type="number"
                        error={!!errors.specs?.storageCapacity}
                        helperText={errors.specs?.storageCapacity?.message}
                        placeholder="256, 512, 1024..."
                      />
                    )}
                  />
                  <Controller
                    name="specs.storageType"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        select
                        label="Tipus d'Emmagatzematge"
                        fullWidth
                        error={!!errors.specs?.storageType}
                        helperText={errors.specs?.storageType?.message}
                      >
                        {STORAGE_TYPES.map((type) => (
                          <MenuItem key={type} value={type}>
                            {type}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Stack>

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
