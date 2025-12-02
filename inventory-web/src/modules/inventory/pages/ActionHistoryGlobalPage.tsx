import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Chip,
  Pagination,
  Stack,
  CircularProgress,
  useMediaQuery,
  Card,
  CardContent,
  Divider,
  InputAdornment,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { collection, query, where, orderBy, limit, startAfter, getDocs, QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useAuth } from '../../auth/useAuth';
import SearchIcon from '@mui/icons-material/Search';

interface ActionLog {
  id: string;
  action: string;
  details: string;
  pcId?: string;
  pcTag?: string;
  userName?: string;  // Nuevo campo con el nombre del usuari
  userEmail?: string; // Email del usuari
  userId?: string;    // ID del usuari
  timestamp: Date;
}

const PAGE_SIZE = 50;

export const ActionHistoryGlobalPage = () => {
  const { user } = useAuth();
  const isMobile = useMediaQuery('(max-width:480px)');
  const [logs, setLogs] = useState<ActionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Filters
  const [filterAction, setFilterAction] = useState('');
  const [filterUser, setFilterUser] = useState('');
  const [filterPcTag, setFilterPcTag] = useState('');
  const [filterStartDate, setFilterStartDate] = useState<Date | null>(null);
  const [filterEndDate, setFilterEndDate] = useState<Date | null>(null);
  const [filterSearch, setFilterSearch] = useState('');

  const fetchLogs = async (reset = false) => {
    // Evitar dejar loading activado si todavía no hay usuari cargado
    if (!user) {
      if (reset) setPage(1);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      let q = query(collection(db, 'actions_log'), orderBy('timestamp', 'desc'), limit(PAGE_SIZE));

      if (filterAction) {
        q = query(q, where('action', '==', filterAction));
      }
      if (filterUser) {
        // En los logs guardamos userEmail / userId; preferimos filtrar por email exacto
        // Si el valor parece un UID (sin @), puedes cambiar a 'userId'
        const field = filterUser.includes('@') ? 'userEmail' : 'userId';
        q = query(q, where(field as any, '==', filterUser));
      }
      if (filterPcTag) {
        q = query(q, where('pcTag', '==', filterPcTag));
      }
      if (filterStartDate) {
        q = query(q, where('timestamp', '>=', filterStartDate));
      }
      if (filterEndDate) {
        q = query(q, where('timestamp', '<=', filterEndDate));
      }

      if (!reset && lastDoc) {
        q = query(q, startAfter(lastDoc));
      }

      const snapshot = await getDocs(q);
      const newLogs: ActionLog[] = snapshot.docs.map(doc => {
        const data = doc.data();
        const timestamp = data.timestamp?.toDate ? data.timestamp.toDate() : (data.timestamp ? new Date(data.timestamp) : new Date());
        return {
          id: doc.id,
          ...data,
          timestamp,
        };
      }) as ActionLog[];

      if (reset) {
        setLogs(newLogs);
        setPage(1);
      } else {
        setLogs(prev => [...prev, ...newLogs]);
      }

      setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
      setHasMore(snapshot.docs.length === PAGE_SIZE);
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Esperar a que el usuari exista para evitar estados de carga colgados
    fetchLogs(true);
  }, [user, filterAction, filterUser, filterPcTag, filterStartDate, filterEndDate]);

  const handlePageChange = (_event: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
    if (value > page && hasMore) {
      fetchLogs();
    }
  };

  const clearFilters = () => {
    setFilterAction('');
    setFilterUser('');
    setFilterPcTag('');
    setFilterStartDate(null);
    setFilterEndDate(null);
    setFilterSearch('');
  };

  const filteredLogs = filterSearch
    ? logs.filter((log) => {
        const haystack = [
          log.action,
          log.details,
          log.pcTag,
          log.userName,
          log.userEmail,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(filterSearch.toLowerCase());
      })
    : logs;

  const getActionColor = (action: string) => {
    switch (action) {
      case 'PC_CREATE': return 'success';
      case 'PC_EDIT': return 'info';
      case 'PC_DELETE': return 'error';
      case 'INCIDENT_CREATE': return 'warning';
      case 'INCIDENT_UPDATE': return 'secondary';
      case 'INCIDENT_RESOLVE': return 'success';
      case 'INCIDENT_DELETE': return 'error';
      case 'ACCESSORY_ADD': return 'primary';
      case 'ACCESSORY_EDIT': return 'info';
      case 'ACCESSORY_DELETE': return 'error';
      case 'ASSIGNMENT': return 'secondary';
      case 'QR_GENERATE': return 'primary';
      case 'QR_SCAN': return 'info';
      case 'upgrade': return 'success';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant={isMobile ? "h5" : "h4"} gutterBottom>
        Historial Global d\'Accions
      </Typography>

      <Paper sx={{ p: { xs: 1.5, md: 2 }, mb: 2 }}>
        <Stack direction={isMobile ? "column" : "row"} spacing={2} sx={{ mb: 2, flexWrap: isMobile ? 'nowrap' : 'wrap' }}>
          <FormControl size="small" sx={{ minWidth: isMobile ? undefined : 120 }} fullWidth={isMobile}>
            <InputLabel>Acción</InputLabel>
            <Select
              value={filterAction}
              label="Acción"
              onChange={(e) => setFilterAction(e.target.value)}
            >
              <MenuItem value="">Totes</MenuItem>
              <MenuItem value="PC_CREATE">Crear PC</MenuItem>
              <MenuItem value="PC_EDIT">Editar PC</MenuItem>
              <MenuItem value="PC_DELETE">Eliminar PC</MenuItem>
              <MenuItem value="INCIDENT_CREATE">Crear Incidència</MenuItem>
              <MenuItem value="INCIDENT_UPDATE">Actualitzar Incidència</MenuItem>
              <MenuItem value="INCIDENT_RESOLVE">Resoldre Incidència</MenuItem>
              <MenuItem value="INCIDENT_DELETE">Eliminar Incidència</MenuItem>
              <MenuItem value="ACCESSORY_ADD">Afegir Accessori</MenuItem>
              <MenuItem value="ACCESSORY_EDIT">Editar Accessori</MenuItem>
              <MenuItem value="ACCESSORY_DELETE">Eliminar Accessori</MenuItem>
              <MenuItem value="ASSIGNMENT">Assignació</MenuItem>
              <MenuItem value="QR_GENERATE">Generar QR</MenuItem>
              <MenuItem value="QR_SCAN">Escanejar QR</MenuItem>
              <MenuItem value="upgrade">Actualització</MenuItem>
            </Select>
          </FormControl>

          <TextField
            size="small"
            label="Usuari"
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            sx={{ minWidth: isMobile ? undefined : 120 }}
            fullWidth={isMobile}
          />

          <TextField
            size="small"
            label="Etiqueta PC"
            value={filterPcTag}
            onChange={(e) => setFilterPcTag(e.target.value)}
            sx={{ minWidth: isMobile ? undefined : 120 }}
            fullWidth={isMobile}
          />

          <DatePicker
            label="Des de"
            value={filterStartDate}
            onChange={setFilterStartDate}
            slotProps={{ textField: { size: 'small', sx: { minWidth: isMobile ? undefined : 140 }, fullWidth: isMobile } }}
          />

          <DatePicker
            label="Fins a"
            value={filterEndDate}
            onChange={setFilterEndDate}
            slotProps={{ textField: { size: 'small', sx: { minWidth: isMobile ? undefined : 140 }, fullWidth: isMobile } }}
          />

          <TextField
            size="small"
            label="Buscar"
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            sx={{ minWidth: isMobile ? undefined : 160 }}
            fullWidth={isMobile}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
            placeholder="Acción, usuario, detalle..."
          />

          <Button variant="outlined" onClick={clearFilters} size={isMobile ? "small" : "medium"} fullWidth={isMobile}>
            Netejar Filtres
          </Button>
        </Stack>
      </Paper>

      {isMobile ? (
        <Stack spacing={2}>
          {filteredLogs.map((log) => (
            <Card key={log.id}>
              <CardContent>
                <Stack spacing={1}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      📅 Data
                    </Typography>
                    <Typography variant="body2">
                      {log.timestamp.toLocaleString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Typography>
                  </Box>
                  
                  <Divider />
                  
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                      ⚡ Acció
                    </Typography>
                    <Chip label={log.action} color={getActionColor(log.action)} size="small" />
                  </Box>
                  
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      👤 Usuari
                    </Typography>
                    <Typography variant="body2">
                      {log.userName || log.userEmail || '-'}
                    </Typography>
                  </Box>
                  
                  {log.pcTag && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        💻 Etiqueta PC
                      </Typography>
                      <Typography variant="body2">
                        {log.pcTag}
                      </Typography>
                    </Box>
                  )}
                  
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      📝 Detalls
                    </Typography>
                    <Typography variant="body2">
                      {log.details}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Data</TableCell>
                <TableCell>Acció</TableCell>
                <TableCell>Usuari</TableCell>
                <TableCell>Etiqueta PC</TableCell>
                <TableCell>Detalls</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>{log.timestamp.toLocaleString('es-ES')}</TableCell>
                  <TableCell>
                    <Chip label={log.action} color={getActionColor(log.action)} size="small" />
                  </TableCell>
                  <TableCell>{log.userName || log.userEmail || '-'}</TableCell>
                  <TableCell>{log.pcTag || '-'}</TableCell>
                  <TableCell>{log.details}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <CircularProgress />
        </Box>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
        <Pagination
          count={page + (hasMore ? 1 : 0)}
          page={page}
          onChange={handlePageChange}
          disabled={loading}
        />
      </Box>
    </Box>
  );
};
