import { createTheme } from '@mui/material/styles';
import type { ThemeOptions } from '@mui/material/styles';

// Material You (Material Design 3) color palette
const materialYouColors = {
  primary: '#6750A4',      // Purple primary
  onPrimary: '#FFFFFF',
  primaryContainer: '#EADDFF',
  onPrimaryContainer: '#21005D',
  
  secondary: '#625B71',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E8DEF8',
  onSecondaryContainer: '#1D192B',
  
  tertiary: '#7D5260',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFD8E4',
  onTertiaryContainer: '#31111D',
  
  error: '#B3261E',
  onError: '#FFFFFF',
  errorContainer: '#F9DEDC',
  onErrorContainer: '#410E0B',
  
  surface: '#FEF7FF',
  onSurface: '#1D1B20',
  surfaceVariant: '#E7E0EC',
  onSurfaceVariant: '#49454F',
  
  outline: '#79747E',
  outlineVariant: '#CAC4D0',
  
  inverseSurface: '#322F35',
  inverseOnSurface: '#F5EFF7',
  inversePrimary: '#D0BCFF',
  
  surfaceTint: '#6750A4',
};

const baseTheme: ThemeOptions = {
  palette: {
    primary: { 
      main: materialYouColors.primary,
      contrastText: materialYouColors.onPrimary,
    },
    secondary: { 
      main: materialYouColors.secondary,
      contrastText: materialYouColors.onSecondary,
    },
    error: {
      main: materialYouColors.error,
      contrastText: materialYouColors.onError,
    },
  },
  typography: {
    fontFamily: '"Roboto", "Inter", "Helvetica", "Arial", sans-serif',
    h1: { 
      fontWeight: 400, 
      fontSize: '3.5rem',
      letterSpacing: '-0.015em',
    },
    h2: { 
      fontWeight: 400, 
      fontSize: '2.75rem',
      letterSpacing: '-0.01em',
    },
    h3: { 
      fontWeight: 400, 
      fontSize: '2rem',
      letterSpacing: '0',
    },
    h4: {
      fontWeight: 500,
      fontSize: '1.75rem',
      letterSpacing: '0',
    },
    h5: {
      fontWeight: 500,
      fontSize: '1.5rem',
      letterSpacing: '0',
    },
    h6: {
      fontWeight: 500,
      fontSize: '1.25rem',
      letterSpacing: '0.01em',
    },
    body1: {
      fontSize: '1rem',
      lineHeight: 1.5,
      letterSpacing: '0.03em',
    },
    button: { 
      fontWeight: 500, 
      letterSpacing: '0.08em',
      textTransform: 'none',
    },
  },
  shape: { 
    borderRadius: 16,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          textTransform: 'none',
          padding: '10px 24px',
          fontSize: '0.875rem',
          fontWeight: 500,
          letterSpacing: '0.1px',
          boxShadow: 'none',
          transition: 'all 0.2s cubic-bezier(0.2, 0, 0, 1)',
          '&:hover': {
            boxShadow: '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24)',
          },
        },
        contained: {
          boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
          '&:hover': {
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
          },
        },
        outlined: {
          borderWidth: '1px',
          borderColor: materialYouColors.outline,
        },
      },
    },
    MuiPaper: {
      styleOverrides: { 
        root: { 
          borderRadius: 16,
        },
      },
    },
    MuiCard: {
      styleOverrides: { 
        root: { 
          borderRadius: 16,
          boxShadow: '0 1px 2px rgba(0,0,0,0.3), 0 1px 3px 1px rgba(0,0,0,0.15)',
          transition: 'box-shadow 0.2s cubic-bezier(0.2, 0, 0, 1)',
          '&:hover': {
            boxShadow: '0 2px 6px rgba(0,0,0,0.3), 0 2px 8px 2px rgba(0,0,0,0.15)',
          },
        } 
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: 'none',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            '& fieldset': {
              borderColor: materialYouColors.outline,
            },
            '&:hover fieldset': {
              borderColor: materialYouColors.onSurfaceVariant,
            },
            '&.Mui-focused fieldset': {
              borderWidth: '2px',
              borderColor: materialYouColors.primary,
            },
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 500,
        },
        filled: {
          backgroundColor: materialYouColors.secondaryContainer,
          color: materialYouColors.onSecondaryContainer,
        },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: {
          boxShadow: '0 3px 5px rgba(0,0,0,0.2), 0 3px 8px rgba(0,0,0,0.15)',
          '&:hover': {
            boxShadow: '0 5px 8px rgba(0,0,0,0.25), 0 4px 10px rgba(0,0,0,0.18)',
          },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        'html, body, #root': {
          height: '100%',
        },
        body: {
          margin: 0,
        },
      },
    },
  },
};

export const lightTheme = createTheme({
  ...baseTheme,
  palette: {
    mode: 'light',
    ...baseTheme.palette,
    background: { 
      default: materialYouColors.surface,
      paper: materialYouColors.surface,
    },
    text: {
      primary: materialYouColors.onSurface,
      secondary: materialYouColors.onSurfaceVariant,
    },
    divider: materialYouColors.outlineVariant,
  },
});

export const darkTheme = createTheme({
  ...baseTheme,
  palette: {
    mode: 'dark',
    primary: { 
      main: '#D0BCFF',
      contrastText: '#381E72',
    },
    secondary: { 
      main: '#CCC2DC',
      contrastText: '#332D41',
    },
    error: {
      main: '#F2B8B5',
      contrastText: '#601410',
    },
    background: { 
      default: '#1D1B20',
      paper: '#1D1B20',
    },
    text: {
      primary: '#E6E0E9',
      secondary: '#CAC4D0',
    },
    divider: '#938F99',
  },
  components: {
    ...baseTheme.components,
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: 'none',
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        'html, body, #root': {
          height: '100%',
        },
        body: {
          margin: 0,
        },
      },
    },
  },
});
