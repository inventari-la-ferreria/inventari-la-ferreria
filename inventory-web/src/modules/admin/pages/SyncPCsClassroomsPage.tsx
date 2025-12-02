import { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  Alert,
  List,
  ListItem,
  ListItemText,
  Chip,
  Stack,
  LinearProgress,
} from '@mui/material';
import { Sync as SyncIcon, Clear as ClearIcon } from '@mui/icons-material';
import { collection, getDocs, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '../../../app/firebase';

interface LogEntry {
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export const SyncPCsClassroomsPage = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<{
    updatedClassrooms: number;
    totalPCsAssigned: number;
  } | null>(null);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs((prev) => [...prev, { message, type }]);
  };

  const clearLogs = () => {
    setLogs([]);
    setSummary(null);
  };

  const syncPCsToClassrooms = async () => {
    setLoading(true);
    clearLogs();
    setSummary(null);

    try {
      addLog('🚀 Iniciant sincronització de PCs amb aules...', 'info');

      // 1. Obtener todas las aulas
      addLog('📚 Carregant aules...', 'info');
      const classroomsSnapshot = await getDocs(collection(db, 'classrooms'));
      const classroomsMap = new Map();

      classroomsSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        classroomsMap.set(data.name, {
          id: docSnap.id,
          name: data.name,
          currentPCs: data.assignedPCs || [],
        });
      });

      addLog(`✅ Trobades ${classroomsMap.size} aules`, 'success');

      // 2. Obtener todos los PCs con ubicación
      addLog('💻 Carregant PCs...', 'info');
      const pcsSnapshot = await getDocs(collection(db, 'pcs'));
      const pcsByClassroom = new Map<string, Array<{ id: string; tag: string; location: string }>>();
      let totalPCs = 0;

      pcsSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        totalPCs++;
        if (data.location && data.location.trim() !== '') {
          if (!pcsByClassroom.has(data.location)) {
            pcsByClassroom.set(data.location, []);
          }
          pcsByClassroom.get(data.location)!.push({
            id: docSnap.id,
            tag: data.tag,
            location: data.location,
          });
        }
      });

      const pcsWithLocation = Array.from(pcsByClassroom.values()).flat().length;
      addLog(`✅ Trobats ${totalPCs} PCs en total`, 'success');
      addLog(`📍 PCs amb ubicació: ${pcsWithLocation}`, 'success');

      // 3. Actualizar cada aula con sus PCs
      let updatedClassrooms = 0;
      let totalPCsAssigned = 0;

      for (const [classroomName, pcs] of pcsByClassroom.entries()) {
        const classroom = classroomsMap.get(classroomName);

        if (classroom) {
          // Obtener IDs de PCs que deben estar asignados
          const pcIds = pcs.map((pc) => pc.id);

          // Filtrar duplicados
          const uniquePCIds = [...new Set([...classroom.currentPCs, ...pcIds])];

          // Actualizar aula si hay cambios
          if (
            uniquePCIds.length !== classroom.currentPCs.length ||
            !uniquePCIds.every((id) => classroom.currentPCs.includes(id))
          ) {
            await updateDoc(doc(db, 'classrooms', classroom.id), {
              assignedPCs: uniquePCIds,
              updatedAt: Timestamp.now(),
            });

            addLog(`✅ ${classroomName}: ${uniquePCIds.length} PCs assignats`, 'success');
            pcs.forEach((pc) => {
              addLog(`   - ${pc.tag}`, 'success');
            });

            updatedClassrooms++;
            totalPCsAssigned += uniquePCIds.length;
          } else {
            addLog(`⏭️ ${classroomName}: Ja està sincronitzat (${uniquePCIds.length} PCs)`, 'info');
          }
        } else {
          addLog(`⚠️ Aula "${classroomName}" no trobada en la BD (${pcs.length} PCs assignats)`, 'warning');
          pcs.forEach((pc) => {
            addLog(`   - ${pc.tag}: ${pc.location}`, 'warning');
          });
        }
      }

      addLog('✨ Sincronització completada!', 'success');
      setSummary({ updatedClassrooms, totalPCsAssigned });
    } catch (error: any) {
      addLog(`❌ Error en la sincronització: ${error.message}`, 'error');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SyncIcon fontSize="large" />
          Sincronització PCs amb Aules
        </Typography>

        <Alert severity="info" sx={{ my: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            <strong>📝 Aquest script sincronitza:</strong>
          </Typography>
          <Box component="ul" sx={{ m: 1, pl: 2.5 }}>
            <li>Busca tots els PCs que tenen un valor en el camp <code>location</code></li>
            <li>Troba l'aula amb el mateix nom</li>
            <li>Afegeix l'ID del PC a l'array <code>assignedPCs</code> de l'aula</li>
          </Box>
        </Alert>

        <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
          <Button
            variant="contained"
            size="large"
            startIcon={<SyncIcon />}
            onClick={syncPCsToClassrooms}
            disabled={loading}
          >
            Iniciar Sincronització
          </Button>
          <Button
            variant="outlined"
            size="large"
            startIcon={<ClearIcon />}
            onClick={clearLogs}
            disabled={loading}
          >
            Netejar Log
          </Button>
        </Stack>

        {loading && <LinearProgress sx={{ mb: 2 }} />}

        {summary && (
          <Alert severity="success" sx={{ mb: 3 }}>
            <Typography variant="subtitle2" gutterBottom>
              <strong>📊 Resum:</strong>
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
              <Chip label={`Aules actualitzades: ${summary.updatedClassrooms}`} color="primary" />
              <Chip label={`Total PCs assignats: ${summary.totalPCsAssigned}`} color="success" />
            </Box>
          </Alert>
        )}

        {logs.length > 0 && (
          <Paper
            variant="outlined"
            sx={{
              maxHeight: 500,
              overflow: 'auto',
              bgcolor: 'grey.900',
              p: 2,
            }}
          >
            <List dense>
              {logs.map((log, index) => (
                <ListItem key={index} sx={{ py: 0.5 }}>
                  <ListItemText
                    primary={log.message}
                    sx={{
                      '& .MuiListItemText-primary': {
                        fontFamily: 'monospace',
                        fontSize: '0.875rem',
                        color:
                          log.type === 'error'
                            ? 'error.main'
                            : log.type === 'success'
                            ? 'success.main'
                            : log.type === 'warning'
                            ? 'warning.main'
                            : 'text.primary',
                      },
                    }}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        )}
      </Paper>
    </Container>
  );
};
