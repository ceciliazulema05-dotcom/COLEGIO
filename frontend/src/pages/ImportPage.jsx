import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  Box, Typography, Card, CardContent, Button, Alert, Chip,
  Table, TableBody, TableCell, TableHead, TableRow, TableContainer,
  LinearProgress, Stack, Stepper, Step, StepLabel, IconButton, Tooltip
} from '@mui/material';
import {
  Upload, CheckCircle, CloudUpload, Visibility, Save,
  ArrowForward, Info, Fullscreen, FullscreenExit, TextIncrease, TextDecrease
} from '@mui/icons-material';
import api from '../lib/api';
import Swal from 'sweetalert2';
import logo from '../assets/JOSEFABLACK.png';

const MES_COLORS = { FEBRERO: '#1976d2', MARZO: '#388e3c', ABRIL: '#f57c00', MAYO: '#7b1fa2' };

// Paleta de colores para talleres — se asignan dinámicamente
const TALLER_PALETTE = [
  '#FFCDD2', // rojo suave
  '#C8E6C9', // verde suave
  '#BBDEFB', // azul suave
  '#FFF9C4', // amarillo suave
  '#E1BEE7', // morado suave
  '#FFE0B2', // naranja suave
  '#B2EBF2', // cian suave
  '#F8BBD0', // rosa suave
  '#DCEDC8', // lima suave
  '#D7CCC8', // café suave
];

function useTallerColors(alumnos) {
  return useMemo(() => {
    const map = {};
    let idx = 0;
    (alumnos || []).forEach(a => {
      if (a.taller && !map[a.taller]) {
        map[a.taller] = TALLER_PALETTE[idx % TALLER_PALETTE.length];
        idx++;
      }
    });
    return map;
  }, [alumnos]);
}

export default function ImportPage() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [fullscreen, setFullscreen] = useState(false);
  const tableRef = useRef(null);
  const tallerColors = useTallerColors(preview?.alumnos);

  const toggleFullscreen = () => {
    if (!fullscreen) {
      tableRef.current?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
    setFullscreen(p => !p);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f?.name.endsWith('.xlsx')) { setFile(f); setPreview(null); setError(null); }
    else setError('Solo se aceptan archivos .xlsx');
  }, []);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) { setFile(f); setPreview(null); setError(null); setResult(null); }
  };

  const handlePreview = async () => {
    if (!file) return;
    setLoading(true); setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload/preview', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPreview(data.data);
      setStep(1);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al procesar el archivo');
    } finally { setLoading(false); }
  };

