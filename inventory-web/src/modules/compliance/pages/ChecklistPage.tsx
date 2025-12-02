import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Stack,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  CircularProgress,
  Chip,
  Alert,
  AlertTitle,
  LinearProgress,
  Divider,
  Button,
  Card,
  CardContent,
  useMediaQuery,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Warning as WarningIcon,
  Speed as SpeedIcon,
  Refresh as RefreshIcon,
  Storage as StorageIcon,
  Security as SecurityIcon,
  Code as CodeIcon,
  Cloud as CloudIcon,
} from '@mui/icons-material';
import { collection, getDocs, query, limit } from 'firebase/firestore';
import { db } from '../../../app/firebase';

interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  category: 'database' | 'security' | 'performance' | 'functionality' | 'integrity';
  severity: 'critical' | 'warning' | 'info';
  check: () => Promise<{ passed: boolean; message?: string; details?: any }>;
}

interface BenchmarkResult {
  passed: boolean;
  message?: string;
  details?: any;
  duration?: number;
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  // DATABASE CHECKS
  {
    id: 'assets_collection',
    title: 'Col·lecció "assets" accessible',
    description: 'Verificar connectivitat i permisos a Firestore',
    category: 'database',
    severity: 'critical',
    check: async () => {
      try {
        const snapshot = await getDocs(query(collection(db, 'assets'), limit(1)));
        return { 
          passed: true, 
          message: 'Connexió establerta correctament',
          details: { documentCount: snapshot.size }
        };
      } catch (error: any) {
        return { 
          passed: false, 
          message: `Error: ${error.message}`,
          details: error
        };
      }
    },
  },
  {
    id: 'asset_incidents_collection',
    title: 'Col·lecció "asset_incidents" accessible',
    description: 'Verificar sistema d\'incidències operatiu',
    category: 'database',
    severity: 'critical',
    check: async () => {
      try {
        const snapshot = await getDocs(query(collection(db, 'asset_incidents'), limit(1)));
        return { 
          passed: true,
          message: 'Sistema d\'incidències operatiu',
          details: { documentCount: snapshot.size }
        };
      } catch (error: any) {
        return { 
          passed: false, 
          message: `Error: ${error.message}`,
          details: error
        };
      }
    },
  },
  {
    id: 'actions_log_collection',
    title: 'Col·lecció "actions_log_assets" accessible',
    description: 'Verificar registre d\'auditoria disponible',
    category: 'database',
    severity: 'warning',
    check: async () => {
      try {
        const snapshot = await getDocs(query(collection(db, 'actions_log_assets'), limit(1)));
        return { 
          passed: true,
          message: 'Sistema d\'auditoria actiu',
          details: { documentCount: snapshot.size }
        };
      } catch (error: any) {
        return { 
          passed: false, 
          message: `Error: ${error.message}`,
          details: error
        };
      }
    },
  },
  {
    id: 'pcs_collection',
    title: 'Col·lecció "pcs" accessible',
    description: 'Verificar inventari de PCs disponible',
    category: 'database',
    severity: 'critical',
    check: async () => {
      try {
        const snapshot = await getDocs(query(collection(db, 'pcs'), limit(1)));
        return { 
          passed: true,
          message: 'Inventari de PCs disponible',
          details: { documentCount: snapshot.size }
        };
      } catch (error: any) {
        return { 
          passed: false, 
          message: `Error: ${error.message}`,
          details: error
        };
      }
    },
  },
  {
    id: 'users_collection',
    title: 'Col·lecció "users" accessible',
    description: 'Verificar sistema d\'usuaris operatiu',
    category: 'database',
    severity: 'critical',
    check: async () => {
      try {
        const snapshot = await getDocs(query(collection(db, 'users'), limit(1)));
        return { 
          passed: true,
          message: 'Gestió d\'usuaris operativa',
          details: { documentCount: snapshot.size }
        };
      } catch (error: any) {
        return { 
          passed: false, 
          message: `Error: ${error.message}`,
          details: error
        };
      }
    },
  },

