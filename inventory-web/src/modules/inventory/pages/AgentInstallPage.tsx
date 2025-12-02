import {
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
  useTheme,
  Alert,
} from '@mui/material';
import { AdminPanelSettings, Bolt, Computer, ContentCopy, RestartAlt, Terminal } from '@mui/icons-material';

const INSTALL_COMMAND =
  'powershell -ExecutionPolicy Bypass -NoProfile -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; iwr -useb https://raw.githubusercontent.com/inventari-la-ferreria/Servei-inventari-agent/main/install-from-github.ps1 | iex"';

export const AgentInstallPage = () => {
  const theme = useTheme();

  const handleCopy = () => {
    try {
      navigator.clipboard?.writeText(INSTALL_COMMAND);
    } catch {
      // ignore copy errors
    }
  };

  return (
    <Stack spacing={3}>
      <Box display="flex" alignItems="center" gap={2}>
        <Typography variant="h4" fontWeight={700}>
          Instalación del agente
        </Typography>
        <Chip color="primary" icon={<AdminPanelSettings />} label="Acceso: operadores y administradores" />
      </Box>

      <Typography variant="body1" color="text.secondary">
        Sigue estos pasos para instalar el agente en un equipo Windows. Necesitas iniciar sesión con una cuenta de administrador
        en el equipo donde lo vayas a desplegar.
      </Typography>

      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h6" fontWeight={700}>
              Pasos de instalación
            </Typography>

            <List disablePadding>
              <ListItem alignItems="flex-start">
                <ListItemIcon>
                  <Bolt color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary="1) Abre PowerShell como administrador"
                  secondary="Inicia sesión en Windows con una cuenta administradora y ejecuta PowerShell con permisos elevados."
                />
              </ListItem>

              <Divider component="li" />

              <ListItem alignItems="flex-start">
                <ListItemIcon>
                  <Terminal color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary="2) Ejecuta el instalador (fuerza TLS 1.2 si hace falta)"
                  secondary={
                    <Box sx={{ mt: 1 }}>
                      <Alert severity="info" sx={{ mb: 1 }}>
                        Si ves el error “No se puede crear un canal seguro SSL/TLS”, usa este comando (ya fuerza TLS 1.2).
                      </Alert>
                      <Box
                        sx={{
                          bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50',
                          color: theme.palette.mode === 'dark' ? 'grey.50' : 'grey.900',
                          p: 1.5,
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.200',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          overflowX: 'auto',
                        }}
                      >
                      <Tooltip title="Copiar comando">
                        <IconButton size="small" onClick={handleCopy} aria-label="Copiar comando" sx={{ flexShrink: 0 }}>
                          <ContentCopy fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Box
                        component="code"
                        sx={{
                          fontFamily: 'monospace',
                          whiteSpace: 'pre',
                          fontSize: '0.95rem',
                          fontWeight: 600,
                          display: 'block',
                          pr: 1,
                          minWidth: 0,
                        }}
                      >
                        {INSTALL_COMMAND}
                      </Box>
                    </Box>
                  </Box>
                }
              />
              </ListItem>

              <Divider component="li" />

              <ListItem alignItems="flex-start">
                <ListItemIcon>
                  <Computer color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary="3) Identifica el equipo"
                  secondary="Cuando el script lo pida, entra en la web -> apartado PCs y copia el nombre exacto de tu PC; pégalo en PowerShell."
                />
              </ListItem>

              <Divider component="li" />

              <ListItem alignItems="flex-start">
                <ListItemIcon>
                  <RestartAlt color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary="4) Reinicia para aplicar cambios"
                  secondary="El instalador descarga la última versión automáticamente. Al terminar, reinicia el equipo para que todo quede aplicado."
                />
              </ListItem>
            </List>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
};
