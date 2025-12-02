import { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Paper,
    Alert,
    CircularProgress,
    Container,
    Stack,
    Button,
    useMediaQuery
} from '@mui/material';
import { Download as DownloadIcon } from '@mui/icons-material';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { docToAsset } from '../../../services/assets';
import type { Asset, AssetSpecs, Pc } from '../../../shared/types';
import ReportFilters from '../components/ReportFilters';
import { ReportResultsTable } from '../components/ReportResultsTable';
import { exportToPDF, exportToExcel, exportToCSV } from '../../../utils/exportUtils';

// Tipo combinado para mostrar en la tabla
type CombinedItem = Asset | (Pc & { isPc: true });

// Helper to safely get specs properties
const getSpecValue = (specs: AssetSpecs | undefined, key: string): string | number => {
    if (!specs) return '';
    return (specs as any)[key] || '';
};

// Helper para convertir PC a formato compatible con Asset
const pcToAssetFormat = (pc: Pc): CombinedItem => {
    return {
        ...pc,
        isPc: true,
        deviceType: 'PC' as any,
        status: pc.status as any,
        room: pc.location,
        specs: {
            cpu: pc.cpu,
            gpu: pc.gpu || '',
            ramGB: pc.ram_gb,
            storage: `${pc.storage_capacity_gb}GB ${pc.storage_type}`,
            os: '',
            model: pc.brand_model
        } as any
    } as CombinedItem;
};

