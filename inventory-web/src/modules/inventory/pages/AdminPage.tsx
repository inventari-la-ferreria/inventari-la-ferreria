import { ManageAccounts, PersonAdd, CloudUpload, Visibility, Description, Build, DeleteForever, Celebration } from '@mui/icons-material';
import { Box, Button, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, Snackbar, Alert, useMediaQuery, Card, CardContent, CardActions, Divider } from '@mui/material';
import { ExportDatabaseButton } from '../components/ExportDatabaseButton';
import { ImportDatabaseButton } from '../components/ImportDatabaseButton';
import { InviteUserDialog } from '../../auth/InviteUserDialog';
import { ReportPdfDialog } from '../components/ReportPdfDialog';
import { BulkUserUploadDialog } from '../../auth/components/BulkUserUploadDialog';
import { SMTPTestDialog } from '../../admin/components/SMTPTestDialog';
import { useQuery, useMutation } from '@tanstack/react-query';
import { collection, getDocs, getDoc, updateDoc, doc, query, orderBy, limit, deleteDoc, where, getFirestore } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useMemo, useState } from 'react';
import type { User, Action } from '../../../shared/types';
import { logAction } from '../../../services/logs';
import { useAuth } from '../../auth/useAuth';
import { resetWhatsNew } from '../../../shared/whatsNew';
import { sendMail } from '../../../lib/sendMail';

type ActionLog = Action;

