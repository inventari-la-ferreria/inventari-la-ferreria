import { Box, Button, Container, Paper, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';

export const NotRegistered = () => {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const adminContact = import.meta.env.VITE_ADMIN_EMAIL ?? '';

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
        <Paper elevation={3} sx={{ width: '100%', maxWidth: 640, p: 4 }}>
          <Stack spacing={2}>
            <Typography variant="h5">Accés pendent</Typography>
            <Typography variant="body1">
              Hola{user?.displayName ? `, ${user.displayName}` : ''}. El teu compte s'ha autenticat correctament,
              però no tens accés al panell perquè no has estat convidat des del panell d'administració.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Per sol·licitar accés, contacta amb l'administrador del sistema{adminContact ? `: ` : '.'}
              {adminContact && (
                <>
                  {' '}
                  <a href={`mailto:${adminContact}`}>{adminContact}</a>
                </>
              )}
            </Typography>

            <Stack direction="row" spacing={2} sx={{ pt: 2 }}>
              <Button variant="outlined" onClick={() => navigate(-1)}>
                Tornar
              </Button>
              <Button variant="contained" color="error" onClick={handleSignOut}>
                Tancar sessió
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Box>
    </Container>
  );
};
