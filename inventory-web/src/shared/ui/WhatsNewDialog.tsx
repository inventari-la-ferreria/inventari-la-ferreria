/**
 * Componente de diálogo "What's New"
 */

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  IconButton,
  Chip,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import {
  whatsNewData,
  hasSeenCurrentVersion,
  markVersionAsSeen,
} from '../whatsNew';
import { useAuth } from '../../modules/auth/useAuth';

export const WhatsNewDialog = () => {
  const [open, setOpen] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const { user, loading } = useAuth();

  useEffect(() => {
    // Solo verificar cuando el usuario esté cargado y no hayamos verificado antes
    if (loading || hasChecked || !user) {
      return;
    }

    // Mostrar el diálogo solo si no se ha visto esta versión
    const timer = setTimeout(() => {
      try {
        console.log('🔍 Verificando versión vista:', user.lastSeenWhatsNewVersion);
        if (!hasSeenCurrentVersion(user.lastSeenWhatsNewVersion)) {
          console.log('✨ Mostrando popup de novedades');
          setOpen(true);
        } else {
          console.log('✅ Usuario ya vio la versión actual');
        }
        setHasChecked(true);
      } catch (error) {
        console.warn('Error al verificar versión de novedades:', error);
        setHasChecked(true);
      }
    }, 1000); // Esperar 1 segundo después de cargar

    return () => clearTimeout(timer);
  }, [user, loading, hasChecked]);

  const handleClose = async () => {
    setOpen(false);
    try {
      if (user?.uid) {
        console.log('💾 Marcando versión como vista para usuario:', user.uid);
        await markVersionAsSeen(user.uid);
        console.log('✅ Versión guardada correctamente');
      }
    } catch (error) {
      console.warn('⚠️ Error al marcar versión como vista:', error);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      scroll="paper"
      sx={{
        '& .MuiBackdrop-root': {
          backdropFilter: 'blur(4px)',
        },
      }}
      PaperProps={{
        sx: {
          borderRadius: 4,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          overflow: 'visible',
          position: 'relative',
          maxHeight: '90vh',
          mt: 8,
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 20% 80%, rgba(255,255,255,0.1) 0%, transparent 50%)',
            pointerEvents: 'none',
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            top: -100,
            right: -100,
            width: 300,
            height: 300,
            background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          },
        },
      }}
    >
      {/* Emoji flotante FUERA del Box principal */}
      <Box
        sx={{
          position: 'absolute',
          top: { xs: -40, sm: -50 },
          left: '50%',
          transform: 'translateX(-50%)',
          width: { xs: 80, sm: 100 },
          height: { xs: 80, sm: 100 },
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: { xs: '2.5rem', sm: '3.5rem' },
          boxShadow: '0 8px 32px rgba(102, 126, 234, 0.5)',
          border: '4px solid',
          borderColor: 'background.paper',
          zIndex: 1500,
        }}
      >
        🎉
      </Box>

      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          bgcolor: 'background.paper',
          m: 0.5,
          borderRadius: 3.5,
          display: 'flex',
          flexDirection: 'column',
          maxHeight: 'calc(90vh - 8px)',
          overflow: 'hidden',
          pt: { xs: 5, sm: 6 },
        }}
      >

        <Box
          sx={{
            position: 'relative',
            pt: 2,
            pb: 2,
            px: { xs: 2, sm: 4 },
            flexShrink: 0,
            background: 'linear-gradient(180deg, rgba(102, 126, 234, 0.03) 0%, transparent 100%)',
          }}
        >
          <IconButton
            onClick={handleClose}
            size="small"
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              bgcolor: 'action.hover',
              zIndex: 20,
              '&:hover': { bgcolor: 'action.selected' },
            }}
          >
            <CloseIcon />
          </IconButton>

          <Box textAlign="center" mt={{ xs: 1, sm: 2 }}>
            <Typography
              variant="h4"
              component="div"
              fontWeight={700}
              gutterBottom
              sx={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontSize: { xs: '1.75rem', sm: '2.125rem' },
                mb: 1,
              }}
            >
              Novetats!
            </Typography>
            <Typography variant="h6" color="text.secondary" gutterBottom sx={{ fontSize: { xs: '1rem', sm: '1.25rem' }, mb: 2 }}>
              {whatsNewData.title.replace('🎉 ', '')}
            </Typography>
            <Box display="flex" alignItems="center" justifyContent="center" gap={1.5} flexWrap="wrap">
              <Chip
                label={`Versió ${whatsNewData.version}`}
                size="medium"
                sx={{
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  px: 2,
                }}
              />
              <Typography variant="body2" color="text.secondary" fontWeight={500}>
                {whatsNewData.date}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Divider sx={{ mx: { xs: 2, sm: 4 } }} />

        <DialogContent sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 4 }, pb: { xs: 2, sm: 3 }, overflow: 'auto' }}>
          <Typography
            variant="body1"
            color="text.secondary"
            paragraph
            textAlign="center"
            sx={{ fontSize: { xs: '0.95rem', sm: '1.05rem' }, mb: { xs: 2, sm: 3 } }}
          >
            {whatsNewData.description}
          </Typography>

          <List sx={{ mt: 0 }}>
            {whatsNewData.features.map((feature, index) => (
              <ListItem
                key={index}
                sx={{
                  mb: { xs: 1.5, sm: 2 },
                  bgcolor: 'transparent',
                  borderRadius: { xs: 2, sm: 3 },
                  border: '2px solid',
                  borderColor: 'divider',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  position: 'relative',
                  overflow: 'hidden',
                  p: { xs: 1.5, sm: 2 },
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: { xs: 'center', sm: 'flex-start' },
                  textAlign: { xs: 'center', sm: 'left' },
                  gap: { xs: 1.5, sm: 0 },
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
                    opacity: 0,
                    transition: 'opacity 0.3s',
                  },
                  '&:hover': {
                    borderColor: 'primary.main',
                    transform: { xs: 'none', sm: 'translateY(-4px) scale(1.02)' },
                    boxShadow: '0 8px 24px rgba(102, 126, 234, 0.25)',
                    '&::before': {
                      opacity: 1,
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 'auto', mr: { xs: 0, sm: 2 } }}>
                  <Box
                    sx={{
                      fontSize: { xs: '2rem', sm: '2.5rem' },
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: { xs: 56, sm: 64 },
                      height: { xs: 56, sm: 64 },
                      borderRadius: { xs: 2, sm: 3 },
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      boxShadow: '0 4px 16px rgba(102, 126, 234, 0.4)',
                      position: 'relative',
                      flexShrink: 0,
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        inset: 0,
                        borderRadius: { xs: 2, sm: 3 },
                        background: 'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, transparent 100%)',
                      },
                    }}
                  >
                    {feature.icon}
                  </Box>
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography variant="subtitle1" fontWeight={700} gutterBottom sx={{ fontSize: { xs: '1rem', sm: '1.15rem' } }}>
                      {feature.title}
                    </Typography>
                  }
                  secondary={
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontSize: { xs: '0.875rem', sm: '0.95rem' } }}>
                      {feature.description}
                    </Typography>
                  }
                />
              </ListItem>
            ))}
          </List>

          <Box
            sx={{
              mt: { xs: 2, sm: 3 },
              p: { xs: 2, sm: 3 },
              borderRadius: { xs: 2, sm: 3 },
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              border: '2px solid',
              borderColor: 'primary.main',
              display: 'flex',
              alignItems: 'flex-start',
              gap: { xs: 1.5, sm: 2 },
              position: 'relative',
              overflow: 'hidden',
              flexDirection: { xs: 'column', sm: 'row' },
              textAlign: { xs: 'center', sm: 'left' },
              '&::before': {
                content: '""',
                position: 'absolute',
                top: -50,
                right: -50,
                width: 150,
                height: 150,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(102, 126, 234, 0.2) 0%, transparent 70%)',
              },
            }}
          >
            <Box
              sx={{
                fontSize: { xs: '1.5rem', sm: '2rem' },
                width: { xs: 40, sm: 48 },
                height: { xs: 40, sm: 48 },
                borderRadius: 2,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                mx: { xs: 'auto', sm: 0 },
              }}
            >
              💡
            </Box>
            <Box sx={{ position: 'relative', zIndex: 1 }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom color="primary" sx={{ fontSize: { xs: '1rem', sm: '1.15rem' } }}>
                Com començar?
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '0.95rem' } }}>
                Ves al menú lateral i selecciona <strong>"Aules"</strong> per crear la teva primera aula. Després, assigna PCs des del formulari d'edició de cada equip. També pots explorar <strong>"PCs"</strong> per gestionar l'inventari, <strong>"Dispositius"</strong> per actius o <strong>"Incidències"</strong> per reportar problemes.
              </Typography>
            </Box>
          </Box>
        </DialogContent>

        <Divider sx={{ mx: { xs: 2, sm: 4 } }} />

        <DialogActions sx={{ p: { xs: 2, sm: 3 }, justifyContent: 'center', flexShrink: 0 }}>
          <Button
            variant="contained"
            size="large"
            onClick={handleClose}
            fullWidth
            sx={{
              maxWidth: { xs: '100%', sm: 300 },
              px: { xs: 3, sm: 6 },
              py: { xs: 1.2, sm: 1.5 },
              fontWeight: 700,
              fontSize: { xs: '1rem', sm: '1.1rem' },
              borderRadius: { xs: 2, sm: 3 },
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              boxShadow: '0 4px 20px rgba(102, 126, 234, 0.4)',
              transition: 'all 0.3s',
              '&:hover': {
                background: 'linear-gradient(135deg, #5568d3 0%, #6a3f8e 100%)',
                transform: 'translateY(-2px)',
                boxShadow: '0 6px 24px rgba(102, 126, 234, 0.5)',
              },
            }}
          >
            Entesos! 🚀
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};
