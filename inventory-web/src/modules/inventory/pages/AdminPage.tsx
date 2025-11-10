import { ManageAccounts } from '@mui/icons-material';
import { Box, Button, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, Snackbar, Alert } from '@mui/material';
import { ExportDatabaseButton } from '../components/ExportDatabaseButton';
import { ImportDatabaseButton } from '../components/ImportDatabaseButton';
import { InviteUserDialog } from '../../auth/InviteUserDialog';
import { ReportPdfDialog } from '../components/ReportPdfDialog';
import { useQuery, useMutation } from '@tanstack/react-query';
import { collection, getDocs, getDoc, updateDoc, doc, query, orderBy, limit, deleteDoc, where, getFirestore } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useMemo, useState } from 'react';
import type { User, Action } from '../../../shared/types';
import { logAction } from '../../../services/logs';
import { useAuth } from '../../auth/useAuth';

type ActionLog = Action;

const roleNames: Record<string, string> = {
  admin: 'Administrador',
  teacher: 'Professor',
  intern: 'Becari',
  student: 'Estudiant',
};

export const AdminPage = () => {
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [pendingRoles, setPendingRoles] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmPayload, setConfirmPayload] = useState<{ uid: string; name: string; oldRole: string; newRole: string } | null>(null);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [revokePayload, setRevokePayload] = useState<{ uid: string; name: string } | null>(null);
  const [reportPdfOpen, setReportPdfOpen] = useState(false);
  const [invitedDialogOpen, setInvitedDialogOpen] = useState(false);
  const [clearDbDialogOpen, setClearDbDialogOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const { user } = useAuth();


  const availableRoles = useMemo(() => {
    if (user?.role === 'admin') {
      return ['admin', 'teacher', 'intern', 'student'];
    }
    if (user?.role === 'teacher') {
      return ['intern', 'student'];
    }
    return [];
  }, [user]);

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const q = query(collection(db, 'users'), orderBy('displayName'));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as (User & { id: string })[];
    },
  });

  const actionsQuery = useQuery({
    queryKey: ['admin-actions'],
    queryFn: async () => {
      const db = getFirestore();
      try {
        // Consultar l'historial modern unificat
        const queries = [
          query(collection(db, 'actions_log'), orderBy('timestamp', 'desc'), limit(100)),
        ];

        // Executar totes les consultes en paral�lel
        const results = await Promise.all(queries.map((q) => getDocs(q)));

        // Combinar i ordenar els resultats
        const allActions: ActionLog[] = results
          .flatMap((snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() })) as ActionLog[])
          .sort((a, b) => {
            const aTime = a.date instanceof Date ? a.date.getTime() : 0;
            const bTime = b.date instanceof Date ? b.date.getTime() : 0;
            return bTime - aTime;
          })
          .slice(0, 100);

        return allActions;
      } catch (error) {
        console.error('Error en consultar accions:', error);
        return [];
      }
    },
    enabled: user?.role === 'admin',
  });

  const invitedQuery = useQuery({
    queryKey: ['admin-invited'],
    queryFn: async () => {
      const q = query(collection(db, 'allowed_users'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      // Filtrar invitacions ja consumides
      return snap.docs
        .map(d => ({ id: d.id, ...(d.data() as any) }))
        .filter((inv: any) => !inv.consumed);
    },
  });

  const invitedDeleteMutation = useMutation({
    mutationFn: async ({ id, email }: { id: string; email?: string }) => {
      await deleteDoc(doc(db, 'allowed_users', id));
      if (user) {
        await logAction(
          { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
          'USER_REVOKE',
          `Elimin� la invitaci�n del email ${email ?? id}`
        );
      }
    },
    onSuccess: () => {
      invitedQuery.refetch();
      actionsQuery.refetch();
      setNotification({ type: 'success', message: 'Invitaci�n eliminada' });
    },
    onError: (err) => {
      console.error('Error eliminando invitaci�n:', err);
      setNotification({ type: 'error', message: 'Error eliminando invitaci�n' });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ uid, role, userName }: { uid: string; role: User['role']; userName: string }) => {
      await updateDoc(doc(db, 'users', uid), { role });
      if (user) {
        await logAction(
          { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
          'ROLE_CHANGE',
          `Canvià el rol d\'usuari "${userName}" a ${role}`
        );
      }
    },
    onSuccess: () => {
      usersQuery.refetch();
      actionsQuery.refetch();
      setNotification({ type: 'success', message: 'Rol actualitzat' });
      if (confirmPayload) {
        setPendingRoles((s) => {
          const next = { ...s };
          delete next[confirmPayload.uid];
          return next;
        });
      }
      setConfirmPayload(null);
      setConfirmOpen(false);
    },
    onError: (error) => {
      console.error('Error en actualitzar el rol:', error);
      if (error instanceof Error) {
        setNotification({ 
          type: 'error', 
          message: `Error en actualitzar el rol: ${error.message}` 
        });
      } else {
        setNotification({ 
          type: 'error', 
          message: 'Error en actualitzar el rol (revisa permisos)' 
        });
      }
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async ({ uid, userName }: { uid: string; userName: string }) => {
      // Abans d'eliminar l'usuari, llegim el seu correu per poder netejar allowed_users pel correu
      let email: string | null = null;
      try {
        const uSnap = await getDoc(doc(db, 'users', uid));
        if (uSnap.exists()) {
          const data = uSnap.data() as any;
          email = (data.email as string | undefined)?.toLowerCase() ?? null;
        }
      } catch (err) {
        console.warn('No s\'ha pogut llegir el document d\'usuari abans de revocar:', err);
      }

      // Eliminar usuari
      await deleteDoc(doc(db, 'users', uid));

      // Intentar eliminar qualsevol invitació associada a allowed_users
      try {
        // Cercar per linked_uid
        const linkedQ = query(collection(db, 'allowed_users'), where('linked_uid', '==', uid));
        const linkedSnap = await getDocs(linkedQ);
        for (const d of linkedSnap.docs) {
          await deleteDoc(doc(db, 'allowed_users', d.id));
        }

        // Si tenim el correu electrònic, també cerquem per email
        if (email) {
          const emailQ = query(collection(db, 'allowed_users'), where('email', '==', email));
          const emailSnap = await getDocs(emailQ);
          for (const d of emailSnap.docs) {
            await deleteDoc(doc(db, 'allowed_users', d.id));
          }
        }
      } catch (err) {
        console.warn('Error en eliminar entrades a allowed_users:', err);
      }
      if (user) {
        await logAction(
          { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
          'USER_REVOKE',
          `Revoc� el acceso al usuari "${userName}"`
        );
      }
    },
    onSuccess: () => {
      usersQuery.refetch();
      actionsQuery.refetch();
      invitedQuery.refetch();
      setNotification({ type: 'success', message: 'Acceso revocado' });
      setRevokePayload(null);
      setRevokeOpen(false);
    },
    onError: () => {
      setNotification({ type: 'error', message: 'Error al revocar acceso' });
    },
  });

  const handleResetDB = async () => {
    if (!confirm('⚠️ ATENCIÓ! Això eliminarà TOTES les dades de la base de dades EXCEPTE els usuaris. És irreversible. Vols continuar?')) return;
    setIsClearing(true);
    try {
      const db = getFirestore();

      // Helper per buidar una col·lecció sencera (en blocs)
      const deleteCollection = async (name: string) => {
        const snap = await getDocs(collection(db, name));
        for (const d of snap.docs) {
          await deleteDoc(d.ref);
        }
      };

      // Buidar col·leccions top-level (excepte 'users' i historials d'accions)
      const topLevelCollections = [
        // Inventari clàssic
        'pcs', 'components', 'accessories',
        // Inventari modern d'actius i incidències
        'assets', 'asset_incidents',
        // Altres dades relacionades
        'assignments', 'accessories_deleted',
        // Nota: es preserva l'historial d'accions ('actions_log' i 'actions_log_assets') i qualsevol 'logs'
      ];

      // Primer, eliminar subcol·leccions conegudes
      // - Incidències dins de pcs/components/accessories
      for (const collName of ['pcs', 'components', 'accessories']) {
        const parentSnap = await getDocs(collection(db, collName));
        for (const p of parentSnap.docs) {
          const incSnap = await getDocs(collection(db, `${collName}/${p.id}/incidents`));
          for (const inc of incSnap.docs) {
            await deleteDoc(inc.ref);
          }
        }
      }

      // - Comentaris dins de asset_incidents
      const incidentsSnap = await getDocs(collection(db, 'asset_incidents'));
      for (const i of incidentsSnap.docs) {
        const commentsSnap = await getDocs(collection(db, `asset_incidents/${i.id}/comments`));
        for (const c of commentsSnap.docs) {
          await deleteDoc(c.ref);
        }
      }

      // Ara, eliminar documents de les col·leccions top-level (excepte historial d'accions)
      for (const name of topLevelCollections) {
        // No eliminar si no existeix; getDocs retornarà 0
        await deleteCollection(name);
      }

      alert('Base de dades buidada correctament (excepte Usuaris)');
      setClearDbDialogOpen(false);
      usersQuery.refetch();
      actionsQuery.refetch();
    } catch (err) {
      console.error('Error buidant la base de dades:', err);
      alert('Error en buidar la base de dades');
    } finally {
      setIsClearing(false);
    }
  };

  const handleClearDatabase = handleResetDB;

  if (usersQuery.isLoading || (user?.role === 'admin' && actionsQuery.isLoading)) {
    return (
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ManageAccounts color="primary" />
          <Box>
            <Typography variant="h4">Administraci�</Typography>
            <Typography variant="body2" color="text.secondary">
              Controla rols d'usuari i par�metres globals del sistema.
            </Typography>
          </Box>
        </Box>
        <Paper sx={{ p: 3 }}>
          <CircularProgress />
        </Paper>
      </Stack>
    );
  }

  const users = usersQuery.data ?? [];
  const actions = actionsQuery.data ?? [];

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ManageAccounts color="primary" />
          <Box>
            <Typography variant="h4">Administraci�</Typography>
            <Typography variant="body2" color="text.secondary">
              Controla rols d'usuari i par�metres globals del sistema.
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="contained" onClick={() => setInviteDialogOpen(true)}>
            Convidar usuari
          </Button>
          <Button variant="outlined" onClick={() => setInvitedDialogOpen(true)}>
            Veure invitacions
          </Button>
          <Button variant="outlined" onClick={() => setReportPdfOpen(true)}>
            Generar informe
          </Button>
          {user?.role === 'admin' && (
            <>
              <ExportDatabaseButton />
              <ImportDatabaseButton />
              <Button 
                variant="outlined" 
                color="error"
                onClick={() => setClearDbDialogOpen(true)}
              >
                Buidar BD
              </Button>
            </>
          )}
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: user?.role === 'admin' ? '7fr 5fr' : '1fr' }, gap: 3 }}>
        <Box>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Usuaris
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Nom</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Rol</TableCell>
                    <TableCell>Accions</TableCell>
                    <TableCell>Revocar</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.uid} hover>
                      <TableCell>{u.displayName}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <Select
                          value={pendingRoles[u.uid] ?? u.role}
                          size="small"
                          onChange={(e) => setPendingRoles((s) => ({ ...s, [u.uid]: e.target.value as string }))}
                          disabled={user?.role !== 'admin' && (u.role === 'admin' || u.role === 'teacher')}
                        >
                          {availableRoles.map((role) => (
                            <MenuItem key={role} value={role}>
                              {roleNames[role]}
                            </MenuItem>
                          ))}
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          disabled={!!(updateRoleMutation as any).isLoading || (pendingRoles[u.uid] ?? u.role) === u.role}
                          onClick={() => {
                            const newRole = pendingRoles[u.uid] ?? u.role;
                            if (newRole === u.role) return;
                            setConfirmPayload({ uid: u.uid, name: u.displayName, oldRole: u.role, newRole });
                            setConfirmOpen(true);
                          }}
                        >
                          Desar
                        </Button>
                      </TableCell>
                      <TableCell>
                        {user?.role === 'admin' || (user?.role === 'teacher' && !['admin', 'teacher'].includes(u.role)) ? (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => {
                              setRevokePayload({ uid: u.uid, name: u.displayName });
                              setRevokeOpen(true);
                            }}
                          >
                            Revocar
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>

        {user?.role === 'admin' && (
          <Box>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Accions administratives
              </Typography>
              {actionsQuery.isError ? (
                <Typography variant="body2" color="error">Error al cargar las acciones.</Typography>
              ) : actions.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No s'ha trobataron acciones administrativas.</Typography>
              ) : (
                <Stack spacing={1}>
                  {actions.map((a: any) => (
                    <Paper 
                      key={a.id} 
                      sx={{ 
                        p: 2, 
                        mb: 1,
                        borderLeft: '4px solid',
                        borderColor: 'primary.main',
                        bgcolor: 'background.paper',
                        '&:hover': {
                          bgcolor: 'action.hover',
                        }
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2">{a.details}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                        <Typography variant="caption" color="text.secondary">
                          per {a.userEmail}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          � {new Date(a.timestamp).toLocaleString('ca-ES')}
                        </Typography>
                      </Box>
                    </Paper>
                  ))}
                </Stack>
              )}
            </Paper>
          </Box>
        )}
      </Box>

      <Snackbar open={!!notification} autoHideDuration={4000} onClose={() => setNotification(null)}>
        <Alert severity={notification?.type ?? 'success'} onClose={() => setNotification(null)}>
          {notification?.message}
        </Alert>
      </Snackbar>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Confirmar canvi de rol</DialogTitle>
        <DialogContent>
          <Typography>Canviaràs el rol de <strong>{confirmPayload?.name}</strong> de <strong>{confirmPayload?.oldRole}</strong> a <strong>{confirmPayload?.newRole}</strong>. Vols continuar?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setConfirmOpen(false);
            setConfirmPayload(null);
          }}>Cancel·lar</Button>
          <Button
            variant="contained"
            onClick={() => {
              if (!confirmPayload) return;
              updateRoleMutation.mutate({ uid: confirmPayload.uid, role: confirmPayload.newRole as User['role'], userName: confirmPayload.name });
            }}
          >Acceptar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={revokeOpen} onClose={() => setRevokeOpen(false)}>
        <DialogTitle>Revocar accés</DialogTitle>
        <DialogContent>
          <Typography>Segur que vols revocar l'accés a <strong>{revokePayload?.name}</strong>?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRevokeOpen(false)}>Cancel·lar</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              if (!revokePayload) return;
              revokeMutation.mutate({ uid: revokePayload.uid, userName: revokePayload.name });
            }}
          >Revocar</Button>
        </DialogActions>
      </Dialog>

      <InviteUserDialog 
        open={inviteDialogOpen}
        onClose={() => setInviteDialogOpen(false)}
        onSuccess={() => {
          usersQuery.refetch();
          setNotification({ type: 'success', message: 'Usuari convidat correctament' });
        }}
      />

      <Dialog open={invitedDialogOpen} onClose={() => setInvitedDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Usuaris convidats</DialogTitle>
        <DialogContent>
          {invitedQuery.isLoading ? (
            <CircularProgress />
          ) : invitedQuery.isError ? (
            <Typography color="error">Error en carregar les invitacions.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Email</TableCell>
                  <TableCell>Rol</TableCell>
                  <TableCell>Creat</TableCell>
                  <TableCell>Enllaçat</TableCell>
                  <TableCell>Accions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(invitedQuery.data ?? []).map((inv: any) => (
                  <TableRow key={inv.id} hover>
                    <TableCell>{inv.email}</TableCell>
                    <TableCell>{roleNames[inv.role] ?? inv.role}</TableCell>
                    <TableCell>{inv.createdAt ? new Date(inv.createdAt.seconds ? inv.createdAt.seconds * 1000 : inv.createdAt).toLocaleString() : '-'}</TableCell>
                    <TableCell>{inv.linked_uid ? 'S�' : 'No'}</TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        color="error"
                        onClick={() => {
                          if (!inv.id) return;
                          if (!confirm(`Eliminar invitaci� de ${inv.email}?`)) return;
                          invitedDeleteMutation.mutate({ id: inv.id, email: inv.email });
                        }}
                      >
                        Eliminar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInvitedDialogOpen(false)}>Tancar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={clearDbDialogOpen} onClose={() => !isClearing && setClearDbDialogOpen(false)}>
        <DialogTitle>⚠️ Buidar la base de dades</DialogTitle>
        <DialogContent>
          <Typography variant="body1" gutterBottom>
            <strong>ADVERT�NCIA:</strong> Aquesta acci� eliminar� TOTES les dades de:
          </Typography>
          <Typography component="ul" variant="body2" sx={{ mt: 2 }}>
            <li><strong>PCs</strong> i les seves incid�ncies</li>
            <li><strong>Accessoris</strong> i les seves incid�ncies</li>
            <li><strong>Components</strong> i les seves incid�ncies</li>
          </Typography>
          <Typography variant="body2" color="error" sx={{ mt: 2, fontWeight: 'bold' }}>
            Esta acci�n NO SE PUEDE DESHACER.
          </Typography>
          <Typography variant="body2" sx={{ mt: 2 }}>
            Los usuarios, c�digos QR y el historial de acciones NO se eliminar�n.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setClearDbDialogOpen(false)} disabled={isClearing}>
            Cancel·lar
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleClearDatabase}
            disabled={isClearing}
          >
            {isClearing ? 'Buidant...' : 'Confirmar i buidar'}
          </Button>
        </DialogActions>
      </Dialog>

  <ReportPdfDialog open={reportPdfOpen} onClose={() => setReportPdfOpen(false)} />
    </Stack>
  );
};

