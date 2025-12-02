import {
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    IconButton,
    Tooltip,
    Typography,
    Box,
    Card,
    CardContent,
    CardActions,
    Stack,
    Divider,
    useMediaQuery
} from '@mui/material';
import { Visibility } from '@mui/icons-material';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';
import type { Asset } from '../../../shared/types';
import { toDate } from '../../../utils/dates';

interface ReportResultsTableProps {
    results: Asset[];
}

const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
        case 'OK': 
        case 'OPERATIU':
            return 'success';
        case 'BROKEN':
        case 'DOWN':
        case 'AVARIAT':
            return 'error';
        case 'REPAIR':
        case 'MAINTENANCE':
        case 'EN REPARACIÓ':
            return 'warning';
        case 'MISSING':
        case 'RETIRED':
        case 'BAIXA':
            return 'default';
        case 'OBSOLETE':
            return 'default';
        default: return 'default';
    }
};

const getStatusLabel = (status: string) => {
    switch (status.toLowerCase()) {
        case 'ok': return 'Operatiu';
        case 'broken': return 'Avariat';
        case 'down': return 'Avariat';
        case 'repair': return 'En reparació';
        case 'maintenance': return 'En reparació';
        case 'missing': return 'Desaparegut';
        case 'retired': return 'Baixa';
        case 'obsolete': return 'Obsolet';
        default: return status;
    }
};

export const ReportResultsTable = ({ results }: ReportResultsTableProps) => {
    const navigate = useNavigate();
    const isMobile = useMediaQuery('(max-width:480px)');

    if (results.length === 0) {
        return (
            <Box sx={{ p: 4, textAlign: 'center', bgcolor: 'background.paper', borderRadius: 2 }}>
                <Typography color="textSecondary">No s'han trobat resultats amb els filtres seleccionats.</Typography>
            </Box>
        );
    }

    const isPc = (item: any) => 'isPc' in item && item.isPc;

    if (isMobile) {
        return (
            <Stack spacing={2}>
                {results.map((item) => {
                    const isPC = isPc(item);
                    const asset = item as any;
                    
                    return (
                        <Card key={asset.id}>
                            <CardContent>
                                <Stack spacing={1}>
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            ID SACE
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontFamily: 'monospace', fontWeight: 500 }}>
                                            {isPC ? asset.saceNumber || asset.tag : asset.saceId}
                                        </Typography>
                                    </Box>
                                    
                                    <Divider />
                                    
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            🏷️ Tipus
                                        </Typography>
                                        <Typography variant="body2">
                                            {isPC ? 'PC' : asset.deviceType}
                                        </Typography>
                                    </Box>
                                    
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            💻 Marca / Model
                                        </Typography>
                                        <Typography variant="body2">
                                            {isPC ? asset.brand_model : `${asset.brand} ${asset.model}`}
                                        </Typography>
                                    </Box>
                                    
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            📍 Ubicació
                                        </Typography>
                                        <Typography variant="body2">
                                            {isPC ? asset.location : asset.room}
                                        </Typography>
                                        {!isPC && asset.building && (
                                            <Typography variant="caption" display="block" color="textSecondary">
                                                {asset.building}
                                            </Typography>
                                        )}
                                    </Box>
                                    
                                    <Box>
                                        <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                                            Estat
                                        </Typography>
                                        <Chip
                                            label={getStatusLabel(asset.status)}
                                            color={getStatusColor(asset.status) as any}
                                            size="small"
                                            variant="outlined"
                                        />
                                    </Box>
                                    
                                    <Box>
                                        <Typography variant="caption" color="text.secondary">
                                            📅 Data Alta
                                        </Typography>
                                        <Typography variant="body2">
                                            {asset.createdAt ? format(toDate(asset.createdAt), 'dd/MM/yyyy', { locale: es }) : '-'}
                                        </Typography>
                                    </Box>
                                </Stack>
                            </CardContent>
                            <CardActions sx={{ justifyContent: 'center' }}>
                                <IconButton
                                    size="small"
                                    onClick={() => navigate(isPC ? `/pcs/${asset.id}` : `/assets/${asset.id}`)}
                                    color="primary"
                                    sx={{ gap: 1 }}
                                >
                                    <Visibility fontSize="small" />
                                    <Typography variant="caption">Veure</Typography>
                                </IconButton>
                            </CardActions>
                        </Card>
                    );
                })}
            </Stack>
        );
    }

    return (
        <TableContainer component={Paper} sx={{ boxShadow: 1, borderRadius: 2 }}>
            <Table size="small">
                <TableHead>
                    <TableRow sx={{ bgcolor: 'action.hover' }}>
                        <TableCell>ID SACE</TableCell>
                        <TableCell>Tipus</TableCell>
                        <TableCell>Marca / Model</TableCell>
                        <TableCell>Ubicació</TableCell>
                        <TableCell>Estat</TableCell>
                        <TableCell>Data Alta</TableCell>
                        <TableCell align="right">Accions</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {results.map((item) => {
                        const isPC = isPc(item);
                        const asset = item as any;
                        
                        return (
                            <TableRow key={asset.id} hover>
                                <TableCell sx={{ fontFamily: 'monospace', fontWeight: 500 }}>
                                    {isPC ? asset.saceNumber || asset.tag : asset.saceId}
                                </TableCell>
                                <TableCell>{isPC ? 'PC' : asset.deviceType}</TableCell>
                                <TableCell>
                                    {isPC ? asset.brand_model : `${asset.brand} ${asset.model}`}
                                </TableCell>
                                <TableCell>
                                    {isPC ? asset.location : asset.room}
                                    {!isPC && asset.building && (
                                        <Typography variant="caption" display="block" color="textSecondary">
                                            {asset.building}
                                        </Typography>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        label={getStatusLabel(asset.status)}
                                        color={getStatusColor(asset.status) as any}
                                        size="small"
                                        variant="outlined"
                                    />
                                </TableCell>
                                <TableCell>
                                    {asset.createdAt ? format(toDate(asset.createdAt), 'dd/MM/yyyy', { locale: es }) : '-'}
                                </TableCell>
                                <TableCell align="right">
                                    <Tooltip title="Veure detalls">
                                        <IconButton
                                            size="small"
                                            onClick={() => navigate(isPC ? `/pcs/${asset.id}` : `/assets/${asset.id}`)}
                                            color="primary"
                                        >
                                            <Visibility fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </TableContainer>
    );
};
