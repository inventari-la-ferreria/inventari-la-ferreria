import React from 'react';
import { Alert, Avatar, Chip, List, ListItem, ListItemAvatar, ListItemText, Stack, Typography } from '@mui/material';
import { History as HistoryIcon } from '@mui/icons-material';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { useQuery } from '@tanstack/react-query';
import { db } from '../../../app/firebase';

interface ActionItem {
  id: string;
  userEmail?: string;
  action: string;
  details: string;
  timestamp?: any;
}

export const ActionHistory: React.FC<{ pcId: string }> = ({ pcId }) => {
  const listQuery = useQuery({
    queryKey: ['actions_log', pcId],
    queryFn: async (): Promise<ActionItem[]> => {
      const q = query(
        collection(db, 'actions_log'),
        where('pcId', '==', pcId),
        orderBy('timestamp', 'desc')
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
    },
    enabled: Boolean(pcId),
  });

  if (listQuery.isLoading) {
    return <Typography variant="body2" color="text.secondary">Carregant...storial...</Typography>;
  }

  const items = listQuery.data ?? [];

  if (items.length === 0) {
    return (
      <Alert severity="info">
        No hay acciones registradas aún para este equipo.
      </Alert>
    );
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} alignItems="center">
        <HistoryIcon color="primary" />
        <Typography variant="h6">Historial de acciones</Typography>
      </Stack>
      <List>
        {items.map((it) => {
          const date = it.timestamp?.toDate ? it.timestamp.toDate() : (it.timestamp ? new Date(it.timestamp) : null);
          return (
            <ListItem key={it.id} sx={{ borderRadius: 2, mb: 1, bgcolor: 'background.paper' }}>
              <ListItemAvatar>
                <Avatar>
                  <HistoryIcon />
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body1" fontWeight={600}>{it.action}</Typography>
                    {date && (
                      <Chip size="small" label={date.toLocaleString()} />
                    )}
                  </Stack>
                }
                secondary={
                  <>
                    <Typography variant="body2" color="text.secondary">{it.details}</Typography>
                    {it.userEmail && (
                      <Typography variant="caption" color="text.secondary">Realizado por: {it.userEmail}</Typography>
                    )}
                  </>
                }
              />
            </ListItem>
          );
        })}
      </List>
    </Stack>
  );
};
