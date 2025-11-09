import { Box, CircularProgress, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';

export const LoadingOverlay = () => {
  const theme = useTheme();

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: alpha(theme.palette.background.default, 0.8),
        zIndex: 9999,
      }}
    >
      <CircularProgress />
    </Box>
  );
};
