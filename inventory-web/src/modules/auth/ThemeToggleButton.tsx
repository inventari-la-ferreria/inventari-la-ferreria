import { IconButton, Tooltip } from '@mui/material';
import { Brightness4, Brightness7 } from '@mui/icons-material';
import { useThemeMode } from '../../app/ThemeContext';

export const ThemeToggleButton = () => {
  const { mode, toggleTheme } = useThemeMode();

  return (
    <Tooltip title={mode === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}>
      <IconButton
        onClick={toggleTheme}
        sx={{
          borderRadius: 2,
          color: mode === 'light' ? '#6750A4' : '#D0BCFF',
          '&:hover': {
            bgcolor: mode === 'light' ? 'rgba(103, 80, 164, 0.08)' : 'rgba(208, 188, 255, 0.08)',
          },
        }}
      >
        {mode === 'light' ? <Brightness4 /> : <Brightness7 />}
      </IconButton>
    </Tooltip>
  );
};
