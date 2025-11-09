import { useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
  Chip,
  Tooltip,
  Avatar,
  Divider,
  Paper,
} from '@mui/material';
import {
  AdminPanelSettings,
  Analytics,
  Build,
  Computer,
  Dashboard,
  Menu as MenuIcon,
  Person,
  BugReport,
  History,
  BarChart,
  CheckCircle,
} from '@mui/icons-material';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../modules/auth/useAuth';
import { LogoutButton } from '../../modules/auth/LogoutButton';
import { ThemeToggleButton } from '../../modules/auth/ThemeToggleButton';

const drawerWidth = 280;

export const Layout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  const menuItems = useMemo(
    () => [
      { text: 'Tauler', icon: <Dashboard />, path: '/', roles: ['student', 'teacher', 'admin', 'intern'] },
      { text: 'PCs', icon: <Computer />, path: '/pcs', roles: ['student', 'teacher', 'admin', 'intern'] },
      { text: 'Dispositius', icon: <Computer />, path: '/assets', roles: ['student', 'teacher', 'admin', 'intern'] },
      { text: 'Incidències Assets', icon: <BugReport />, path: '/asset-incidents', roles: ['student', 'teacher', 'admin', 'intern'] },
      { text: 'Accessoris', icon: <Build />, path: '/accesorios', roles: ['teacher', 'admin', 'intern'] },
      { text: 'Estadístiques', icon: <BarChart />, path: '/stats', roles: ['admin', 'teacher'] },
      { text: 'Analítica', icon: <Analytics />, path: '/analytics', roles: ['admin', 'teacher'] },
      { text: 'Administració', icon: <AdminPanelSettings />, path: '/admin', roles: ['admin', 'teacher'] },
      { text: 'Historial Global', icon: <History />, path: '/admin/history', roles: ['admin'] },
      { text: 'Validació Sistema', icon: <CheckCircle />, path: '/checklist', roles: ['admin'] },
      { text: 'Totes les Incidències', icon: <BugReport />, path: '/incidents', roles: ['admin', 'teacher'] },
      { text: 'Perfil', icon: <Person />, path: '/profile', roles: ['student', 'teacher', 'admin', 'intern'] },
    ],
    []
  );

  const isActivePath = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar
        sx={{
          minHeight: 64,
          px: 3,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          bgcolor: 'background.paper',
        }}
      >
        <Box
          component="img"
          src={theme.palette.mode === 'dark' ? '/assets/logo-wordmark-light.png' : '/assets/logo-wordmark-dark.png'}
          alt="Inventario IES La Ferreria"
          sx={{ height: 48, display: 'block', cursor: 'pointer' }}
          onClick={() => navigate('/')}
          onError={(e: any) => {
            e.currentTarget.src = theme.palette.mode === 'dark'
              ? '/assets/logo-wordmark-light.svg'
              : '/assets/logo-wordmark-dark.svg';
          }}
        />
      </Toolbar>
      
      <Divider sx={{ mx: 2 }} />
      
      <List sx={{ px: 2, py: 2, flexGrow: 1 }}>
        {menuItems
          .filter((item) => item.roles.includes(user?.role ?? 'student'))
          .map((item) => {
            const active = isActivePath(item.path);
            return (
              <ListItemButton
                key={item.text}
                selected={active}
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) {
                    handleDrawerToggle();
                  }
                }}
                sx={{
                  borderRadius: 3,
                  mb: 0.5,
                  minHeight: 56,
                  px: 2,
                  transition: 'all 0.2s cubic-bezier(0.2, 0, 0, 1)',
                  '&:hover': {
                    bgcolor: 'action.hover',
                  },
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': {
                      bgcolor: 'primary.dark',
                    },
                    '& .MuiListItemIcon-root': {
                      color: 'primary.contrastText',
                    },
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    color: active ? 'inherit' : 'text.secondary',
                    minWidth: 40,
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{ 
                    fontWeight: active ? 600 : 500,
                    fontSize: '0.95rem',
                  }}
                />
              </ListItemButton>
            );
          })}
      </List>
      
      <Divider sx={{ mx: 2 }} />
      
      <Box sx={{ p: 2 }}>
        <Paper
          elevation={0}
          sx={{
            p: 2,
            borderRadius: 3,
            bgcolor: 'action.hover',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
            <Avatar
              src={user?.photoURL}
              alt={user?.displayName || user?.email}
              sx={{
                width: 48,
                height: 48,
                bgcolor: 'primary.main',
                fontSize: '1.2rem',
                fontWeight: 600,
                border: '2px solid',
                borderColor: 'background.paper',
              }}
            >
              {!user?.photoURL && (user?.displayName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U')}
            </Avatar>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography 
                variant="body2" 
                noWrap
                sx={{ 
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                {user?.displayName || user?.email?.split('@')[0] || 'Usuari'}
              </Typography>
              <Typography 
                variant="caption" 
                noWrap
                sx={{ 
                  color: 'text.secondary',
                  fontSize: '0.75rem',
                  display: 'block',
                }}
              >
                {user?.email || 'Sense correu'}
              </Typography>
              <Typography 
                variant="caption" 
                sx={{ 
                  color: 'primary.main',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                }}
              >
                {user?.role || 'student'}
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: 'background.paper',
          color: 'text.primary',
          zIndex: (muiTheme) => muiTheme.zIndex.drawer + 1,
          borderBottom: '1px solid',
          borderColor: 'divider',
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
        }}
      >
        <Toolbar sx={{ minHeight: 72 }}>
          <IconButton
            color="inherit"
            aria-label="Obrir menú"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ 
              mr: 2, 
              display: { sm: 'none' },
              borderRadius: 2,
            }}
          >
            <MenuIcon />
          </IconButton>
          
          <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center' }}>
            <Box
              onClick={() => navigate('/')}
              aria-label="Anar a l'inici"
              sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
            >
              <Box
                component="img"
                src={theme.palette.mode === 'dark' ? '/assets/logo-wordmark-light.png' : '/assets/logo-wordmark-dark.png'}
                alt="Inventario IES La Ferreria"
                sx={{ height: { xs: 40, md: 56 }, display: 'block' }}
                onError={(e: any) => {
                  e.currentTarget.src = theme.palette.mode === 'dark'
                    ? '/assets/logo-wordmark-light.svg'
                    : '/assets/logo-wordmark-dark.svg';
                }}
              />
            </Box>
          </Box>
          
          <Box sx={{ flexGrow: 1 }} />
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {(import.meta.env.MODE !== 'production' || import.meta.env.VITE_SHOW_DEV_BANNER === '1') && (
              <Tooltip
                title="Aplicació en desenvolupament (beta). Algunes funcions poden canviar o comportar-se de forma inesperada. Prem per notificar un error a l'equip tècnic."
                arrow
                placement="bottom"
              >
                <Chip
                  component="a"
                  href={import.meta.env.VITE_BUG_REPORT_URL || 'mailto:asmx24galvear1@inslaferreria.cat?subject=Reporte%20de%20bug'}
                  target="_blank"
                  rel="noreferrer"
                  clickable
                  icon={<BugReport />}
                  label="Beta"
                  size="small"
                  sx={{
                    bgcolor: 'error.light',
                    color: 'error.contrastText',
                    fontWeight: 600,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    transition: 'box-shadow 0.2s ease',
                    '&:hover': {
                      boxShadow: 2,
                    },
                  }}
                />
              </Tooltip>
            )}
            <ThemeToggleButton />
            <LogoutButton />
          </Box>
        </Toolbar>
      </AppBar>
      <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }} aria-label="Seccions">
        <Drawer
          variant={isMobile ? 'temporary' : 'permanent'}
          open={isMobile ? mobileOpen : true}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              borderRight: 'none',
              bgcolor: 'background.paper',
              boxShadow: isMobile ? 'none' : '0 0 8px rgba(0,0,0,0.08)',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'background.default',
        }}
      >
        <Toolbar sx={{ minHeight: 72 }} />
        <Box
          sx={{
            flexGrow: 1,
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 2, sm: 3 },
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};
