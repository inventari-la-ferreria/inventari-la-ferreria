import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  type ChipProps,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import {
  Edit as EditIcon,
  Print as PrintIcon,
  QrCode as QrIcon,
  QrCodeScanner as QrScannerIcon,
  Search as SearchIcon,
  Visibility as ViewIcon,
  Download as DownloadIcon,
  School as SchoolIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Timestamp, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import type { Pc } from '../../../shared/types';
import { useAuth } from '../../auth/useAuth';
import { PcFormDialog } from '../components/PcFormDialogClean';
import { QrScanner } from '../components/QrScanner';
import { QrViewerDialog } from '../components/QrViewerDialog';
import { generatePcReport } from '../../../services/pcReport';
import { downloadAllQrs } from '../../../services/bulkQr';
import { ExamModeDialog } from '../components/ExamModeDialog';

const PAGE_SIZE = 10;

const getStatusColor = (status: Pc['status']): ChipProps['color'] => {
  switch (status) {
    case 'ok':
      return 'success';
    case 'maintenance':
      return 'warning';
    case 'down':
      return 'error';
    default:
      return 'default';
  }
};

const formatDate = (value?: Date | string | null) => {
  if (!value) return 'Sense dades';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? 'Sense dades' : date.toLocaleDateString();
};

const getAgentVersion = (pc: Pc) => {
  if (!pc.updateStatus?.message) return null;
  const msg = pc.updateStatus.message;
  // Try to extract version "vX.X.X"
  const match = msg.match(/v\d+\.\d+\.\d+/);
  if (match) return match[0];
  return msg;
};

type FirestorePc = Omit<Pc, 'createdAt' | 'updatedAt'> & {
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
};

export const PcsListPage = () => {
  const runningProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMobile = useMediaQuery('(max-width:480px)');
  const canManage = user?.role === 'admin' || user?.role === 'operator';

  const [page, setPage] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedPc, setSelectedPc] = useState<Pc | undefined>(undefined);
  const [isQrViewerOpen, setIsQrViewerOpen] = useState(false);
  const [selectedQrPc, setSelectedQrPc] = useState<Pc | undefined>(undefined);
  const [isExamModeDialogOpen, setIsExamModeDialogOpen] = useState(false);

  const { data: pcs = [], isLoading } = useQuery({
    queryKey: ['pcs'],
    queryFn: async () => {
      const snapshot = await getDocs(query(collection(db, 'pcs'), orderBy('tag')));
      // DEBUG: mostrar info cruda de la consulta
      // eslint-disable-next-line no-console
      console.debug('[debug] fetched pcs snapshot size=', snapshot.size, 'ids=', snapshot.docs.map(d => d.id));
      return snapshot.docs.map((docItem) => {
        const data = docItem.data() as FirestorePc;
        return {
          ...data,
          id: docItem.id,
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt ?? null,
          updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : data.updatedAt ?? null,
        } as Pc;
      });
    },
  });

  const filteredPcs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return pcs;
    }

    return pcs.filter((pc) =>
      [pc.tag, pc.location, pc.owner, (pc as any).saceNumber]
        .map((value) => (value ?? '').toLowerCase())
        .some((value) => value.includes(term))
    );
  }, [pcs, searchTerm]);

  const paginatedPcs = useMemo(() => {
    const start = page * PAGE_SIZE;
    return filteredPcs.slice(start, start + PAGE_SIZE);
  }, [filteredPcs, page]);

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  const handleViewPc = (id: string) => {
    navigate(`/pcs/${id}`);
  };

  const handleEditPc = (pc: Pc) => {
    setSelectedPc(pc);
    setIsFormOpen(true);
  };

  const handleOpenQr = (pc: Pc) => {
    setSelectedQrPc(pc);
    setIsQrViewerOpen(true);
  };

  const handlePrintReport = async (pc: Pc) => {
    try {
      await generatePcReport(pc);
    } catch (error) {
      console.error('Error generant informe:', error);
    }
  };

  const handleDownloadAllQrs = async () => {
    try {
      const pcsData = filteredPcs.map(pc => ({ id: pc.id, tag: pc.tag }));
      await downloadAllQrs(pcsData);
    } catch (error) {
      console.error('Error descarregant QRs:', error);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Debug: mostrar projectId solo en desarrollo */}
      {import.meta.env.DEV && (
        <Box sx={{ position: 'fixed', right: 12, bottom: 12, bgcolor: 'background.paper', p: 1, borderRadius: 1, boxShadow: 2, zIndex: 9999 }}>
          <Typography variant="caption">Firebase project: {runningProjectId}</Typography>
        </Box>
      )}
      <Stack spacing={2}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Equips
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Gestiona i consulta el llistat complet d'equips registrats.
          </Typography>
        </Box>

        <TextField
          size="small"
          fullWidth
          placeholder={isMobile ? "Cercar equip..." : "Cercar per tag, ubicació, responsable o núm. SACE"}
          value={searchTerm}
          onChange={handleSearchChange}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={handleDownloadAllQrs}
            disabled={filteredPcs.length === 0}
            size={isMobile ? "small" : "medium"}
          >
            {isMobile ? 'QRs' : 'Descarregar QRs'}
          </Button>
          <Button
            variant="outlined"
            startIcon={<QrScannerIcon />}
            onClick={() => setIsQrScannerOpen(true)}
            size={isMobile ? "small" : "medium"}
          >
            {isMobile ? 'Escanejar' : 'Escanejar QR'}
          </Button>
          {canManage && (
            <Button
              variant="contained"
              onClick={() => setIsFormOpen(true)}
              size={isMobile ? "small" : "medium"}
            >
              + {isMobile ? 'Nou' : 'Nou equip'}
            </Button>
          )}
          {canManage && (
            <Button
              variant="outlined"
              color="error"
              startIcon={<SchoolIcon />}
              onClick={() => setIsExamModeDialogOpen(true)}
              size={isMobile ? "small" : "medium"}
            >
              {isMobile ? 'Examen' : 'Modo Examen'}
            </Button>
          )}
        </Stack>
      </Stack>

      <QrScanner open={isQrScannerOpen} onClose={() => setIsQrScannerOpen(false)} />

      <PcFormDialog
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedPc(undefined);
        }}
        pc={selectedPc}
        onSuccess={() => {
          setIsFormOpen(false);
          setSelectedPc(undefined);
        }}
      />

      {selectedQrPc && (
        <QrViewerDialog
          open={isQrViewerOpen}
          onClose={() => {
            setIsQrViewerOpen(false);
            setSelectedQrPc(undefined);
          }}
          pcId={selectedQrPc.id}
          pcTag={selectedQrPc.tag}
          qrPath={selectedQrPc.qrPath}
        />
      )}

      <ExamModeDialog
        open={isExamModeDialogOpen}
        onClose={() => setIsExamModeDialogOpen(false)}
      />

      {/* Vista móvil - Cards */}
      {isMobile ? (
        <Stack spacing={2}>
          {isLoading
            ? Array.from({ length: 5 }).map((_, index) => (
              <Card key={index}>
                <CardContent>
                  <Skeleton variant="text" width="60%" height={32} />
                  <Skeleton variant="text" width="40%" />
                  <Skeleton variant="text" width="80%" />
                </CardContent>
              </Card>
            ))
            : paginatedPcs.map((pc) => (
              <Card key={pc.id} sx={{ cursor: 'pointer' }} onClick={() => handleViewPc(pc.id)}>
                <CardContent>
                  <Stack spacing={1}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="h6" component="div">
                        {pc.tag}
                      </Typography>
                      <Chip
                        label={pc.status.toUpperCase()}
                        color={getStatusColor(pc.status)}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      📍 {pc.location}
                    </Typography>
                    {pc.owner && (
                      <Typography variant="body2" color="text.secondary">
                        👤 {pc.owner}
                      </Typography>
                    )}
                    {pc.updateStatus?.message && (
                      <Typography variant="body2" color="text.secondary">
                        🤖 Agent: {getAgentVersion(pc)}
                      </Typography>
                    )}
                    <Typography variant="caption" color="text.secondary">
                      Actualitzat: {formatDate(pc.updatedAt ?? pc.createdAt)}
                    </Typography>
                  </Stack>
                </CardContent>
                <Divider />
                <CardActions sx={{ justifyContent: 'flex-end', px: 2 }}>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenQr(pc);
                    }}
                    title="Veure QR"
                  >
                    <QrIcon />
                  </IconButton>
                  {canManage && (
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditPc(pc);
                      }}
                      title="Editar"
                    >
                      <EditIcon />
                    </IconButton>
                  )}
                  {canManage && (
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrintReport(pc);
                      }}
                      title="Generar informe"
                    >
                      <PrintIcon />
                    </IconButton>
                  )}
                </CardActions>
              </Card>
            ))}
          {!isLoading && paginatedPcs.length === 0 && (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No s'han trobat equips que coincideixin amb la cerca.
              </Typography>
            </Paper>
          )}
        </Stack>
      ) : (
        /* Vista desktop - Tabla */
        <Paper sx={{ overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Etiqueta</TableCell>
                  <TableCell>Estat</TableCell>
                  <TableCell>Ubicació</TableCell>
                  <TableCell>Responsable</TableCell>
                  <TableCell>Agent</TableCell>
                  <TableCell>Actualitzat</TableCell>
                  <TableCell align="right">Accions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading
                  ? Array.from({ length: PAGE_SIZE }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Skeleton variant="text" width={120} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="rounded" width={80} height={32} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="text" width={140} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="text" width={140} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="text" width={80} />
                      </TableCell>
                      <TableCell>
                        <Skeleton variant="text" width={100} />
                      </TableCell>
                      <TableCell align="right">
                        <Skeleton variant="text" width={120} />
                      </TableCell>
                    </TableRow>
                  ))
                  : paginatedPcs.map((pc) => (
                    <TableRow key={pc.id} hover>
                      <TableCell>{pc.tag}</TableCell>
                      <TableCell>
                        <Chip label={(pc.status || 'desconocido').toUpperCase()} color={getStatusColor(pc.status)} size="small" sx={{ fontWeight: 600 }} />
                      </TableCell>
                      <TableCell>{pc.location}</TableCell>
                      <TableCell>{pc.owner}</TableCell>
                      <TableCell>
                        {getAgentVersion(pc) ? (
                          <Chip
                            label={getAgentVersion(pc)}
                            size="small"
                            variant="outlined"
                            color="info"
                          />
                        ) : (
                          <Typography variant="caption" color="text.secondary">-</Typography>
                        )}
                      </TableCell>
                      <TableCell>{formatDate(pc.updatedAt ?? pc.createdAt)}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => handleViewPc(pc.id)} title="Veure detalls">
                          <ViewIcon />
                        </IconButton>
                        {canManage && (
                          <IconButton size="small" onClick={() => handleEditPc(pc)} title="Editar">
                            <EditIcon />
                          </IconButton>
                        )}
                        <IconButton size="small" onClick={() => handleOpenQr(pc)} title="Veure QR">
                          <QrIcon />
                        </IconButton>
                        {canManage && (
                          <IconButton size="small" onClick={() => handlePrintReport(pc)} title="Imprimir informe">
                            <PrintIcon />
                          </IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}

                {!isLoading && paginatedPcs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <Typography variant="body2" color="text.secondary" sx={{ py: 4 }}>
                        No s'han trobat equips que coincideixin amb la cerca.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={filteredPcs.length}
            rowsPerPage={PAGE_SIZE}
            rowsPerPageOptions={[PAGE_SIZE]}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={() => undefined}
          />
        </Paper>
      )}

      {/* Paginación para móvil */}
      {isMobile && (
        <Paper>
          <TablePagination
            component="div"
            count={filteredPcs.length}
            rowsPerPage={PAGE_SIZE}
            rowsPerPageOptions={[PAGE_SIZE]}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={() => undefined}
          />
        </Paper>
      )}
    </Box>
  );
};



