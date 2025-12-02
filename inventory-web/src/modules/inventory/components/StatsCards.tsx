import { Box, Paper, Skeleton, Typography } from '@mui/material';
import { Computer, Warning, Error, CheckCircle, Archive } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import type { Pc } from '../../../shared/types';

interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

const StatsCard = ({ title, value, icon, color }: StatsCardProps) => (
  <Paper
    sx={{
      p: { xs: 1.5, sm: 2 },
      display: 'flex',
      alignItems: 'center',
      gap: { xs: 1.5, sm: 2 },
      bgcolor: `${color}1A`,
      border: '1px solid',
      borderColor: `${color}55`,
      minHeight: { xs: 80, sm: 92 },
      borderRadius: 3,
    }}
  >
    <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
      {icon}
    </Box>
    <div>
      <Typography variant="h4" sx={{ fontSize: { xs: '1.75rem', sm: '2.125rem' } }}>
        {value}
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
        {title}
      </Typography>
    </div>
  </Paper>
);

export const StatsCards = () => {
  const { data: pcs = [], isLoading } = useQuery({
    queryKey: ['pcs'],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, 'pcs'));
      return snapshot.docs.map((docItem) => ({ id: docItem.id, ...docItem.data() })) as Pc[];
    },
  });

  const stats = {
    total: pcs.length,
    ok: pcs.filter(pc => pc.status === 'ok').length,
    maintenance: pcs.filter(pc => pc.status === 'maintenance').length,
    down: pcs.filter(pc => pc.status === 'down').length,
    retired: pcs.filter(pc => pc.status === 'retired').length,
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(5, 1fr)' } }}>
        {Array.from({ length: 5 }).map((_, index) => (
          <Paper key={index} sx={{ p: 2, borderRadius: 3 }}>
            <Skeleton variant="circular" width={48} height={48} />
            <Skeleton variant="text" height={32} width="60%" sx={{ mt: 2 }} />
            <Skeleton variant="text" height={24} width="40%" />
          </Paper>
        ))}
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(5, 1fr)' } }}>
      <StatsCard
        title="Total PCs"
        value={stats.total}
        icon={<Computer sx={{ fontSize: 40, color: 'primary.main' }} />}
        color="#1565C0"
      />
      <StatsCard
        title="Funcionant"
        value={stats.ok}
        icon={<CheckCircle sx={{ fontSize: 40, color: 'success.main' }} />}
        color="#2E7D32"
      />
      <StatsCard
        title="En Manteniment"
        value={stats.maintenance}
        icon={<Warning sx={{ fontSize: 40, color: 'warning.main' }} />}
        color="#ED6C02"
      />
      <StatsCard
        title="Fora de Servei"
        value={stats.down}
        icon={<Error sx={{ fontSize: 40, color: 'error.main' }} />}
        color="#D32F2F"
      />
      <StatsCard
        title="Retirats"
        value={stats.retired}
        icon={<Archive sx={{ fontSize: 40, color: 'text.disabled' }} />}
        color="#757575"
      />
    </Box>
  );
};
