import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  CircularProgress,
  Box,
} from '@mui/material';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../../app/firebase';
import { useAuth } from './useAuth';
import { logAction } from '../../services/logs';

// Schema de validación
const inviteSchema = z.object({
  email: z
    .string()
    .min(1, 'El correu electrònic és obligatori')
    .email('Correu electrònic no vàlid')
    .regex(/@inslaferreria\.cat$/, 'Ha de ser un correu de inslaferreria.cat'),
  role: z.string().min(1, 'El rol és obligatori'),
});

type InviteFormData = z.infer<typeof inviteSchema>;

interface InviteUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const InviteUserDialog = ({ open, onClose, onSuccess }: InviteUserDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, isAdmin, isTeacher } = useAuth();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: '',
      role: isAdmin ? 'admin' : isTeacher ? 'intern' : 'student',
    },
  });

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      reset({
        email: '',
        role: isAdmin ? 'admin' : isTeacher ? 'intern' : 'student'
      });
    }
  }, [open, reset, isAdmin, isTeacher]);

  const onSubmit = async (data: InviteFormData) => {
    if (!user) return;
    
    try {
      setIsSubmitting(true);

      // Añadir a allowed_users
      await addDoc(collection(db, 'allowed_users'), {
        email: data.email.toLowerCase(),
        role: data.role,
        createdAt: new Date(),
        createdBy: user.uid,
        linked_uid: null // se establecerá cuando el usuari se autentique
      });

      // Registrar la acción
      await logAction(
        { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
        'USER_INVITE',
        `Va convidar l'usuari ${data.email} amb rol ${data.role}`
      );

      onSuccess?.();
      onClose();
      reset();
    } catch (error) {
      console.error('Error en convidar usuari:', error);
      alert('Hi ha hagut un error en convidar l\'usuari');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle>Convidar Usuari</DialogTitle>
      
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          <Box sx={{ display: 'grid', gap: 2 }}>
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Correu electrònic"
                  error={!!errors.email}
                  helperText={errors.email?.message}
                  fullWidth
                />
              )}
            />

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <FormControl error={!!errors.role} fullWidth>
                  <InputLabel id="role-label">Rol</InputLabel>
                  <Select
                    {...field}
                    labelId="role-label"
                    label="Rol"
                    MenuProps={{
                      anchorOrigin: {
                        vertical: 'bottom',
                        horizontal: 'left',
                      },
                      transformOrigin: {
                        vertical: 'top',
                        horizontal: 'left',
                      },
                    }}
                  >
                    {isAdmin && (
                      <MenuItem value="admin">Administrador</MenuItem>
                    )}
                    {isAdmin && (
                      <MenuItem value="teacher">Professor</MenuItem>
                    )}
                    {(isAdmin || isTeacher) && (
                      <MenuItem value="intern">Becari</MenuItem>
                    )}
                    <MenuItem value="student">Estudiant</MenuItem>
                  </Select>
                  {errors.role && (
                    <FormHelperText>{errors.role.message}</FormHelperText>
                  )}
                </FormControl>
              )}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose}>
            Cancel·lar
          </Button>
          <Button
            variant="contained"
            type="submit"
            disabled={isSubmitting}
            startIcon={isSubmitting ? <CircularProgress size={20} /> : null}
          >
            Convidar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};