const handleImport = async () => {
    if (!file) return;
    const confirm = await Swal.fire({
      title: '¿Importar calificaciones?',
      html: `Se importarán <b>${preview?.alumnos?.length || 0} alumnos</b> del grupo <b>${preview?.grupo}</b> — Parcial <b>${preview?.parcial}</b>`,
      icon: 'question', showCancelButton: true,
      confirmButtonColor: '#1a3a5c', cancelButtonColor: '#aaa',
      confirmButtonText: 'Sí, importar', cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    // Swal de carga con barra de progreso
    Swal.fire({
      title: 'Importando calificaciones...',
      html: `<b>Grupo ${preview?.grupo}</b> — ${preview?.parcial}° Parcial (${preview?.mes})<br/><br/>Por favor espera`,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    setLoading(true); setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(data); setStep(2);
      Swal.fire({ icon: 'success', title: '¡Importado!', text: `${data.imported} alumnos del grupo ${preview?.grupo} guardados correctamente.`, confirmButtonColor: '#1a3a5c' });
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al importar';
      setError(msg);
      Swal.fire({ icon: 'error', title: 'Error al importar', text: msg });
    } finally { setLoading(false); }
  };
  const reset = () => { setStep(0); setFile(null); setPreview(null); setResult(null); setError(null); setFullscreen(false); };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ color: '#1a3a5c', mb: 0.5 }}>Importar Calificaciones</Typography>
        <Typography variant="body2" color="text.secondary">
          Sube el Excel de calificaciones mensuales que llenaron los maestros en Drive
        </Typography>
      </Box>

      <Stepper activeStep={step} sx={{ mb: 4 }}>
        {['Seleccionar archivo', 'Vista previa', 'Importado'].map(label => (
          <Step key={label}><StepLabel>{label}</StepLabel></Step>
        ))}
      </Stepper>

      {loading && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {/* STEP 0 */}
      {step === 0 && (
        <Card>
          <CardContent sx={{ p: 4 }}>
            <Box
              onDrop={handleDrop}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              sx={{
                border: `2px dashed ${dragging ? '#1a3a5c' : '#c8a84b'}`,
                borderRadius: 3, p: 6, textAlign: 'center',
                bgcolor: dragging ? 'rgba(26,58,92,0.04)' : 'rgba(200,168,75,0.04)',
                cursor: 'pointer', transition: 'all 0.2s', mb: 3,
              }}
              onClick={() => document.getElementById('file-input').click()}
            >
              <CloudUpload sx={{ fontSize: 56, color: '#c8a84b', mb: 2 }} />
              <Typography variant="h6" sx={{ mb: 1 }}>
                {file ? file.name : 'Arrastra tu archivo aquí o haz clic para seleccionar'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Formato: CALIFICACIONES MENSUALES (.xlsx) — el que llenan los maestros en Drive
              </Typography>
              {file && <Chip label={`${(file.size / 1024).toFixed(1)} KB`} color="success" size="small" sx={{ mt: 1 }} />}
            </Box>
            <input id="file-input" type="file" accept=".xlsx" style={{ display: 'none' }} onChange={handleFileChange} />
            <Stack direction="row" spacing={2} justifyContent="center">
              <Button variant="outlined" startIcon={<Upload />} onClick={() => document.getElementById('file-input').click()}>
                Seleccionar archivo
              </Button>
              <Button variant="contained" startIcon={<Visibility />} onClick={handlePreview} disabled={!file || loading} sx={{ bgcolor: '#1a3a5c' }}>
                Ver vista previa
              </Button>
            </Stack>
            <Alert severity="info" sx={{ mt: 3 }} icon={<Info />}>
              <Typography variant="body2">
                <strong>¿Qué archivo subir?</strong> El formato "CALIFICACIONES MENSUALES Semestre II" que contiene el grupo, materias y calificaciones.
              </Typography>
            </Alert>
          </CardContent>
        </Card>
      )}

      {/* STEP 1 */}
      {step === 1 && preview && (
        <Box>
          {/* Header estilo Excel — igual que la img 5 */}
          <Card sx={{ mb: 2, overflow: 'hidden', border: '2px solid #1a3a5c' }}>
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: '90px 1fr 200px',
              gridTemplateRows: 'auto auto',
              borderBottom: '2px solid #1a3a5c',
            }}>
              {/* Logo — ocupa 2 filas */}
<Box sx={{
                gridRow: '1 / 3', gridColumn: '1',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                p: 2, borderRight: '2px solid #1a3a5c',
                bgcolor: '#fff',
                minWidth: 110,
              }}>
                <img src={logo} alt="Logo JOD" style={{ width: 100, height: 100, objectFit: 'contain' }} />
              </Box>

              {/* Nombre de la escuela */}
              <Box sx={{
                gridRow: '1', gridColumn: '2',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderBottom: '1px solid #1a3a5c', borderRight: '2px solid #1a3a5c',
                py: 1.5, px: 2,
                bgcolor: '#fff',
              }}>
                <Typography sx={{ fontWeight: 900, fontSize: '1.1rem', textAlign: 'center', color: '#1a3a5c', letterSpacing: 0.5 }}>
                  COLEGIO JOSEFA ORTIZ DE DOMÍNGUEZ PREPARATORIA
                </Typography>
              </Box>

              {/* Mes */}
              <Box sx={{
                gridRow: '1', gridColumn: '3',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderBottom: '1px solid #1a3a5c',
                py: 1.5, px: 2, bgcolor: '#fff',
              }}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" sx={{ color: '#666', display: 'block' }}>MES</Typography>
                  <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', color: MES_COLORS[preview.mes] || '#333' }}>
                    {preview.mes}
                  </Typography>
                </Box>
              </Box>

              {/* Ciclo + tipo */}
              <Box sx={{
                gridRow: '2', gridColumn: '2',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                borderRight: '2px solid #1a3a5c',
                py: 1, px: 2, bgcolor: '#fafafa',
              }}>
                <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', color: '#444' }}>
                  CICLO {preview.ciclo}
                </Typography>
                <Typography sx={{ fontWeight: 500, fontSize: '0.85rem', color: '#666' }}>
                  CALIFICACIONES MENSUALES Semestre {preview.semestre} {preview.ciclo?.split('-')[1] || ''}
                </Typography>
              </Box>

              {/* Parcial */}
              <Box sx={{
                gridRow: '2', gridColumn: '3',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                bgcolor: '#fef3cd', py: 1, px: 2,
              }}>
                <Typography sx={{ fontWeight: 900, fontSize: '1rem', color: '#7a5f00', textAlign: 'center' }}>
                  {preview.parcial === 1 ? '1er' : preview.parcial === 2 ? '2do' : preview.parcial === 3 ? '3er' : `${preview.parcial}to`}. PARCIAL
                </Typography>
              </Box>
            </Box>

{/* Chips info abajo */}
            <Box sx={{ px: 2, py: 2, display: 'flex', flexWrap: 'wrap', gap: 2, bgcolor: '#f8f9fa', justifyContent: 'center', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, border: '1.5px solid #1a3a5c', borderRadius: 2, px: 2, py: 0.5, bgcolor: '#fff' }}>
                <Typography variant="caption" sx={{ color: '#666', fontWeight: 600 }}>GRUPO</Typography>
                <Typography sx={{ fontWeight: 900, fontSize: '1.4rem', color: '#1a3a5c', lineHeight: 1 }}>{preview.grupo}</Typography>
              </Box>
              <Chip label={`${preview.alumnos.length} alumnos`} color="success" sx={{ fontWeight: 700, fontSize: '0.9rem', height: 32 }} />
              <Chip label={`${preview.materias.length} materias`} color="info" sx={{ fontWeight: 700, fontSize: '0.9rem', height: 32 }} />
            </Box>
          </Card>

          {/* Tabla */}
          <Card
            ref={tableRef}
            sx={{
              mb: 3,
              ...(fullscreen && {
                position: 'fixed', inset: 0, zIndex: 9999,
                borderRadius: 0, m: 0,
                display: 'flex', flexDirection: 'column',
              })
            }}
          >
            <CardContent sx={{ ...(fullscreen && { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }) }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="h6" sx={{ color: '#1a3a5c', fontWeight: 700 }}>
                  Vista previa de calificaciones
                </Typography>
                <Stack direction="row" spacing={0.5}>
                  <Tooltip title="Reducir letra">
                    <IconButton size="small" onClick={() => setFontSize(p => Math.max(10, p - 1))}
                      sx={{ border: '1px solid #ddd', borderRadius: 1 }}>
                      <TextDecrease fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Aumentar letra">
                    <IconButton size="small" onClick={() => setFontSize(p => Math.min(22, p + 1))}
                      sx={{ border: '1px solid #ddd', borderRadius: 1 }}>
                      <TextIncrease fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}>
                    <IconButton size="small" onClick={toggleFullscreen}
                      sx={{ border: '1px solid #ddd', borderRadius: 1 }}>
                      {fullscreen ? <FullscreenExit fontSize="small" /> : <Fullscreen fontSize="small" />}
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Box>

              <TableContainer sx={{ maxHeight: fullscreen ? 'calc(100vh - 180px)' : 480, overflow: 'auto' }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell align="center" sx={{ minWidth: 36, fontSize: fontSize, fontWeight: 800, textAlign: 'center' }}>#</TableCell>
                      <TableCell align="center" sx={{ minWidth: 220, fontSize: fontSize, fontWeight: 800, textAlign: 'center' }}>Nombre</TableCell>
{preview.materias.map((m, i) => (
                        <TableCell key={i} align="center" sx={{
                          minWidth: 160,
                          fontSize: fontSize,
                          fontWeight: 800,
                          textAlign: 'center',
                          whiteSpace: 'nowrap',
                          py: 2,
                          px: 2,
                          letterSpacing: 0.3,
                        }}>
                          {m}
                        </TableCell>
                      ))}
                      <TableCell align="center" sx={{ minWidth: 100, fontSize: fontSize, fontWeight: 800, textAlign: 'center' }}>Taller</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {preview.alumnos.map((a, i) => (
                      <TableRow key={i} hover>
                        <TableCell align="center" sx={{ fontSize, textAlign: 'center' }}>{a.numero}</TableCell>
                        <TableCell sx={{ fontWeight: 800, fontSize, letterSpacing: 0.3 }}>{a.nombre}</TableCell>
                        {a.calificaciones.map((c, j) => (
                          <TableCell key={j} align="center" sx={{ p: '4px 2px' }}>
                            <Box sx={{
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              width: fontSize * 2.4, height: fontSize * 2.4, borderRadius: '50%',
                              bgcolor: c >= 9 ? '#c8e6c9' : c >= 7 ? '#fff9c4' : c ? '#ffcdd2' : '#f0f0f0',
                              fontWeight: 900,
                              fontSize: fontSize + 1,
                              fontFamily: '"Roboto Mono", "Courier New", monospace',
                              color: c >= 9 ? '#1b5e20' : c >= 7 ? '#7a5f00' : c ? '#b71c1c' : '#bbb',
                              lineHeight: 1,
                              border: c ? '2px solid' : '1px solid #ddd',
                              borderColor: c >= 9 ? '#a5d6a7' : c >= 7 ? '#ffe082' : c ? '#ef9a9a' : '#ddd',
                            }}>
                              {c ?? '–'}
                            </Box>
                          </TableCell>
                        ))}
                        {/* Taller centrado con color dinámico */}
                        <TableCell align="center" sx={{ textAlign: 'center' }}>
                          {a.taller && (
                            <Box sx={{
                              display: 'inline-block',
                              px: 1.5, py: 0.4,
                              borderRadius: 2,
                              bgcolor: tallerColors[a.taller] || '#f5f5f5',
                              fontWeight: 800,
                              fontSize: fontSize - 2,
                              color: '#222',
                              border: '1px solid rgba(0,0,0,0.1)',
                              textAlign: 'center',
                              whiteSpace: 'nowrap',
                            }}>
                              {a.taller}
                            </Box>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {fullscreen && (
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, pt: 2, borderTop: '1px solid #eee', mt: 1 }}>
                  <Button variant="outlined" onClick={reset}>Cancelar</Button>
                  <Button variant="contained" startIcon={<Save />} onClick={handleImport} disabled={loading} sx={{ bgcolor: '#1a3a5c' }}>
                    Confirmar e Importar
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>

          {!fullscreen && (
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button variant="outlined" onClick={reset}>Cancelar</Button>
              <Button variant="contained" startIcon={<Save />} onClick={handleImport} disabled={loading} sx={{ bgcolor: '#1a3a5c' }}>
                Confirmar e Importar
              </Button>
            </Stack>
          )}
        </Box>
      )}

      {/* STEP 2 */}
      {step === 2 && result && (
        <Card>
          <CardContent sx={{ p: 4, textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 64, color: '#2e7d32', mb: 2 }} />
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>¡Importación exitosa!</Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Se importaron <strong>{result.imported}</strong> alumnos del {result.parcial}° Parcial ({result.mes}) del Grupo {result.grupo}
            </Typography>
            {result.errors && (
              <Alert severity="warning" sx={{ mb: 3, textAlign: 'left' }}>
                <Typography variant="body2" fontWeight={700}>Advertencias:</Typography>
                {result.errors.slice(0, 5).map((e, i) => <Typography key={i} variant="body2">• {e}</Typography>)}
              </Alert>
            )}
            <Stack direction="row" spacing={2} justifyContent="center">
              <Button variant="outlined" onClick={reset} startIcon={<Upload />}>Importar otro archivo</Button>
              <Button variant="contained" endIcon={<ArrowForward />} href="/concentrado" sx={{ bgcolor: '#1a3a5c' }}>
                Ver Concentrado
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
