import React, { useState } from 'react';
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Switch,
    FormControlLabel,
    Alert,
    Typography,
    Box,
    CircularProgress
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { setExamModeForClassroom } from '../../../services/pcs';
import { useAuth } from '../../auth/useAuth';

interface ExamModeDialogProps {
    open: boolean;
    onClose: () => void;
}

export const ExamModeDialog: React.FC<ExamModeDialogProps> = ({ open, onClose }) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [selectedClassroom, setSelectedClassroom] = useState<string>('');
    const [examModeEnabled, setExamModeEnabled] = useState<boolean>(false);
    const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

    // Fetch classrooms
    const { data: classrooms = [], isLoading } = useQuery({
        queryKey: ['classrooms'],
        queryFn: async () => {
            const q = query(collection(db, 'classrooms'), orderBy('name'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
        },
        enabled: open,
    });

    const mutation = useMutation({
        mutationFn: async () => {
            if (!selectedClassroom || !user) throw new Error('Faltan datos');
            await setExamModeForClassroom(selectedClassroom, examModeEnabled, user.uid);
        },
        onSuccess: () => {
            setNotification({ type: 'success', message: `Modo Examen ${examModeEnabled ? 'ACTIVADO' : 'DESACTIVADO'} para ${selectedClassroom}` });
            queryClient.invalidateQueries({ queryKey: ['pcs'] });
            // Reset after delay or keep open? Let's keep open to show success
            setTimeout(() => {
                onClose();
                setNotification(null);
                setSelectedClassroom('');
            }, 2000);
        },
        onError: (error) => {
            console.error('Error setting exam mode:', error);
            setNotification({ type: 'error', message: 'Error al actualizar el modo examen' });
        }
    });

    const handleClose = () => {
        setNotification(null);
        setSelectedClassroom('');
        onClose();
    };

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle>Gestión de Modo Examen en Aula</DialogTitle>
            <DialogContent>
                <DialogContentText sx={{ mb: 3 }}>
                    Activa o desactiva el bloqueo de sitios de IA para todos los ordenadores de un aula específica.
                </DialogContentText>

                {notification && (
                    <Alert severity={notification.type} sx={{ mb: 2 }}>
                        {notification.message}
                    </Alert>
                )}

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <FormControl fullWidth disabled={isLoading}>
                        <InputLabel>Seleccionar Aula</InputLabel>
                        <Select
                            value={selectedClassroom}
                            label="Seleccionar Aula"
                            onChange={(e) => setSelectedClassroom(e.target.value)}
                        >
                            {isLoading ? (
                                <MenuItem disabled><CircularProgress size={20} /></MenuItem>
                            ) : (
                                classrooms.map((classroom) => (
                                    <MenuItem key={classroom.id} value={classroom.name}>
                                        {classroom.name}
                                    </MenuItem>
                                ))
                            )}
                        </Select>
                    </FormControl>

                    <FormControlLabel
                        control={
                            <Switch
                                checked={examModeEnabled}
                                onChange={(e) => setExamModeEnabled(e.target.checked)}
                                color="error"
                            />
                        }
                        label={
                            <Typography color={examModeEnabled ? 'error' : 'textPrimary'} fontWeight={examModeEnabled ? 'bold' : 'normal'}>
                                {examModeEnabled ? 'ACTIVAR BLOQUEO (Modo Examen)' : 'DESACTIVAR BLOQUEO (Acceso Libre)'}
                            </Typography>
                        }
                    />
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose}>Cancelar</Button>
                <Button
                    onClick={() => mutation.mutate()}
                    variant="contained"
                    color={examModeEnabled ? "error" : "primary"}
                    disabled={!selectedClassroom || mutation.isPending}
                >
                    {mutation.isPending ? 'Aplicando...' : 'Aplicar Cambios'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
