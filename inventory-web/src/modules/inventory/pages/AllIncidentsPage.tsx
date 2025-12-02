import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, CardActions, Button, Dialog, DialogTitle, DialogContent, DialogActions, useMediaQuery, Stack } from '@mui/material';
import { collectionGroup, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import type { Incident } from '../../../shared/types';
import { toDate } from '../../../utils/dates';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { IncidentComments } from '../components/IncidentComments';
import { IncidentActions } from '../components/IncidentActions';
import { addIncidentComment, updateIncident, toggleMeToo, deleteAllPcIncidents } from '../../../services/incidents';
import { logAction } from '../../../services/logs';
import { useAuth } from '../../auth/useAuth';

export const AllIncidentsPage = () => {
  const isMobile = useMediaQuery('(max-width:480px)');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Incident | null>(null);
  const { user, isConsultant } = useAuth();
  const isLocalhost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const isAdmin = user?.role === 'admin';
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    // Esperar a que el usuario esté autenticado para evitar suscripciones anónimas
    if (!user) {
      // Si no hay usuario, no intentamos suscribir y dejamos estado inicial
      setIncidents([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collectionGroup(db, 'incidents'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, {
      next: (snapshot) => {
        const items = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            pcId: (data as any).pcId || null,
            title: (data as any).title || 'Sin título',
            description: (data as any).description || '',
            status: (data as any).status || 'pending',
            priority: (data as any).priority || 'medium',
            createdAt: toDate((data as any).createdAt),
            updatedAt: toDate((data as any).updatedAt),
            resolvedAt: (data as any).resolvedAt ? toDate((data as any).resolvedAt) : null,
            comments: Array.isArray((data as any).comments) ? (data as any).comments : [],
            tags: Array.isArray((data as any).tags) ? (data as any).tags : [],
            meToo: Array.isArray((data as any).meToo) ? (data as any).meToo : [],
            attachments: Array.isArray((data as any).attachments) ? (data as any).attachments : [],
          } as Incident;
        });
        setIncidents(items);
        setLoading(false);
      },
      error: (err) => {
        console.error('Error suscribiendo a todas las incidencias:', err);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [user]);

  if (loading) return <Typography>Carregant...cidencias...</Typography>;

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack spacing={2} sx={{ mb: 3 }}>
        <Stack direction={isMobile ? 'column' : 'row'} alignItems={isMobile ? 'stretch' : 'center'} justifyContent="space-between" spacing={1}>
          <Typography variant={isMobile ? "h6" : "h5"}>Totes les Incidències</Typography>
          {isLocalhost && isAdmin && (
            <Button variant="outlined" color="error" onClick={() => setDeleteOpen(true)} size={isMobile ? 'small' : 'medium'}>
              🗑️ Esborrar Totes (PC)
            </Button>
          )}
        </Stack>
        <Typography variant="body2" color="textSecondary">Mostrant {incidents.length} incidències</Typography>
      </Stack>

      {incidents.length === 0 ? (
        <Typography color="textSecondary">No hi ha incidències registrades.</Typography>
      ) : (
        incidents.map((inc) => (
          <Card key={inc.id} sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6">{inc.title}</Typography>
              <Typography color="textSecondary">
                Creada el {format(toDate(inc.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}
                {inc.pcId ? ` — PC: ${inc.pcId}` : ''}
              </Typography>
              <Typography sx={{ mt: 1 }}>{inc.description}</Typography>
            </CardContent>
            <CardActions>
              <Button onClick={() => setSelected(inc)}>Veure detall</Button>
            </CardActions>
          </Card>
        ))
      )}

      <Dialog open={!!selected} onClose={() => setSelected(null)} maxWidth="md" fullWidth scroll="paper">
        <DialogTitle>Detall de la incidència</DialogTitle>
        <DialogContent>
          {selected && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Typography variant="h6">{selected.title}</Typography>
              <Typography color="textSecondary">Creada el {format(toDate(selected.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}</Typography>
              <Typography>{selected.description}</Typography>

              <Box sx={{ my: 2 }}>
                <IncidentActions
                  incident={selected}
                  readOnly={isConsultant}
                  onToggleTag={async (tag) => {
                    const newTags = selected.tags?.includes(tag)
                      ? selected.tags.filter((t) => t !== tag)
                      : [...(selected.tags || []), tag];
                    await updateIncident(selected.pcId || '', selected.id, { tags: newTags });
                    // Log incident update
                    if (user) {
                      await logAction(user, 'INCIDENT_UPDATE', `Actualizó tags de incidencia "${selected.title}"`, selected.pcId);
                    }
                  }}
                  onToggleMeToo={async () => {
                    if (!user) return;
                    await toggleMeToo(selected.pcId || '', selected.id, user.uid);
                  }}
                  userHasMarkedMeToo={selected.meToo?.includes(user?.uid || '') || false}
                />
              </Box>

              <IncidentComments
                comments={selected.comments || []}
                readOnly={isConsultant}
                onAddComment={async (content) => {
                  if (!user) return;
                  await addIncidentComment(selected.pcId || '', selected.id, content, {
                    uid: user.uid,
                    displayName: user.displayName || user.email || undefined,
                  });
                  // Log comment add
                  await logAction(user, 'INCIDENT_UPDATE', `Agregó comentario a incidencia "${selected.title}"`, selected.pcId);
                }}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* Confirmació esborrar totes (PC) */}
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>⚠️ Confirmar Eliminació</DialogTitle>
        <DialogContent>
          <Typography>Esborrar totes les incidències de PCs? Aquesta acció no es pot desfer.</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Total actual: {incidents.length}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)} disabled={deleting}>Cancel·lar</Button>
          <Button
            variant="contained"
            color="error"
            disabled={deleting}
            onClick={async () => {
              try {
                setDeleting(true);
                await deleteAllPcIncidents();
                setDeleteOpen(false);
              } finally {
                setDeleting(false);
              }
            }}
          >
            {deleting ? 'Eliminant...' : 'Sí, eliminar tot'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AllIncidentsPage;
