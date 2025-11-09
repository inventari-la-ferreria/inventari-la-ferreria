import { Box, Typography, Chip } from '@mui/material';
import type { IncidentChange } from '../../../shared/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toDate } from '../../../utils/dates';

interface IncidentHistoryProps {
  changes: IncidentChange[];
}

export const IncidentHistory = ({ changes }: IncidentHistoryProps) => {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>Historial de cambios</Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {changes.map((change) => (
          <Box key={change.id} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
            <Chip 
              label={format(toDate(change.changedAt), "HH:mm", { locale: es })}
              size="small"
              variant="outlined"
            />
            <Box>
              <Typography variant="body2">
                {change.changedByName || 'Usuari'} cambió {change.field}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                De: {change.oldValue} → A: {change.newValue}
              </Typography>
            </Box>
          </Box>
        ))}

        {changes.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            No hay cambios registrados
          </Typography>
        )}
      </Box>
    </Box>
  );
};