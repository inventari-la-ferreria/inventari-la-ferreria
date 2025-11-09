import { Box, Typography, Paper } from '@mui/material';
import ConstructionIcon from '@mui/icons-material/Construction';

interface UnderConstructionProps {
  title: string;
  message?: string;
}

export const UnderConstruction = ({ title, message }: UnderConstructionProps) => {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        p: 2,
      }}
    >
      <Paper 
        elevation={1}
        sx={{ 
          p: { xs: 4, sm: 6 },
          textAlign: 'center', 
          borderRadius: 6,
          maxWidth: 600,
          background: 'linear-gradient(135deg, rgba(103, 80, 164, 0.03) 0%, rgba(125, 82, 96, 0.03) 100%)',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box 
          sx={{ 
            width: 120,
            height: 120,
            mx: 'auto', 
            mb: 4, 
            display: 'flex', 
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #EADDFF 0%, #FFD8E4 100%)',
            boxShadow: '0 4px 12px rgba(103, 80, 164, 0.2)',
          }}
        >
          <ConstructionIcon 
            sx={{ 
              fontSize: 64, 
              color: '#6750A4',
            }} 
          />
        </Box>
        
        <Typography 
          variant="h4" 
          gutterBottom 
          sx={{ 
            fontWeight: 500,
            color: '#1D1B20',
            mb: 2,
            fontSize: { xs: '1.75rem', sm: '2rem' },
          }}
        >
          {title}
        </Typography>
        
        {message && (
          <Typography 
            variant="body1" 
            color="text.secondary"
            sx={{ 
              maxWidth: 450, 
              mx: 'auto',
              lineHeight: 1.6,
              fontSize: '1rem',
            }}
          >
            {message}
          </Typography>
        )}
      </Paper>
    </Box>
  );
};