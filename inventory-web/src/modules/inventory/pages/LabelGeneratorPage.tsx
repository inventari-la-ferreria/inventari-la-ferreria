import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Alert,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Chip,
  Stack,
  Autocomplete,
  CircularProgress
} from '@mui/material';
import {
  Download,
  Visibility,
  Add,
  Delete,
  QrCode2,
  Settings
} from '@mui/icons-material';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { listClassrooms } from '../../../services/classrooms';
import type { Pc, Asset } from '../../../shared/types';
import type { Classroom } from '../../../types/classroom';
import { downloadLabelsPDF, openLabelsPDF } from '../../../utils/labelPDFGenerator';
import type { LabelConfig } from '../../../utils/labelPDFGenerator';

export const LabelGeneratorPage: React.FC = () => {
  const [labels, setLabels] = useState<LabelConfig[]>([]);

  const [currentLabel, setCurrentLabel] = useState<LabelConfig>({
    idActivo: '',
    qrData: '',
    centro: 'INSTITUTO LA FERRERIA'
  });

  // Print settings
  const [widthCm, setWidthCm] = useState(7);
  const [heightCm, setHeightCm] = useState(3.5);
  const [labelsPerRow, setLabelsPerRow] = useState(2);
  const [marginCm, setMarginCm] = useState(0.5);

  // Data loading
  const [pcs, setPcs] = useState<Pc[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);

  // Unified selection
  interface LabelOption {
    id: string;
    label: string;
    subLabel: string;
    type: 'PC' | 'ASSET';
    data: Pc | Asset;
  }

  const [selectedOption, setSelectedOption] = useState<LabelOption | null>(null);
  const [selectedClassroom, setSelectedClassroom] = useState<Classroom | null>(null);

  // Load PCs, Assets and Classrooms on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [pcsSnap, assetsSnap, classroomsData] = await Promise.all([
          getDocs(query(collection(db, 'pcs'), orderBy('tag'))),
          getDocs(query(collection(db, 'assets'), orderBy('inventoryId'))),
          listClassrooms()
        ]);

        const pcsData = pcsSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Pc[];

        const assetsData = assetsSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Asset[];

        setPcs(pcsData);
        setAssets(assetsData);
        setClassrooms(classroomsData);
      } catch (error) {
        console.error('Error carregant dades:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Compute options for Autocomplete
  const options: LabelOption[] = [
    ...pcs.map(pc => ({
      id: pc.id,
      label: pc.tag,
      subLabel: pc.location || 'Sense ubicació',
      type: 'PC' as const,
      data: pc
    })),
    ...assets.map(asset => ({
      id: asset.id,
      label: asset.inventoryId || asset.saceId || 'Sense ID',
      subLabel: asset.room || 'Sense ubicació',
      type: 'ASSET' as const,
      data: asset
    }))
  ];

  const handleAddLabel = () => {
    if (!selectedOption) {
      return;
    }

    setLabels([
      ...labels,
      {
        idActivo: selectedOption.label,
        qrData: selectedOption.id,
        centro: currentLabel.centro,
        aula: selectedOption.subLabel
      }
    ]);

    setSelectedOption(null);
  };

  const handleRemoveLabel = (index: number) => {
    setLabels(labels.filter((_, i) => i !== index));
  };

  const handleGenerateBatch = () => {
    if (!selectedClassroom) {
      return;
    }

    // Obtener todos los PCs asignados al aula seleccionada
    const classroomPCs = pcs.filter(pc =>
      pc.location === selectedClassroom.name ||
      selectedClassroom.assignedPCs?.includes(pc.id)
    );

    // Obtener todos los Assets asignados al aula seleccionada
    const classroomAssets = assets.filter(asset =>
      asset.room === selectedClassroom.name
    );

    if (classroomPCs.length === 0 && classroomAssets.length === 0) {
      alert(`No hi ha cap equip ni dispositiu assignat a l'aula ${selectedClassroom.name}`);
      return;
    }

    // Generar etiquetas para PCs
    const pcLabels: LabelConfig[] = classroomPCs.map(pc => ({
      idActivo: pc.tag,
      qrData: pc.id,
      centro: currentLabel.centro,
      aula: selectedClassroom.name
    }));

    // Generar etiquetas para Assets
    const assetLabels: LabelConfig[] = classroomAssets.map(asset => ({
      idActivo: asset.inventoryId || asset.saceId || 'Sense ID',
      qrData: asset.id,
      centro: currentLabel.centro,
      aula: selectedClassroom.name
    }));

    setLabels([...labels, ...pcLabels, ...assetLabels]);
  };

  const handleDownloadPDF = async () => {
    if (labels.length === 0) {
      return;
    }

    await downloadLabelsPDF(labels, {
      widthCm,
      heightCm,
      marginCm,
      labelsPerRow
    });
  };

  const handlePreviewPDF = async () => {
    if (labels.length === 0) {
      return;
    }

    await openLabelsPDF(labels, {
      widthCm,
      heightCm,
      marginCm,
      labelsPerRow
    });
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ mb: 3, fontWeight: 600 }}>
        <QrCode2 sx={{ mr: 1, verticalAlign: 'middle' }} />
        Generador de Etiquetas QR
      </Typography>

      <Grid container spacing={3}>
        {/* Configuration Panel */}
        {/* @ts-ignore */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Add /> Añadir Etiqueta Individual
            </Typography>
            <Divider sx={{ mb: 3 }} />

            <Grid container spacing={2}>
              {/* @ts-ignore */}
              <Grid item xs={12}>
                <Autocomplete
                  options={options}
                  getOptionLabel={(option) => `${option.label} (${option.type}) - ${option.subLabel}`}
                  value={selectedOption}
                  onChange={(_, newValue) => setSelectedOption(newValue)}
                  loading={loading}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Seleccionar Equip o Dispositiu"
                      placeholder="Busca per etiqueta, ID o ubicació..."
                      helperText="Pots buscar PCs o altres dispositius (Monitors, etc.)"
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {loading ? <CircularProgress color="inherit" size={20} /> : null}
                            {params.InputProps.endAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                  renderOption={(props, option) => (
                    <li {...props}>
                      <Box>
                        <Typography variant="body1">
                          {option.label} <Chip label={option.type} size="small" color={option.type === 'PC' ? 'primary' : 'secondary'} sx={{ ml: 1, height: 20, fontSize: '0.7rem' }} />
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {option.subLabel}
                        </Typography>
                      </Box>
                    </li>
                  )}
                  noOptionsText="No s'han trobat resultats"
                  fullWidth
                />
              </Grid>
              {/* @ts-ignore */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Centro / Institución"
                  value={currentLabel.centro}
                  onChange={(e) => setCurrentLabel({ ...currentLabel, centro: e.target.value })}
                />
              </Grid>
              {/* @ts-ignore */}
              <Grid item xs={12}>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={handleAddLabel}
                  disabled={!selectedOption}
                  fullWidth
                >
                  Añadir Etiqueta
                </Button>
              </Grid>
            </Grid>
          </Paper>

          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <QrCode2 /> Generación por Lote
            </Typography>
            <Divider sx={{ mb: 3 }} />

            <Grid container spacing={2}>
              {/* @ts-ignore */}
              <Grid item xs={12}>
                <Autocomplete
                  options={classrooms}
                  getOptionLabel={(option) => {
                    const pcCount = pcs.filter(pc =>
                      pc.location === option.name || option.assignedPCs?.includes(pc.id)
                    ).length;
                    const assetCount = assets.filter(asset =>
                      asset.room === option.name
                    ).length;
                    return `${option.name}${option.building ? ` - ${option.building}` : ''} (${pcCount} PCs, ${assetCount} Assets)`;
                  }}
                  value={selectedClassroom}
                  onChange={(_, newValue) => setSelectedClassroom(newValue)}
                  loading={loading}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Seleccionar Aula"
                      placeholder="Tria una aula existent..."
                      helperText="Es generaran etiquetes per a tots els equips i dispositius de l'aula"
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {loading ? <CircularProgress color="inherit" size={20} /> : null}
                            {params.InputProps.endAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                  noOptionsText="No hi ha aules disponibles"
                  fullWidth
                />
              </Grid>
              {/* @ts-ignore */}
              <Grid item xs={12}>
                <Button
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={handleGenerateBatch}
                  disabled={!selectedClassroom}
                  fullWidth
                >
                  {selectedClassroom
                    ? `Generar Etiquetes per ${selectedClassroom.name}`
                    : 'Generar Etiquetes per Aula'
                  }
                </Button>
              </Grid>
            </Grid>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Settings /> Configuración de Impresión
            </Typography>
            <Divider sx={{ mb: 3 }} />

            <Grid container spacing={3}>
              {/* @ts-ignore */}
              <Grid item xs={12} sm={6}>
                <Typography gutterBottom>Ancho (cm)</Typography>
                <Slider
                  value={widthCm}
                  onChange={(_, val) => setWidthCm(val as number)}
                  min={6}
                  max={8}
                  step={0.5}
                  marks
                  valueLabelDisplay="auto"
                />
              </Grid>
              {/* @ts-ignore */}
              <Grid item xs={12} sm={6}>
                <Typography gutterBottom>Alto (cm)</Typography>
                <Slider
                  value={heightCm}
                  onChange={(_, val) => setHeightCm(val as number)}
                  min={3}
                  max={4}
                  step={0.25}
                  marks
                  valueLabelDisplay="auto"
                />
              </Grid>
              {/* @ts-ignore */}
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Etiquetas por fila</InputLabel>
                  <Select
                    value={labelsPerRow}
                    label="Etiquetas por fila"
                    onChange={(e) => setLabelsPerRow(Number(e.target.value))}
                  >
                    <MenuItem value={1}>1 por fila</MenuItem>
                    <MenuItem value={2}>2 por fila</MenuItem>
                    <MenuItem value={3}>3 por fila</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              {/* @ts-ignore */}
              <Grid item xs={12} sm={6}>
                <Typography gutterBottom>Margen (cm)</Typography>
                <Slider
                  value={marginCm}
                  onChange={(_, val) => setMarginCm(val as number)}
                  min={0.3}
                  max={1}
                  step={0.1}
                  marks
                  valueLabelDisplay="auto"
                />
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Labels List */}
        {/* @ts-ignore */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                Etiquetas a Imprimir
                <Chip label={labels.length} size="small" sx={{ ml: 2 }} />
              </Typography>
              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  startIcon={<Visibility />}
                  onClick={handlePreviewPDF}
                  disabled={labels.length === 0}
                >
                  Vista Previa PDF
                </Button>
                <Button
                  variant="contained"
                  startIcon={<Download />}
                  onClick={handleDownloadPDF}
                  disabled={labels.length === 0}
                >
                  Descargar PDF
                </Button>
              </Stack>
            </Box>
            <Divider sx={{ mb: 2 }} />

            {labels.length === 0 ? (
              <Alert severity="info">
                No hay etiquetas añadidas. Usa el panel superior para añadir etiquetas.
              </Alert>
            ) : (
              <List sx={{ maxHeight: 400, overflow: 'auto' }}>
                {labels.map((label, index) => (
                  <ListItem
                    key={index}
                    sx={{
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                      mb: 1
                    }}
                  >
                    <ListItemText
                      primary={label.idActivo}
                      secondary={`${label.centro} - ${label.aula}`}
                    />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        onClick={() => handleRemoveLabel(index)}
                        color="error"
                        size="small"
                      >
                        <Delete />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};