export default function AdvancedReportsPage() {
    const isMobile = useMediaQuery('(max-width:480px)');
    const [loading, setLoading] = useState(false);
    const [items, setItems] = useState<CombinedItem[]>([]);
    const [filteredItems, setFilteredItems] = useState<CombinedItem[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [filters, setFilters] = useState<any>({});

    // Cargar todos los activos y PCs al inicio
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                
                // Cargar Assets
                const assetsQuery = query(collection(db, 'assets'), orderBy('createdAt', 'desc'));
                const assetsSnapshot = await getDocs(assetsQuery);
                const fetchedAssets = assetsSnapshot.docs
                    .map(doc => docToAsset(doc))
                    .filter((a): a is Asset => a !== null);

                // Cargar PCs
                const pcsQuery = query(collection(db, 'pcs'), orderBy('createdAt', 'desc'));
                const pcsSnapshot = await getDocs(pcsQuery);
                const fetchedPcs = pcsSnapshot.docs.map(doc => {
                    const data = doc.data();
                    return pcToAssetFormat({
                        id: doc.id,
                        tag: data.tag || '',
                        status: data.status || 'ok',
                        location: data.location || '',
                        owner: data.owner || '',
                        cpu: data.cpu || '',
                        gpu: data.gpu,
                        ram_gb: data.ram_gb || 0,
                        storage_capacity_gb: data.storage_capacity_gb || 0,
                        storage_type: data.storage_type || '',
                        brand_model: data.brand_model || '',
                        qrPath: data.qrPath,
                        saceNumber: data.saceNumber,
                        createdAt: data.createdAt?.toDate?.() || null,
                        updatedAt: data.updatedAt?.toDate?.() || null
                    });
                });

                const combined = [...fetchedAssets, ...fetchedPcs];
                setItems(combined);
                setFilteredItems(combined);
            } catch (err) {
                console.error('Error carregant dades:', err);
                setError('Error carregant les dades. Si us plau, torna-ho a provar.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    // Aplicar filtros en cliente
    useEffect(() => {
        let result = [...items];

        if (filters.deviceType) {
            // Si el filtro es 'PC', mostrar solo PCs, sino mostrar assets del tipo seleccionado
            if (filters.deviceType === 'PC') {
                result = result.filter(item => 'isPc' in item && item.isPc);
            } else {
                result = result.filter(item => !('isPc' in item) && (item as Asset).deviceType === filters.deviceType);
            }
        }

        if (filters.status) {
            result = result.filter(a => a.status === filters.status);
        }

        if (filters.room) {
            const roomFilter = filters.room.toLowerCase();
            result = result.filter(a => {
                const location = ('isPc' in a) ? (a as any).location : (a as Asset).room;
                return (location || '').toLowerCase().includes(roomFilter);
            });
        }

        if (filters.responsible) {
            const respFilter = filters.responsible.toLowerCase();
            result = result.filter(a => (a.owner || '').toLowerCase().includes(respFilter));
        }

        if (filters.ram) {
            result = result.filter(a => {
                if ('isPc' in a) {
                    // Para PCs, usar ram_gb directamente
                    return String((a as any).ram_gb).includes(filters.ram);
                } else {
                    // Para Assets, usar specs.ramGB
                    const ram = getSpecValue((a as Asset).specs, 'ramGB');
                    return String(ram).includes(filters.ram);
                }
            });
        }

        if (filters.os) {
            const osFilter = filters.os.toLowerCase();
            result = result.filter(a => {
                const os = getSpecValue((a as Asset).specs, 'os');
                return String(os).toLowerCase().includes(osFilter);
            });
        }

        if (filters.startDate) {
            const start = new Date(filters.startDate);
            result = result.filter(a => a.createdAt && a.createdAt >= start);
        }

        if (filters.endDate) {
            const end = new Date(filters.endDate);
            end.setHours(23, 59, 59, 999);
            result = result.filter(a => a.createdAt && a.createdAt <= end);
        }

        setFilteredItems(result);
    }, [filters, items]);

    const handleFilterChange = (newFilters: any) => {
        setFilters(newFilters);
    };

    const handleExport = (type: 'pdf' | 'excel' | 'csv') => {
        if (type === 'pdf') exportToPDF(filteredItems as Asset[], filters);
        if (type === 'excel') exportToExcel(filteredItems as Asset[]);
        if (type === 'csv') exportToCSV(filteredItems as Asset[]);
    };

    return (
        <Container maxWidth="xl" sx={{ mt: { xs: 2, md: 4 }, mb: { xs: 2, md: 4 }, px: { xs: 2, md: 3 } }}>
            <Stack spacing={2} mb={3}>
                <Typography variant={isMobile ? "h5" : "h4"} component="h1">
                    Informes Avançats
                </Typography>
                <Stack direction={isMobile ? "column" : "row"} spacing={1} flexWrap="wrap" useFlexGap>
                    <Button
                        variant="outlined"
                        startIcon={!isMobile && <DownloadIcon />}
                        onClick={() => handleExport('csv')}
                        disabled={filteredItems.length === 0}
                        size={isMobile ? "small" : "medium"}
                        fullWidth={isMobile}
                    >
                        {isMobile ? '↓ CSV' : 'CSV'}
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={!isMobile && <DownloadIcon />}
                        onClick={() => handleExport('excel')}
                        disabled={filteredItems.length === 0}
                        size={isMobile ? "small" : "medium"}
                        fullWidth={isMobile}
                    >
                        {isMobile ? '↓ Excel' : 'Excel'}
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={!isMobile && <DownloadIcon />}
                        onClick={() => handleExport('pdf')}
                        disabled={filteredItems.length === 0}
                        size={isMobile ? "small" : "medium"}
                        fullWidth={isMobile}
                    >
                        {isMobile ? '↓ PDF' : 'PDF'}
                    </Button>
                </Stack>
            </Stack>

            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            <ReportFilters onFilterChange={handleFilterChange} />

            {loading ? (
                <Box display="flex" justifyContent="center" p={4}>
                    <CircularProgress />
                </Box>
            ) : (
                <Paper sx={{ mt: 3, p: { xs: 1, md: 2 }, overflow: 'auto' }}>
                    <Box mb={2}>
                        <Typography variant="subtitle1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', md: '1rem' } }}>
                            Resultats: {filteredItems.length} actius trobats
                        </Typography>
                    </Box>
                    <ReportResultsTable results={filteredItems as Asset[]} />
                </Paper>
            )}
        </Container>
    );
}