const roleNames: Record<string, string> = {
  admin: 'Administrador',
  operator: 'Operador',
  consultant: 'Consultant',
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
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [clearDbDialogOpen, setClearDbDialogOpen] = useState(false);
  const [smtpTestOpen, setSMTPTestOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const { user } = useAuth();
  const isMobile = useMediaQuery('(max-width:480px)');


  const availableRoles = useMemo(() => {
    if (user?.role === 'admin') {
      return ['admin', 'operator', 'consultant'];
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
          `Eliminó la invitación del email ${email ?? id}`
        );
      }
    },
    onSuccess: () => {
      invitedQuery.refetch();
      actionsQuery.refetch();
      setNotification({ type: 'success', message: 'Invitación eliminada' });
    },
    onError: (err) => {
      console.error('Error eliminando invitación:', err);
      setNotification({ type: 'error', message: 'Error eliminando invitación' });
    },
  });

  const reminderMutation = useMutation({
    mutationFn: async (invites: any[]) => {
      if (!user) throw new Error('Has de iniciar sessió');

      const uniqueInvites = new Map<string, any>();
      invites
        .filter((inv) => inv && !inv.consumed && !inv.linked_uid && inv.email)
        .forEach((inv) => {
          const email = String(inv.email).toLowerCase();
          if (!uniqueInvites.has(email)) {
            uniqueInvites.set(email, inv);
          }
        });

      const targets = Array.from(uniqueInvites.values());
      if (!targets.length) {
        throw new Error('No hi ha invitacions pendents per recordar');
      }

      const loginUrl = import.meta.env.VITE_APP_URL ?? 'https://laferreria-inventari.web.app';
      const subject = '🔔 Recordatori: tens una invitació pendent a l’Inventari INS La Ferreria';

      for (const inv of targets) {
        const createdStr = inv.createdAt
          ? new Date(inv.createdAt.seconds ? inv.createdAt.seconds * 1000 : inv.createdAt).toLocaleString('ca-ES')
          : '';

        const html = `
          <html>
            <body style="font-family: 'Segoe UI', Arial, sans-serif; background:#f5f5f5; padding:24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;border:1px solid #e6e6e6;">
                <tr>
                  <td style="background:linear-gradient(135deg,#673ab7,#512da8);color:#fff;padding:24px 20px;">
                    <h2 style="margin:0;font-size:22px;">Recordatori d’invitació</h2>
                    <p style="margin:6px 0 0 0;font-size:14px;opacity:0.9;">Sistema d'Inventari · INS La Ferreria</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:24px 20px;color:#333;">
                    <p style="margin:0 0 12px 0;">Hola,</p>
                    <p style="margin:0 0 16px 0;">Tens una invitació pendent per accedir al sistema d'inventari.</p>
                    <div style="background:#f7f7fb;border:1px solid #e5e5f5;border-radius:8px;padding:14px 16px;margin:10px 0;">
                      <p style="margin:0 0 6px 0;"><strong>Correu:</strong> ${inv.email}</p>
                      <p style="margin:0 0 6px 0;"><strong>Rol:</strong> ${roleNames[inv.role] ?? inv.role ?? 'Usuari'}</p>
                      ${createdStr ? `<p style="margin:0;"><strong>Creat:</strong> ${createdStr}</p>` : ''}
                    </div>
                    <p style="margin:0 0 14px 0;font-size:14px;color:#555;">Per entrar, prem el botó i inicia sessió amb el teu correu @inslaferreria.cat.</p>
                    <div style="text-align:center;margin:18px 0;">
                      <a href="${loginUrl}" style="display:inline-block;padding:12px 22px;background:#673ab7;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Accedir ara</a>
                    </div>
                    <p style="margin:0;font-size:12px;color:#777;">Si no reconeixes aquesta invitació, pots ignorar aquest correu.</p>
                  </td>
                </tr>
              </table>
            </body>
          </html>
        `;

        await sendMail({
          to: String(inv.email).toLowerCase(),
          subject,
          html,
        });
      }

      await logAction(
        { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
        'USER_INVITE_REMINDER',
        `Enviat recordatori a ${targets.length} invitacions pendents`
      );

      return targets.length;
    },
    onSuccess: (count: number) => {
      setNotification({ type: 'success', message: `Recordatori enviat a ${count} invitacions` });
    },
    onError: (err: any) => {
      console.error('Error enviant recordatoris:', err);
      setNotification({ type: 'error', message: err?.message || 'Error enviant recordatoris' });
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

  const actionBtnSX = {
    borderRadius: 3,
    px: 2.5,
    py: 1.2,
    textTransform: 'none',
    fontWeight: 600,
    width: '100%',
    height: 48,
  } as const;

  const handleSendReminders = () => {
    const invites = (invitedQuery.data ?? []).filter((inv: any) => !inv.consumed && !inv.linked_uid);
    if (!invites.length) {
      setNotification({ type: 'error', message: 'No hi ha invitacions pendents' });
      return;
    }
    reminderMutation.mutate(invites);
  };

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ManageAccounts color="primary" />
          <Box>
            <Typography variant={isMobile ? "h5" : "h4"}>Administraci�</Typography>
            <Typography variant="body2" color="text.secondary">
              Controla rols d'usuari i par�metres globals del sistema.
            </Typography>
          </Box>
        </Box>
        <Box
          sx={{
            width: '100%',
            display: 'grid',
            gap: { xs: 1.5, sm: 2 },
            rowGap: { xs: 2, sm: 2.5 },
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(240px, 1fr))',
              md: 'repeat(3, minmax(240px, 1fr))',
              lg: 'repeat(4, minmax(240px, 1fr))',
            },
            alignItems: 'stretch',
          }}
        >
          {user?.role === 'admin' && (
            <>
              <Button 
                variant="outlined"
                onClick={() => setInviteDialogOpen(true)}
                startIcon={<PersonAdd />}
                sx={actionBtnSX}
              >
                Convidar usuari
              </Button>
              <Button 
                variant="outlined"
                onClick={() => setBulkUploadOpen(true)}
                startIcon={<CloudUpload />}
                sx={actionBtnSX}
              >
                Importar CSV
              </Button>
              <Button 
                variant="outlined"
                onClick={() => setInvitedDialogOpen(true)}
                startIcon={<Visibility />}
                sx={actionBtnSX}
              >
                Veure invitacions
              </Button>
            </>
          )}
          <Button 
            variant="outlined"
            onClick={() => setReportPdfOpen(true)}
            startIcon={<Description />}
            sx={actionBtnSX}
          >
            Generar informe
          </Button>
          {user?.role === 'admin' && (
            <>
              <Button
                variant="outlined"
                onClick={() => setSMTPTestOpen(true)}
                startIcon={<Build />}
                sx={actionBtnSX}
              >
                Test SMTP
              </Button>
              <ExportDatabaseButton />
              <ImportDatabaseButton />
              <Button
                variant="outlined"
                color="error"
                onClick={() => setClearDbDialogOpen(true)}
                startIcon={<DeleteForever />}
                sx={actionBtnSX}
              >
                Buidar BD
              </Button>
              <Button
                variant="outlined"
                color="info"
                onClick={async () => {
                  if (user?.uid) {
                    await resetWhatsNew(user.uid);
                    window.location.reload();
                  }
                }}
                startIcon={<Celebration />}
                sx={actionBtnSX}
              >
                Novetats
              </Button>
            </>
          )}
        </Box>
      </Box>      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 3 }}>
        <Box>
          <Paper sx={{ p: { xs: 2, md: 2 } }}>
            <Typography variant={isMobile ? "subtitle1" : "h6"} gutterBottom>
              Usuaris
            </Typography>
            {isMobile ? (
              <Stack spacing={2}>
                {users.map((u) => (
                  <Card key={u.uid}>
                    <CardContent>
                      <Stack spacing={1.5}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          {u.displayName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {u.email}
                        </Typography>
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                            Rol:
                          </Typography>
                          <Select
                            value={pendingRoles[u.uid] ?? u.role}
                            size="small"
                            fullWidth
                            onChange={(e) => setPendingRoles((s) => ({ ...s, [u.uid]: e.target.value as string }))}
                            disabled={user?.role !== 'admin' && u.role === 'admin'}
                          >
                            {availableRoles.map((role) => (
                              <MenuItem key={role} value={role}>
                                {roleNames[role]}
                              </MenuItem>
                            ))}
                          </Select>
                        </Box>
                      </Stack>
                    </CardContent>
                    <Divider />
                    <CardActions sx={{ justifyContent: 'flex-end', px: 2 }}>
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
                      {user?.role === 'admin' && (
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
                      )}
                    </CardActions>
                  </Card>
                ))}
              </Stack>
            ) : (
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
                            disabled={user?.role !== 'admin' && u.role === 'admin'}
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
                          {user?.role === 'admin' ? (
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
            )}
          </Paper>
        </Box>

        {user?.role === 'admin' && (
          <Box>
            <Paper sx={{ p: { xs: 2, md: 2 } }}>
              <Typography variant={isMobile ? "subtitle1" : "h6"} gutterBottom>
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

      <BulkUserUploadDialog
        open={bulkUploadOpen}
        onClose={() => setBulkUploadOpen(false)}
        onSuccess={() => {
          invitedQuery.refetch();
          setNotification({ type: 'success', message: 'Usuaris importats correctament' });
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
          <Button
            onClick={handleSendReminders}
            variant="contained"
            disabled={reminderMutation.isPending || (invitedQuery.data ?? []).length === 0}
          >
            {reminderMutation.isPending ? 'Enviant recordatoris...' : 'Enviar recordatori'}
          </Button>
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
      <SMTPTestDialog open={smtpTestOpen} onClose={() => setSMTPTestOpen(false)} />
    </Stack>
  );
};

