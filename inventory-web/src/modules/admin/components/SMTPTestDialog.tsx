import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Alert,
  Stack,
  Box,
  Divider
} from '@mui/material';
import { Email as EmailIcon } from '@mui/icons-material';
import { sendMail } from '../../../lib/sendMail';

interface SMTPTestDialogProps {
  open: boolean;
  onClose: () => void;
}

export const SMTPTestDialog = ({ open, onClose }: SMTPTestDialogProps) => {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [testEmail, setTestEmail] = useState('');

  const handleSendTest = async () => {
    if (!testEmail) {
      setError('Introdueix un correu de destinatari');
      return;
    }

    setIsSending(true);
    setError(null);
    setSuccess(null);

    try {
      await sendMail({
        to: testEmail,
        subject: '✅ Test de correu - Sistema d\'Inventari',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background-color: #1976d2; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
              .content { background-color: #f5f5f5; padding: 30px; border-radius: 0 0 5px 5px; }
              .footer { margin-top: 20px; text-align: center; color: #666; font-size: 12px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>✅ Test de Correu</h1>
              </div>
              <div class="content">
                <p>Aquest és un correu de prova del sistema d'inventari de l'IES La Ferreria.</p>
                <p>Si has rebut aquest missatge, vol dir que el sistema de correus està funcionant correctament.</p>
                <p><strong>Data:</strong> ${new Date().toLocaleString('ca-ES')}</p>
              </div>
              <div class="footer">
                <p>Sistema d'Inventari - IES La Ferreria</p>
              </div>
            </div>
          </body>
          </html>
        `
      });
      
      setSuccess(`✅ Correu enviat correctament a ${testEmail}`);
      setTestEmail('');
    } catch (err: any) {
      setError(err.message || 'Error enviant correu de prova');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <EmailIcon />
          <span>Test de Correu</span>
        </Box>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={3} sx={{ mt: 2 }}>
          <Alert severity="info">
            <Typography variant="body2" gutterBottom>
              <strong>⚠️ Configuració requerida:</strong>
            </Typography>
            <Box component="ul" sx={{ mt: 1, pl: 2, mb: 0 }}>
              <li>Configura <code>VITE_MAIL_SERVER_URL</code> al fitxer <code>.env</code></li>
              <li>Configura <code>VITE_MAIL_API_KEY</code> al fitxer <code>.env</code></li>
              <li>El servidor backend SMTP extern ha d'estar funcionant</li>
            </Box>
          </Alert>

          <Divider />

          <Box>
            <Typography variant="h6" gutterBottom>
              Enviar Correu de Prova
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Envia un correu de prova per confirmar que el sistema funciona correctament.
            </Typography>
            <Stack spacing={2} sx={{ mt: 2 }}>
              <TextField
                fullWidth
                label="Destinatari"
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="exemple@inslaferreria.cat"
              />
              <Button
                variant="contained"
                onClick={handleSendTest}
                disabled={isSending || !testEmail}
                startIcon={<EmailIcon />}
                fullWidth
              >
                {isSending ? 'Enviant...' : 'Enviar Correu de Prova'}
              </Button>
            </Stack>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tancar</Button>
      </DialogActions>
    </Dialog>
  );
};
