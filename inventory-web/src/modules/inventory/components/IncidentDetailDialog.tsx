import { useState } from 'react';
import {
    Box,
    Typography,
    Button,
    Stack,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
    TextField,
} from '@mui/material';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Incident } from '../../../shared/types';
import { addIncidentComment, toggleMeToo } from '../../../services/incidents';
import { logAction } from '../../../services/logs';
import { useAuth } from '../../auth/useAuth';
import { toDate } from '../../../utils/dates';

interface IncidentDetailDialogProps {
    open: boolean;
    onClose: () => void;
    incident: Incident | null;
    pcId?: string; // Optional, as it might be a classroom incident
    classroomId?: string; // Optional
    onUpdate?: () => void; // Callback to refresh data
}

export function IncidentDetailDialog({ open, onClose, incident, pcId, classroomId, onUpdate }: IncidentDetailDialogProps) {
    const [imageLoading, setImageLoading] = useState<Record<string, boolean>>({});
    const [imageError, setImageError] = useState<Record<string, boolean>>({});

    if (!incident) return null;

    // Determine parent ID for API calls
    const parentId = pcId || classroomId || incident.pcId || incident.classroomId;

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper">
            <DialogTitle>Detall de la incidència</DialogTitle>
            <DialogContent>
                <Stack spacing={2}>
                    <Typography variant="h6">{incident.title}</Typography>
                    <Typography color="text.secondary">
                        Creada el {format(toDate(incident.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}
                    </Typography>
                    <Typography>{incident.description}</Typography>

                    {/* Imatges adjuntes */}
                    {(incident.attachments?.length || incident.imageUrl || incident.driveFileId) && (
                        <Box>
                            <Typography variant="subtitle2" gutterBottom>Imatges adjuntes</Typography>
                            <Stack spacing={2}>
                                {/* Legacy single image support */}
                                {(incident.imageUrl || incident.driveFileId) && !incident.attachments?.length && (
                                    <Box
                                        sx={{
                                            position: 'relative',
                                            width: '100%',
                                            borderRadius: 2,
                                            overflow: 'hidden',
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            backgroundColor: 'background.paper',
                                        }}
                                    >
                                        <Box
                                            component="img"
                                            src={incident.driveFileId
                                                ? `https://drive.google.com/thumbnail?id=${incident.driveFileId}&sz=w1000`
                                                : incident.imageUrl}
                                            alt="Incident"
                                            sx={{
                                                width: '100%',
                                                maxHeight: 500,
                                                objectFit: 'contain',
                                                cursor: 'pointer',
                                            }}
                                            onClick={() => window.open(incident.driveFileId
                                                ? `https://drive.google.com/file/d/${incident.driveFileId}/view`
                                                : incident.imageUrl, '_blank')}
                                        />
                                    </Box>
                                )}

                                {/* Attachments support */}
                                {incident.attachments?.map((attachment) => (
                                    <Box
                                        key={attachment.id}
                                        sx={{
                                            position: 'relative',
                                            width: '100%',
                                            borderRadius: 2,
                                            overflow: 'hidden',
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            backgroundColor: 'background.paper',
                                        }}
                                    >
                                        {/* Loading spinner */}
                                        {(imageLoading[attachment.id] !== false) && !imageError[attachment.id] && (
                                            <Box
                                                sx={{
                                                    position: 'absolute',
                                                    top: '50%',
                                                    left: '50%',
                                                    transform: 'translate(-50%, -50%)',
                                                    zIndex: 1,
                                                }}
                                            >
                                                <CircularProgress />
                                            </Box>
                                        )}

                                        {/* Imagen */}
                                        {!imageError[attachment.id] ? (
                                            <Box
                                                component="img"
                                                src={`https://drive.google.com/thumbnail?id=${attachment.fileId}&sz=w1000`}
                                                alt={attachment.fileName}
                                                onLoad={() => setImageLoading(prev => ({ ...prev, [attachment.id]: false }))}
                                                onError={() => {
                                                    setImageLoading(prev => ({ ...prev, [attachment.id]: false }));
                                                    setImageError(prev => ({ ...prev, [attachment.id]: true }));
                                                }}
                                                sx={{
                                                    width: '100%',
                                                    maxHeight: 500,
                                                    objectFit: 'contain',
                                                    display: imageLoading[attachment.id] !== false ? 'none' : 'block',
                                                    cursor: 'pointer',
                                                }}
                                                onClick={() => window.open(`https://drive.google.com/file/d/${attachment.fileId}/view`, '_blank')}
                                            />
                                        ) : (
                                            <Box
                                                sx={{
                                                    width: '100%',
                                                    height: 200,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    backgroundColor: 'action.hover',
                                                }}
                                            >
                                                <Typography color="text.secondary">
                                                    Error carregant la imatge
                                                </Typography>
                                            </Box>
                                        )}

                                        {/* Nombre del archivo */}
                                        <Box sx={{ p: 1, backgroundColor: 'action.hover' }}>
                                            <Typography variant="caption" color="text.secondary">
                                                {attachment.fileName}
                                            </Typography>
                                        </Box>
                                    </Box>
                                ))}
                            </Stack>
                        </Box>
                    )}

                    {/* Comentaris simples */}
                    {parentId && (
                        <Box>
                            <Typography variant="subtitle2" gutterBottom>Afegir comentari</Typography>
                            <AddComment parentId={parentId} incident={incident} onAdded={onUpdate} />
                        </Box>
                    )}
                </Stack>
            </DialogContent >
            <DialogActions>
                <Button onClick={onClose}>Tancar</Button>
            </DialogActions>
        </Dialog >
    );
}

function AddComment({ parentId, incident, onAdded }: { parentId: string; incident: Incident; onAdded?: () => void }) {
    const { user } = useAuth();
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);

    const submit = async () => {
        if (!user || !text.trim()) return;
        try {
            setSending(true);
            await addIncidentComment(parentId, incident.id, text.trim(), { uid: user.uid, displayName: user.displayName || user.email || undefined });
            await toggleMeToo(parentId, incident.id, user.uid); // Marca interés automáticamente

            // Registrar en logs
            await logAction(
                { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
                'INCIDENT_COMMENT',
                `Comentari afegit a incidència: "${incident.title}"`,
                parentId
            );

            setText('');
            if (onAdded) onAdded();
        } catch (e) {
            console.error('Error afegint comentari:', e);
        } finally {
            setSending(false);
        }
    };

    return (
        <Stack spacing={1}>
            <TextField
                label="Comentari"
                value={text}
                onChange={e => setText(e.target.value)}
                multiline
                rows={3}
                fullWidth
            />
            <Button variant="contained" onClick={submit} disabled={sending || !text.trim()}>
                {sending ? 'Enviant...' : 'Afegir'}
            </Button>
        </Stack>
    );
}
