import { Button } from '@mui/material';
import { Logout as LogoutIcon } from '@mui/icons-material';
import { useAuth } from './useAuth';

export const LogoutButton = () => {
  const { signOut } = useAuth();

  return (
    <Button
      variant="outlined"
      onClick={signOut}
      startIcon={<LogoutIcon />}
      sx={{
        borderRadius: 5,
        borderColor: 'divider',
        color: 'text.primary',
        textTransform: 'none',
        fontWeight: 500,
        px: 2,
        '&:hover': {
          borderColor: 'error.main',
          bgcolor: 'error.light',
          color: 'error.main',
        },
      }}
    >
      Tancar Sessió
    </Button>
  );
};
