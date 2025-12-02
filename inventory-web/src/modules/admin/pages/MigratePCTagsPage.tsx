import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Alert,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Chip,
  Stack,
} from '@mui/material';
import { PlayArrow as PlayIcon, Check as CheckIcon, Warning as WarningIcon } from '@mui/icons-material';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../../app/firebase';

interface MigrationResult {
  oldTag: string;
  newTag: string;
  pcId: string;
  status: 'success' | 'error' | 'skipped';
  message?: string;
}

export const MigratePCTagsPage = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<MigrationResult[]>([]);
  const [summary, setSummary] = useState({ migrated: 0, skipped: 0, errors: 0, total: 0 });

  const executeMigration = async () => {
    setLoading(true);
    setResults([]);
    setSummary({ migrated: 0, skipped: 0, errors: 0, total: 0 });

    try {
      const pcsRef = collection(db, 'pcs');
      const snapshot = await getDocs(pcsRef);

      const migrationResults: MigrationResult[] = [];
      let migratedCount = 0;
      let skippedCount = 0;
      let errorCount = 0;

      for (const pcDoc of snapshot.docs) {
        const data = pcDoc.data();
        const oldTag = data.tag || '';

        // Verificar si el TAG sigue el formato PC-XXX (sin 5 dígitos)
        const match = oldTag.match(/^PC-(\d+)$/i);

        if (match) {
          const number = parseInt(match[1], 10);
          const newTag = `PC-${String(number).padStart(5, '0')}`;

          // Solo actualizar si el TAG cambió
          if (oldTag !== newTag) {
            try {
              await updateDoc(doc(db, 'pcs', pcDoc.id), {
                tag: newTag,
              });
              migrationResults.push({
                oldTag,
                newTag,
                pcId: pcDoc.id,
                status: 'success',
              });
              migratedCount++;
            } catch (error: any) {
              migrationResults.push({
                oldTag,
                newTag,
                pcId: pcDoc.id,
                status: 'error',
                message: error.message,
              });
              errorCount++;
            }
          } else {
            migrationResults.push({
              oldTag,
              newTag: oldTag,
              pcId: pcDoc.id,
              status: 'skipped',
              message: 'Ja té format correcte',
            });
            skippedCount++;
          }
        } else {
          migrationResults.push({
            oldTag,
            newTag: oldTag,
            pcId: pcDoc.id,
            status: 'skipped',
            message: 'No coincideix amb patró PC-XXX',
          });
          skippedCount++;
        }
      }

      setResults(migrationResults);
      setSummary({
        migrated: migratedCount,
        skipped: skippedCount,
        errors: errorCount,
        total: snapshot.docs.length,
      });
    } catch (error) {
      console.error('Error en la migració:', error);
      alert('Error executant la migració');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Migrar TAGs de PCs
      </Typography>

      <Alert severity="info" sx={{ mb: 3 }}>
        Aquest procés actualitzarà tots els TAGs de PCs al format estàndard PC-XXXXX (5 dígits).
        <br />
        Exemple: PC-010 → PC-00010, PC-3 → PC-00003
      </Alert>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Button
          variant="contained"
          size="large"
          startIcon={<PlayIcon />}
          onClick={executeMigration}
          disabled={loading}
        >
          Executar Migració
        </Button>

        {loading && <LinearProgress sx={{ mt: 2 }} />}
      </Paper>

      {results.length > 0 && (
        <>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Resum
            </Typography>
            <Stack direction="row" spacing={2}>
              <Chip
                icon={<CheckIcon />}
                label={`Migrats: ${summary.migrated}`}
                color="success"
                variant="outlined"
              />
              <Chip
                label={`Omesos: ${summary.skipped}`}
                color="default"
                variant="outlined"
              />
              <Chip
                icon={<WarningIcon />}
                label={`Errors: ${summary.errors}`}
                color="error"
                variant="outlined"
              />
              <Chip
                label={`Total: ${summary.total}`}
                color="primary"
                variant="outlined"
              />
            </Stack>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Detalls de Migració
            </Typography>
            <List>
              {results.map((result, index) => (
                <ListItem
                  key={index}
                  sx={{
                    borderLeft: 4,
                    borderColor:
                      result.status === 'success'
                        ? 'success.main'
                        : result.status === 'error'
                        ? 'error.main'
                        : 'grey.300',
                    mb: 1,
                    bgcolor: 'background.paper',
                  }}
                >
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body1" component="span">
                          {result.oldTag}
                        </Typography>
                        {result.status === 'success' && (
                          <>
                            <Typography component="span">→</Typography>
                            <Typography variant="body1" component="span" fontWeight="bold">
                              {result.newTag}
                            </Typography>
                          </>
                        )}
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          ID: {result.pcId}
                        </Typography>
                        {result.message && (
                          <Typography variant="caption" display="block" color="text.secondary">
                            {result.message}
                          </Typography>
                        )}
                      </Box>
                    }
                  />
                  <Chip
                    label={
                      result.status === 'success'
                        ? 'Migrat'
                        : result.status === 'error'
                        ? 'Error'
                        : 'Omès'
                    }
                    size="small"
                    color={
                      result.status === 'success'
                        ? 'success'
                        : result.status === 'error'
                        ? 'error'
                        : 'default'
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </>
      )}
    </Box>
  );
};
