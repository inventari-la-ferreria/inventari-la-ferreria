import { Grid, TextField, MenuItem, Button, Box } from '@mui/material';
import { useForm, Controller } from 'react-hook-form';

export interface ReportFiltersData {
    deviceType?: string;
    status?: string;
    room?: string;
    responsible?: string;
    ram?: string;
    os?: string;
    startDate?: Date;
    endDate?: Date;
}

interface ReportFiltersProps {
    onFilterChange: (filters: ReportFiltersData) => void;
}

const DEVICE_TYPES = ['PC', 'Monitor', 'Portàtil', 'Tauleta', 'Projector', 'Impressora', 'Altres'];
const STATUS_OPTIONS = [
    { label: 'Operatiu', value: 'ok' },
    { label: 'Avariat', value: 'down' },
    { label: 'En reparació', value: 'maintenance' },
    { label: 'Baixa', value: 'retired' }
];

export default function ReportFilters({ onFilterChange }: ReportFiltersProps) {
    const { control, handleSubmit, reset } = useForm<ReportFiltersData>();

    const onSubmit = (data: ReportFiltersData) => {
        onFilterChange(data);
    };

    const handleClear = () => {
        reset();
        onFilterChange({});
    };

    return (
        <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mb: 4 }}>
            <Grid container spacing={2}>
                {/* @ts-ignore */}
                <Grid item xs={12} sm={6} md={3}>
                    <Controller
                        name="deviceType"
                        control={control}
                        defaultValue=""
                        render={({ field }) => (
                            <TextField
                                {...field}
                                select
                                fullWidth
                                label="Tipus de Dispositiu"
                                size="small"
                            >
                                <MenuItem value="">Tots</MenuItem>
                                {DEVICE_TYPES.map((type) => (
                                    <MenuItem key={type} value={type}>
                                        {type}
                                    </MenuItem>
                                ))}
                            </TextField>
                        )}
                    />
                </Grid>

                {/* @ts-ignore */}
                <Grid item xs={12} sm={6} md={3}>
                    <Controller
                        name="status"
                        control={control}
                        defaultValue=""
                        render={({ field }) => (
                            <TextField
                                {...field}
                                select
                                fullWidth
                                label="Estat"
                                size="small"
                            >
                                <MenuItem value="">Tots</MenuItem>
                                {STATUS_OPTIONS.map((status) => (
                                    <MenuItem key={status.value} value={status.value}>
                                        {status.label}
                                    </MenuItem>
                                ))}
                            </TextField>
                        )}
                    />
                </Grid>

                {/* @ts-ignore */}
                <Grid item xs={12} sm={6} md={3}>
                    <Controller
                        name="room"
                        control={control}
                        defaultValue=""
                        render={({ field }) => (
                            <TextField
                                {...field}
                                fullWidth
                                label="Aula / Espai"
                                size="small"
                                placeholder="Ex: A101"
                            />
                        )}
                    />
                </Grid>

                {/* @ts-ignore */}
                <Grid item xs={12} sm={6} md={3}>
                    <Controller
                        name="responsible"
                        control={control}
                        defaultValue=""
                        render={({ field }) => (
                            <TextField
                                {...field}
                                fullWidth
                                label="Responsable"
                                size="small"
                                placeholder="Nom del responsable"
                            />
                        )}
                    />
                </Grid>

                {/* @ts-ignore */}
                <Grid item xs={12} sm={6} md={3}>
                    <Controller
                        name="ram"
                        control={control}
                        defaultValue=""
                        render={({ field }) => (
                            <TextField
                                {...field}
                                fullWidth
                                label="RAM (GB)"
                                size="small"
                                placeholder="Ex: 8"
                            />
                        )}
                    />
                </Grid>

                {/* @ts-ignore */}
                <Grid item xs={12} sm={6} md={3}>
                    <Controller
                        name="os"
                        control={control}
                        defaultValue=""
                        render={({ field }) => (
                            <TextField
                                {...field}
                                fullWidth
                                label="Sistema Operatiu"
                                size="small"
                                placeholder="Ex: Windows 10"
                            />
                        )}
                    />
                </Grid>

                {/* @ts-ignore */}
                <Grid item xs={12} sm={6} md={3}>
                    <Controller
                        name="startDate"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                fullWidth
                                type="date"
                                label="Data Inici (Alta)"
                                size="small"
                                InputLabelProps={{ shrink: true }}
                            />
                        )}
                    />
                </Grid>

                {/* @ts-ignore */}
                <Grid item xs={12} sm={6} md={3}>
                    <Controller
                        name="endDate"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                fullWidth
                                type="date"
                                label="Data Fi (Alta)"
                                size="small"
                                InputLabelProps={{ shrink: true }}
                            />
                        )}
                    />
                </Grid>

                {/* @ts-ignore */}
                <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                    <Button variant="outlined" onClick={handleClear}>
                        Netejar
                    </Button>
                    <Button variant="contained" type="submit">
                        Aplicar Filtres
                    </Button>
                </Grid>
            </Grid>
        </Box>
    );
}
