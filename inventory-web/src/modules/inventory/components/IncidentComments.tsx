import { useState } from 'react';
import { Box, Typography, TextField, Button, List, ListItem, ListItemText, Divider } from '@mui/material';
import type { IncidentComment } from '../../../shared/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { toDate } from '../../../utils/dates';

interface IncidentCommentsProps {
  comments: IncidentComment[];
  onAddComment: (content: string) => Promise<void>;
  readOnly?: boolean;
}

export const IncidentComments = ({ comments, onAddComment, readOnly }: IncidentCommentsProps) => {
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!newComment.trim()) return;
    try {
      setLoading(true);
      await onAddComment(newComment.trim());
      setNewComment('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>Comentarios</Typography>
      
      {/* Lista de comentarios */}
      <List>
        {comments.map((comment) => (
          <Box key={comment.id}>
            <ListItem alignItems="flex-start">
              <ListItemText
                primary={
                  <Typography variant="subtitle2">
                    {comment.createdByName || 'Usuari'}
                    <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                      {format(toDate(comment.createdAt), "d 'de' MMMM 'de' yyyy, HH:mm", { locale: es })}
                    </Typography>
                  </Typography>
                }
                secondary={comment.content}
              />
            </ListItem>
            <Divider component="li" />
          </Box>
        ))}
      </List>

      {/* Campo para nuevo comentario (oculto en solo lectura) */}
      {!readOnly && (
        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            multiline
            rows={2}
            placeholder="Añade un comentario..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={!newComment.trim() || loading}
          >
            Enviar
          </Button>
        </Box>
      )}
    </Box>
  );
};