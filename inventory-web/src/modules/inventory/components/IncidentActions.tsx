import { Box, Typography, Chip, Button } from '@mui/material';
import StarOutlineIcon from '@mui/icons-material/StarOutline';
import StarIcon from '@mui/icons-material/Star';
import type { Incident, IncidentTag } from '../../../shared/types';

// Función para exportar la incidencia como JSON
const exportIncidentAsJson = (incident: Incident) => {
  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
    JSON.stringify(incident, null, 2)
  )}`;
  const link = document.createElement("a");
  link.href = jsonString;
  link.download = `incident-${incident.id}.json`;
  link.click();
};

interface IncidentActionsProps {
  incident: Incident;
  onToggleTag: (tag: IncidentTag) => Promise<void>;
  onToggleMeToo: () => Promise<void>;
  userHasMarkedMeToo: boolean;
  readOnly?: boolean;
}

export const IncidentActions = ({
  incident,
  onToggleTag,
  onToggleMeToo,
  userHasMarkedMeToo,
  readOnly
}: IncidentActionsProps) => {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Tags */}
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Etiquetas</Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Chip
            label={`${incident.meToo?.length || 0} Me too`}
            onClick={!readOnly ? onToggleMeToo : undefined}
            color={userHasMarkedMeToo ? "primary" : "default"}
            icon={userHasMarkedMeToo ? <StarIcon /> : <StarOutlineIcon />}
            sx={{ cursor: readOnly ? 'default' : 'pointer' }}
          />
          {incident.tags?.map(tag => (
            <Chip
              key={tag}
              label={tag}
              onClick={!readOnly ? () => onToggleTag(tag) : undefined}
              onDelete={!readOnly ? () => onToggleTag(tag) : undefined}
            />
          ))}
          {!readOnly && (
            <Chip
              label="+"
              variant="outlined"
              onClick={() => {/* TODO: Abrir menú para añadir tag */ }}
            />
          )}
        </Box>
      </Box>

      {/* Estadísticas */}
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Detalles</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 1, alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">Categoría:</Typography>
          <Typography variant="body2">{incident.category || 'Sin categoría'}</Typography>

          <Typography variant="body2" color="text.secondary">Tipo:</Typography>
          <Typography variant="body2">{incident.type || 'Sin tipo'}</Typography>

          {incident.estimatedTime && (
            <>
              <Typography variant="body2" color="text.secondary">Tiempo estimado:</Typography>
              <Typography variant="body2">{Math.round(incident.estimatedTime / 60)} horas</Typography>
            </>
          )}
        </Box>
      </Box>

      {/* Acciones */}
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Acciones</Typography>
        <Button
          variant="outlined"
          onClick={() => exportIncidentAsJson(incident)}
        >
          Exportar a JSON
        </Button>
      </Box>

      {/* Incidencias relacionadas */}
      {incident.relatedIncidents && incident.relatedIncidents.length > 0 && (
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Relacionadas</Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {incident.relatedIncidents.map(id => (
              <Chip key={id} label={`#${id}`} variant="outlined" size="small" />
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};