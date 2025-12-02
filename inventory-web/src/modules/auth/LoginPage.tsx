import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { Google as GoogleIcon, Lock as LockIcon } from '@mui/icons-material';
import { useAuth } from './useAuth';

export const LoginPage = () => {
  const isMobile = useMediaQuery('(max-width:480px)');
  const { signInWithGoogle, signInWithEmail, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleGoogleSignIn = async () => {
    console.log('👆 Botón de Google clickeado');
    setError(null);
    setIsSubmitting(true);
    try {
      console.log('🚀 Llamando a signInWithGoogle...');
      await signInWithGoogle();
      console.log('✨ signInWithGoogle completado (esto no debería verse si hay redirect)');
      // El redirect ocurrirá automáticamente
    } catch (err: any) {
      const errorMessage = err?.message || 'No s\'ha pogut iniciar sessió amb Google.';
      setError(errorMessage);
      console.error('💥 Error capturado en handleGoogleSignIn:', err);
      setIsSubmitting(false);
    }
  };

  const handleEmailSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await signInWithEmail(email.trim(), password);
    } catch (err) {
      setError('Credencials invàlides. Revisa el teu correu i contrasenya.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container component="main" maxWidth="sm">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          py: 6,
        }}
      >
        <Paper
          elevation={3}
          sx={{
            width: '100%',
            maxWidth: 440,
            p: { xs: 3, md: 5 },
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          <Stack spacing={1} alignItems="center">
            <LockIcon color="primary" fontSize={isMobile ? "medium" : "large"} />
            <Typography component="h1" variant={isMobile ? "h6" : "h5"}>
              La Ferreria Inventari
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center">
              Inicia sessió amb el teu compte institucional per accedir al panell d'inventari.
            </Typography>
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}

          <Box component="form" onSubmit={handleEmailSignIn} noValidate>
            <Stack spacing={2}>
              <TextField
                label="Correu electrònic"
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
                fullWidth
              />
              <TextField
                label="Contrasenya"
                type="password"
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                fullWidth
              />
              <Button type="submit" variant="contained" disabled={isSubmitting} fullWidth>
                Iniciar sessió
              </Button>
            </Stack>
          </Box>

          <Divider>o continua amb</Divider>

          <Button
            variant="outlined"
            startIcon={<GoogleIcon />}
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            fullWidth
          >
            Google
          </Button>
        </Paper>
      </Box>
    </Container>
  );
};