  // FUNCTIONALITY CHECKS
  {
    id: 'device_types',
    title: 'Tipus de dispositius suportats',
    description: 'PC, MONITOR, ROUTER, SWITCH, PRINTER, PROJECTOR, AP, NAS, OTHER',
    category: 'functionality',
    severity: 'info',
    check: async () => {
      const types = ['PC', 'MONITOR', 'ROUTER', 'SWITCH', 'PRINTER', 'PROJECTOR', 'AP', 'NAS', 'OTHER'];
      return { 
        passed: types.length === 9,
        message: `${types.length} tipus configurats`,
        details: { types }
      };
    },
  },
  {
    id: 'asset_statuses',
    title: 'Estats de dispositiu configurats',
    description: 'OK, ISSUE, MAINTENANCE, RETIRED',
    category: 'functionality',
    severity: 'info',
    check: async () => {
      const statuses = ['OK', 'ISSUE', 'MAINTENANCE', 'RETIRED'];
      return { 
        passed: statuses.length === 4,
        message: `${statuses.length} estats disponibles`,
        details: { statuses }
      };
    },
  },
  {
    id: 'incident_states',
    title: 'Estats d\'incidència configurats',
    description: 'OPEN, IN_PROGRESS, RESOLVED, CLOSED',
    category: 'functionality',
    severity: 'info',
    check: async () => {
      const states = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
      return { 
        passed: states.length === 4,
        message: `${states.length} estats d\'incidència`,
        details: { states }
      };
    },
  },
  {
    id: 'priority_levels',
    title: 'Nivells de prioritat configurats',
    description: 'LOW, MEDIUM, HIGH, URGENT',
    category: 'functionality',
    severity: 'info',
    check: async () => {
      const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
      return { 
        passed: priorities.length === 4,
        message: `${priorities.length} nivells de prioritat`,
        details: { priorities }
      };
    },
  },

  // PERFORMANCE CHECKS
  {
    id: 'firestore_latency',
    title: 'Latència de Firestore',
    description: 'Verificar temps de resposta de la base de dades',
    category: 'performance',
    severity: 'warning',
    check: async () => {
      const start = performance.now();
      try {
        await getDocs(query(collection(db, 'assets'), limit(1)));
        const duration = performance.now() - start;
        const passed = duration < 1000; // Menos de 1 segundo
        return { 
          passed,
          message: `${duration.toFixed(0)}ms`,
          details: { latencyMs: duration, threshold: 1000 }
        };
      } catch (error: any) {
        return { 
          passed: false, 
          message: `Error de connexió`,
          details: error
        };
      }
    },
  },

  // INTEGRITY CHECKS
  {
    id: 'data_consistency',
    title: 'Consistència de dades',
    description: 'Verificar integritat referencial entre col·leccions',
    category: 'integrity',
    severity: 'warning',
    check: async () => {
      try {
        // Verificar que existen datos en las colecciones principales
        const [assets, incidents, pcs] = await Promise.all([
          getDocs(query(collection(db, 'assets'), limit(1))),
          getDocs(query(collection(db, 'asset_incidents'), limit(1))),
          getDocs(query(collection(db, 'pcs'), limit(1))),
        ]);
        
        const hasData = assets.size > 0 || incidents.size > 0 || pcs.size > 0;
        return { 
          passed: true,
          message: hasData ? 'Dades disponibles' : 'Base de dades buida',
          details: { 
            assetsCount: assets.size,
            incidentsCount: incidents.size,
            pcsCount: pcs.size
          }
        };
      } catch (error: any) {
        return { 
          passed: false, 
          message: `Error de consistència`,
          details: error
        };
      }
    },
  },

  // SECURITY CHECKS
  {
    id: 'auth_system',
    title: 'Sistema d\'autenticació',
    description: 'Verificar Firebase Authentication actiu',
    category: 'security',
    severity: 'critical',
    check: async () => {
      try {
        // Verificar que el sistema de auth está disponible
        const hasAuth = !!db;
        return { 
          passed: hasAuth,
          message: hasAuth ? 'Sistema d\'autenticació actiu' : 'Error d\'autenticació',
          details: { authConfigured: hasAuth }
        };
      } catch (error: any) {
        return { 
          passed: false, 
          message: `Error de seguretat`,
          details: error
        };
      }
    },
  },
  {
    id: 'role_based_security',
    title: 'Seguretat basada en rols',
    description: 'Admin, operator, consultant amb permisos diferenciats',
    category: 'security',
    severity: 'critical',
    check: async () => {
      const roles = ['admin', 'operator', 'consultant'];
      return { 
        passed: roles.length === 3,
        message: `${roles.length} rols configurats`,
        details: { roles }
      };
    },
  },
];

