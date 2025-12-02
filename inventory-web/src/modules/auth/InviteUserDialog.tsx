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
import { sendMail } from '../../lib/sendMail';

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
  const { user, isAdmin } = useAuth();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: '',
      role: isAdmin ? 'admin' : 'consultant',
    },
  });

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      reset({
        email: '',
        role: isAdmin ? 'admin' : 'consultant'
      });
    }
  }, [open, reset, isAdmin]);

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

      // Enviar correo de invitación
      const roleNames: Record<string, string> = {
        admin: 'Administrador',
        operator: 'Operador',
        consultant: 'Consultant'
      };

      try {
        await sendMail({
          to: data.email.toLowerCase(),
          subject: '🎉 Has estat convidat al Sistema d\'Inventari INS La Ferreria',
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>
                body {
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                  line-height: 1.6;
                  color: #333;
                  margin: 0;
                  padding: 0;
                  background-color: #f5f5f5;
                }
                .container {
                  max-width: 600px;
                  margin: 0 auto;
                  background-color: #ffffff;
                }
                .header {
                  background: linear-gradient(135deg, #1976d2 0%, #1565c0 100%);
                  color: white;
                  padding: 40px 20px;
                  text-align: center;
                }
                .logo {
                  max-width: 120px;
                  height: auto;
                  margin-bottom: 20px;
                  filter: brightness(0) invert(1);
                }
                .header h1 {
                  margin: 0;
                  font-size: 28px;
                  font-weight: 600;
                }
                .content {
                  padding: 40px 30px;
                }
                .content h2 {
                  color: #1976d2;
                  font-size: 24px;
                  margin-top: 0;
                }
                .info-box {
                  background-color: #f8f9fa;
                  border-left: 4px solid #1976d2;
                  padding: 20px;
                  margin: 25px 0;
                  border-radius: 4px;
                }
                .info-box p {
                  margin: 8px 0;
                }
                .info-box strong {
                  color: #1976d2;
                }
                .button {
                  display: inline-block;
                  padding: 14px 32px;
                  background: linear-gradient(135deg, #1976d2 0%, #1565c0 100%);
                  color: white !important;
                  text-decoration: none;
                  border-radius: 6px;
                  font-weight: 600;
                  margin: 25px 0;
                  box-shadow: 0 4px 6px rgba(25, 118, 210, 0.3);
                  transition: all 0.3s ease;
                }
                .button:hover {
                  box-shadow: 0 6px 12px rgba(25, 118, 210, 0.4);
                  transform: translateY(-2px);
                }
                .footer {
                  background-color: #f8f9fa;
                  padding: 30px;
                  text-align: center;
                  color: #666;
                  font-size: 14px;
                  border-top: 1px solid #e0e0e0;
                }
                .footer p {
                  margin: 5px 0;
                }
                .divider {
                  height: 1px;
                  background: linear-gradient(to right, transparent, #e0e0e0, transparent);
                  margin: 30px 0;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <img src="https://i.imgur.com/VbmOPJb.png" alt="INS La Ferreria" class="logo" />
                  <h1>🎉 Has estat convidat!</h1>
                </div>
                
                <div class="content">
                  <h2>Benvingut al Sistema d'Inventari</h2>
                  <p>Hola,</p>
                  <p>T'informem que <strong>${user.displayName || user.email}</strong> t'ha convidat a formar part del Sistema d'Inventari de l'INS La Ferreria.</p>
                  
                  <div class="info-box">
                    <p><strong>📧 Correu:</strong> ${data.email.toLowerCase()}</p>
                    <p><strong>👤 Rol assignat:</strong> ${roleNames[data.role]}</p>
                    <p><strong>📅 Data d'invitació:</strong> ${new Date().toLocaleDateString('ca-ES', { 
                      day: 'numeric', 
                      month: 'long', 
                      year: 'numeric' 
                    })}</p>
                  </div>

                  <p>Per accedir al sistema, fes clic al botó següent:</p>
                  
                  <div style="text-align: center;">
                    <a href="${import.meta.env.VITE_APP_URL ?? 'https://laferreria-inventari.web.app'}" class="button">
                      🚀 Accedir al Sistema
                    </a>
                  </div>

                  <div class="divider"></div>

                  <p style="font-size: 14px; color: #666;">
                    <strong>Nota:</strong> Utilitza el teu correu institucional (@inslaferreria.cat) per iniciar sessió.
                  </p>
                </div>

                <div class="footer">
                  <p><strong>Sistema d'Inventari</strong></p>
                  <p>INS La Ferreria</p>
                  <p style="margin-top: 15px; font-size: 12px;">
                    Aquest és un correu automàtic, si us plau no responguis a aquest missatge.
                  </p>
                </div>
              </div>
            </body>
            </html>
          `
        });
        console.log('✅ Correo de invitación enviado a', data.email);
      } catch (emailError) {
        console.error('❌ Error al enviar correo de invitación:', emailError);
        // No bloqueamos la invitación si falla el correo
      }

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
                      <MenuItem value="operator">Operador</MenuItem>
                    )}
                    {isAdmin && (
                      <MenuItem value="consultant">Consultant</MenuItem>
                    )}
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
