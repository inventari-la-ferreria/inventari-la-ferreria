import { Avatar, Box, Paper, Stack, Typography, Button, useMediaQuery } from '@mui/material';
import { LogoutButton } from './LogoutButton';
import { useAuth } from './useAuth';
import { CacheResetDialog } from '../../shared/ui/CacheResetDialog';
import { useState } from 'react';

export const ProfilePage = () => {
  const isMobile = useMediaQuery('(max-width:480px)');
  const { user } = useAuth();
  const [cacheDialogOpen, setCacheDialogOpen] = useState(false);

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 0 } }}>
      <Typography variant={isMobile ? "h5" : "h4"}>Perfil</Typography>
      <Paper
        sx={{
          p: 3,
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 3,
        }}
      >
        <Avatar
          src={user?.photoURL}
          sx={{ width: 72, height: 72, fontSize: '1.75rem', bgcolor: 'primary.main', color: '#fff' }}
        >
          {!user?.photoURL && (user?.displayName?.[0]?.toUpperCase() ?? '?')}
        </Avatar>

        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h6">{user?.displayName ?? 'Usuari sense nom'}</Typography>
          <Typography variant="body2" color="text.secondary">
            {user?.email ?? 'Correu no disponible'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Rol assignat: <strong>{user?.role ?? 'user'}</strong>
          </Typography>
        </Box>

        <Stack direction={isMobile ? "column" : "row"} spacing={1} sx={{ width: isMobile ? '100%' : 'auto' }}>
          <Button 
            variant="outlined" 
            color="warning" 
            onClick={() => setCacheDialogOpen(true)}
            size={isMobile ? "small" : "medium"}
            fullWidth={isMobile}
          >
            {isMobile ? 'Netejar Cau' : 'Netejar Memòria Cau'}
          </Button>
          <LogoutButton />
        </Stack>
      </Paper>

      <CacheResetDialog open={cacheDialogOpen} onClose={() => setCacheDialogOpen(false)} />
    </Stack>
  );
};