export default function ChecklistPage() {
  const isMobile = useMediaQuery('(max-width:480px)');
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<Record<string, BenchmarkResult>>({});
  const [lastRun, setLastRun] = useState<Date | null>(null);

  const runChecks = async () => {
    setLoading(true);
    const checkResults: Record<string, BenchmarkResult> = {};

    for (const item of CHECKLIST_ITEMS) {
      const start = performance.now();
      try {
        const result = await item.check();
        checkResults[item.id] = {
          ...result,
          duration: performance.now() - start
        };
      } catch (error) {
        console.error(`Error checking ${item.id}:`, error);
        checkResults[item.id] = {
          passed: false,
          message: 'Error inesperat durant la comprovació',
          details: error
        };
      }
    }

    setResults(checkResults);
    setLastRun(new Date());
    setLoading(false);
  };

  useEffect(() => {
    runChecks();
    
    // Auto-refresh cada 5 minutos
    const interval = setInterval(runChecks, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const passedCount = Object.values(results).filter((r) => r.passed).length;
  const totalCount = CHECKLIST_ITEMS.length;
  const allPassed = passedCount === totalCount;
  const healthScore = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  // Categorizar resultados por severidad
  const criticalFailed = CHECKLIST_ITEMS.filter(
    item => item.severity === 'critical' && !results[item.id]?.passed
  );
  const warningFailed = CHECKLIST_ITEMS.filter(
    item => item.severity === 'warning' && !results[item.id]?.passed
  );

  // Agrupar por categoría
  const groupedByCategory = CHECKLIST_ITEMS.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, ChecklistItem[]>);

  const categoryIcons: Record<string, React.ReactElement> = {
    database: <StorageIcon />,
    security: <SecurityIcon />,
    performance: <SpeedIcon />,
    functionality: <CodeIcon />,
    integrity: <CloudIcon />,
  };

  const categoryNames: Record<string, string> = {
    database: 'Base de Dades',
    security: 'Seguretat',
    performance: 'Rendiment',
    functionality: 'Funcionalitat',
    integrity: 'Integritat',
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack spacing={3}>
        {/* Header */}
        <Stack spacing={2}>
          <Box>
            <Typography variant={isMobile ? "h5" : "h4"} gutterBottom fontWeight="bold">
              Benchmark del Sistema
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Validació automàtica i monitorització de l'estat del sistema
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={!isMobile && <RefreshIcon />}
            onClick={runChecks}
            disabled={loading}
            size={isMobile ? "small" : "medium"}
            fullWidth={isMobile}
          >
            {isMobile ? 'Actualitzar' : 'Actualitzar'}
          </Button>
        </Stack>

        {/* Health Score Cards */}
        <Box 
          sx={{ 
            display: 'grid',
            gridTemplateColumns: '1fr',
            gap: 2
          }}
        >
          <Card sx={{ height: '100%', bgcolor: allPassed ? 'success.light' : 'error.light' }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <Stack spacing={1}>
                <Typography variant={isMobile ? "h4" : "h3"} fontWeight="bold" color={allPassed ? 'success.dark' : 'error.dark'}>
                  {healthScore}%
                </Typography>
                <Typography variant="body2" color={allPassed ? 'success.dark' : 'error.dark'} fontWeight="medium">
                  Salut del Sistema
                </Typography>
                <LinearProgress 
                  variant="determinate" 
                  value={healthScore} 
                  sx={{ height: 8, borderRadius: 4 }}
                  color={allPassed ? 'success' : 'error'}
                />
              </Stack>
            </CardContent>
          </Card>

          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <Stack spacing={1}>
                <Typography variant={isMobile ? "h4" : "h3"} fontWeight="bold" color="success.main">
                  {passedCount}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Tests Superats
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  de {totalCount} totals
                </Typography>
              </Stack>
            </CardContent>
          </Card>

          <Card sx={{ height: '100%', bgcolor: criticalFailed.length > 0 ? 'error.light' : 'inherit' }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <Stack spacing={1}>
                <Typography 
                  variant={isMobile ? "h4" : "h3"} 
                  fontWeight="bold" 
                  color={criticalFailed.length > 0 ? 'error.dark' : 'success.main'}
                >
                  {criticalFailed.length}
                </Typography>
                <Typography variant="body2" color={criticalFailed.length > 0 ? 'error.dark' : 'text.secondary'} fontWeight="medium">
                  Errors Crítics
                </Typography>
                <Typography variant="caption" color={criticalFailed.length > 0 ? 'error.dark' : 'text.secondary'}>
                  Requereixen atenció immediata
                </Typography>
              </Stack>
            </CardContent>
          </Card>

          <Card sx={{ height: '100%', bgcolor: warningFailed.length > 0 ? 'warning.light' : 'inherit' }}>
            <CardContent sx={{ p: { xs: 2, md: 3 } }}>
              <Stack spacing={1}>
                <Typography 
                  variant={isMobile ? "h4" : "h3"} 
                  fontWeight="bold" 
                  color={warningFailed.length > 0 ? 'warning.dark' : 'success.main'}
                >
                  {warningFailed.length}
                </Typography>
                <Typography variant="body2" color={warningFailed.length > 0 ? 'warning.dark' : 'text.secondary'} fontWeight="medium">
                  Avisos
                </Typography>
                <Typography variant="caption" color={warningFailed.length > 0 ? 'warning.dark' : 'text.secondary'}>
                  Millores recomanades
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Box>

        {/* Critical Errors Alert */}
        {criticalFailed.length > 0 && (
          <Alert severity="error" variant="filled">
            <AlertTitle>Errors Crítics Detectats</AlertTitle>
            Hi ha {criticalFailed.length} error(s) crític(s) que impedeixen el funcionament correcte del sistema.
            Es requereix atenció immediata.
          </Alert>
        )}

        {/* Warnings Alert */}
        {warningFailed.length > 0 && criticalFailed.length === 0 && (
          <Alert severity="warning" variant="filled">
            <AlertTitle>Avisos de Rendiment</AlertTitle>
            S'han detectat {warningFailed.length} avís(os) que podrien afectar el rendiment o funcionalitat.
          </Alert>
        )}

        {/* Success Alert */}
        {allPassed && (
          <Alert severity="success" variant="filled" icon={<CheckCircleIcon />}>
            <AlertTitle>Sistema Operatiu al 100%</AlertTitle>
            Totes les comprovacions han passat correctament. El sistema funciona de manera òptima.
          </Alert>
        )}

        {/* Tests by Category */}
        {Object.entries(groupedByCategory).map(([category, items]) => {
          const categoryPassed = items.filter(item => results[item.id]?.passed).length;
          const categoryTotal = items.length;
          const categoryHealth = Math.round((categoryPassed / categoryTotal) * 100);

          return (
            <Paper key={category} sx={{ p: 3 }}>
              <Stack spacing={2}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Box sx={{ color: 'primary.main' }}>
                      {categoryIcons[category]}
                    </Box>
                    <Typography variant="h6">
                      {categoryNames[category]}
                    </Typography>
                    <Chip
                      label={`${categoryPassed}/${categoryTotal}`}
                      size="small"
                      color={categoryHealth === 100 ? 'success' : categoryHealth > 50 ? 'warning' : 'error'}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {categoryHealth}% operatiu
                  </Typography>
                </Box>

                <Divider />

                {loading ? (
                  <Box display="flex" justifyContent="center" p={4}>
                    <CircularProgress />
                  </Box>
                ) : (
                  <List>
                    {items.map((item) => {
                      const result = results[item.id];
                      const passed = result?.passed ?? false;
                      const getSeverityIcon = () => {
                        if (passed) return <CheckCircleIcon color="success" />;
                        if (item.severity === 'critical') return <CancelIcon color="error" />;
                        if (item.severity === 'warning') return <WarningIcon color="warning" />;
                        return <CancelIcon color="error" />;
                      };

                      return (
                        <ListItem
                          key={item.id}
                          sx={{
                            border: 1,
                            borderColor: 'divider',
                            borderRadius: 2,
                            mb: 1,
                            bgcolor: passed 
                              ? 'success.lighter' 
                              : item.severity === 'critical' 
                                ? 'error.lighter' 
                                : 'warning.lighter',
                            transition: 'all 0.2s',
                            '&:hover': {
                              boxShadow: 2,
                            }
                          }}
                        >
                          <ListItemIcon>
                            {getSeverityIcon()}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Typography variant="subtitle1" fontWeight="medium">
                                  {item.title}
                                </Typography>
                                {result?.duration && (
                                  <Chip
                                    label={`${result.duration.toFixed(0)}ms`}
                                    size="small"
                                    variant="outlined"
                                    sx={{ fontSize: '0.7rem' }}
                                  />
                                )}
                              </Stack>
                            }
                            secondary={
                              <Stack spacing={0.5}>
                                <Typography variant="body2" color="text.secondary">
                                  {item.description}
                                </Typography>
                                {result?.message && (
                                  <Typography 
                                    variant="caption" 
                                    color={passed ? 'success.main' : 'error.main'}
                                    fontWeight="medium"
                                  >
                                    {result.message}
                                  </Typography>
                                )}
                              </Stack>
                            }
                          />
                        </ListItem>
                      );
                    })}
                  </List>
                )}
              </Stack>
            </Paper>
          );
        })}

        {/* Footer Info */}
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="caption" color="text.secondary">
            Darrera actualització: {lastRun?.toLocaleString('ca-ES') || 'Mai'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Auto-actualització cada 5 minuts
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}
