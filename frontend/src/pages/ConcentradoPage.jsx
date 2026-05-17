import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
Box, Typography, Card, CardContent, Button, Chip, Stack, TextField,
  InputAdornment, Select, MenuItem, FormControl, InputLabel, IconButton,
  Table, TableBody, TableCell, TableHead, TableRow, TableContainer,
  Paper, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions,
  Alert, LinearProgress, Tabs, Tab, Divider, Avatar
} from '@mui/material';
import {
  Search, FileDownload, Edit, Delete, BarChart, TableChart,
  FilterList, Close, Save, OpenInNew, Refresh
} from '@mui/icons-material';
import {
  BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Cell, LineChart, Line, Legend
} from 'recharts';
import api from '../lib/api';
import Swal from 'sweetalert2';

const GRADE_COLOR = (g) => {
  if (g === null || g === undefined) return '#f5f5f5';
  if (g >= 9) return '#c8e6c9';
  if (g >= 7) return '#fff9c4';
  return '#ffcdd2';
};

const calcProm = (grades) => {
  const vals = Object.values(grades).filter(v => v !== null && v !== undefined);
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / 4;
};

const calcPromFinal = (grades, ord) => {
  const prom = calcProm(grades);
  if (prom === null) return null;
  return ord !== null && ord !== undefined ? (prom + ord) / 2 : prom / 2;
};

function EditGradeDialog({ open, onClose, cell, onSave }) {
  const [value, setValue] = useState('');
  useEffect(() => {
    if (cell) setValue(cell.value !== null ? String(cell.value) : '');
  }, [cell]);

  const handleSave = () => {
    const num = value === '' ? null : parseFloat(value);
    if (num !== null && (isNaN(num) || num < 0 || num > 10)) return;
    onSave({ ...cell, newValue: num });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>
        Editar Calificación
        <IconButton onClick={onClose} sx={{ position: 'absolute', right: 8, top: 8 }}><Close /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
          <strong>{cell?.alumno}</strong> — {cell?.materia} — Parcial {cell?.parcial}
        </Typography>
        <TextField
          fullWidth label="Calificación (0-10)"
          value={value} onChange={e => setValue(e.target.value)}
          type="number" inputProps={{ min: 0, max: 10, step: 0.5 }}
          helperText="Deja vacío para eliminar la calificación"
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button onClick={handleSave} variant="contained" sx={{ bgcolor: '#1a3a5c' }}>Guardar</Button>
      </DialogActions>
    </Dialog>
  );
}

function StatsPanel({ alumnos, materias, parciales }) {
  const subjectAvgs = useMemo(() => {
    return materias.map(m => {
      const grades = [];
      alumnos.forEach(a => {
        const cal = a.calificaciones_por_materia?.[m.id] || {};
        const prom = calcProm(cal);
        if (prom !== null) grades.push(prom * 4 / 4); // re-use the real average
      });
      const avg = grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : 0;
      return { materia: m.nombre.split(' ').slice(-2).join(' '), fullName: m.nombre, avg: Math.round(avg * 100) / 100 };
    }).filter(s => s.avg > 0).sort((a, b) => b.avg - a.avg);
  }, [alumnos, materias]);

  const promDistrib = useMemo(() => {
    const buckets = { '10': 0, '9': 0, '8': 0, '7': 0, '<7': 0 };
    alumnos.forEach(a => {
      const ps = a.prom_semestral * (materias.length || 1);
      const realAvg = materias.length ? ps / materias.length : 0;
      const rounded = Math.round(realAvg * 10) / 10;
      if (rounded >= 10) buckets['10']++;
      else if (rounded >= 9) buckets['9']++;
      else if (rounded >= 8) buckets['8']++;
      else if (rounded >= 7) buckets['7']++;
      else buckets['<7']++;
    });
    return Object.entries(buckets).map(([k, v]) => ({ rango: k, cantidad: v }));
  }, [alumnos, materias]);

  const radarData = useMemo(() => {
    return subjectAvgs.slice(0, 8).map(s => ({ subject: s.materia, avg: s.avg }));
  }, [subjectAvgs]);

  const mejor = subjectAvgs[0];
  const mejorar = [...subjectAvgs].sort((a, b) => a.avg - b.avg)[0];

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h6" sx={{ mb: 2, color: '#1a3a5c' }}>
        Estadísticas del Grupo
      </Typography>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1fr 1fr' }, gap: 2, mb: 3 }}>
        <Card sx={{ bgcolor: '#e8f5e9' }}>
          <CardContent>
            <Typography variant="overline" color="success.main">Materia más fácil</Typography>
            <Typography variant="h6" fontWeight={700}>{mejor?.fullName?.split(',')[0]}</Typography>
            <Typography variant="h4" color="success.main" fontWeight={700}>{mejor?.avg}</Typography>
          </CardContent>
        </Card>
        <Card sx={{ bgcolor: '#fff3e0' }}>
          <CardContent>
            <Typography variant="overline" color="warning.main">A mejorar</Typography>
            <Typography variant="h6" fontWeight={700}>{mejorar?.fullName?.split(',')[0]}</Typography>
            <Typography variant="h4" color="warning.main" fontWeight={700}>{mejorar?.avg}</Typography>
          </CardContent>
        </Card>
        <Card sx={{ bgcolor: '#e3f2fd' }}>
          <CardContent>
            <Typography variant="overline" color="primary">Total alumnos</Typography>
            <Typography variant="h4" color="primary.main" fontWeight={700}>{alumnos.length}</Typography>
            <Typography variant="body2" color="text.secondary">Grupo activo</Typography>
          </CardContent>
        </Card>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '3fr 2fr' }, gap: 2 }}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Promedio por Materia
            </Typography>
            <ResponsiveContainer width="100%" height={280}>
              <ReBarChart data={subjectAvgs} layout="vertical" margin={{ left: 90, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 10]} tickCount={6} />
                <YAxis type="category" dataKey="materia" tick={{ fontSize: 11 }} width={90} />
                <ReTooltip formatter={(v, _, p) => [v, p.payload.fullName]} />
                <Bar dataKey="avg" radius={4}>
                  {subjectAvgs.map((s, i) => (
                    <Cell key={i} fill={s.avg >= 9 ? '#4caf50' : s.avg >= 7 ? '#ff9800' : '#f44336'} />
                  ))}
                </Bar>
              </ReBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Distribución de Promedios
            </Typography>
            <ResponsiveContainer width="100%" height={280}>
              <ReBarChart data={promDistrib}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="rango" />
                <YAxis allowDecimals={false} />
                <ReTooltip formatter={v => [`${v} alumnos`]} />
                <Bar dataKey="cantidad" radius={4}>
                  {promDistrib.map((d, i) => (
                    <Cell key={i} fill={
                      d.rango === '10' ? '#4caf50' :
                      d.rango === '9' ? '#8bc34a' :
                      d.rango === '8' ? '#ffb300' :
                      d.rango === '7' ? '#ff9800' : '#f44336'
                    } />
                  ))}
                </Bar>
              </ReBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}

export default function ConcentradoPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [grupos, setGrupos] = useState([]);
  const [selectedGrupo, setSelectedGrupo] = useState('');
  const [selectedParcial, setSelectedParcial] = useState('todos');
  const [concentrado, setConcentrado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [editCell, setEditCell] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/config/grupos').then(r => {
      setGrupos(r.data);
      if (r.data.length > 0) setSelectedGrupo(r.data[0].id);
    });
  }, []);

  useEffect(() => {
    if (selectedGrupo) { setSelectedParcial('todos'); loadConcentrado(); }
  }, [selectedGrupo]);

  const loadConcentrado = async () => {
    setLoading(true); setError(null);
    try {
      const { data } = await api.get(`/calificaciones/concentrado?grupo_id=${selectedGrupo}`);
      setConcentrado(data);
    } catch (err) {
      setError('Error al cargar concentrado');
    } finally { setLoading(false); }
  };

  // Solo materias que tienen al menos una calificación en este grupo
  const activeMaterias = useMemo(() => {
    if (!concentrado) return [];
    return concentrado.materias.filter(m =>
      concentrado.alumnos.some(a => {
        const grades = a.calificaciones_por_materia?.[m.id] || {};
        return Object.values(grades).some(v => v !== null && v !== undefined);
      })
    );
  }, [concentrado]);

  // Parciales visibles según filtro
  const visibleParciales = useMemo(() => {
    if (!concentrado) return [];
    if (selectedParcial === 'todos') return concentrado.parciales;
    return concentrado.parciales.filter(p => String(p.numero) === String(selectedParcial));
  }, [concentrado, selectedParcial]);

  const filteredAlumnos = useMemo(() => {
    if (!concentrado) return [];
    if (!search) return concentrado.alumnos;
    return concentrado.alumnos.filter(a =>
      a.nombre.toLowerCase().includes(search.toLowerCase())
    );
  }, [concentrado, search]);

  const handleEditGrade = (alumno, materia, parcialNum, value) => {
    setEditCell({ alumno: alumno.nombre, alumnoId: alumno.id, materia: materia.nombre, materiaId: materia.id, parcial: parcialNum, value });
    setEditOpen(true);
  };

  const handleSaveGrade = async (cell) => {
    setSaving(true);
    try {
      const parcialObj = concentrado.parciales.find(p => p.numero === cell.parcial);
      if (!parcialObj) return;
      await api.post('/calificaciones', {
        alumno_id: cell.alumnoId,
        materia_id: cell.materiaId,
        parcial_id: parcialObj.id,
        calificacion: cell.newValue,
      });
      setEditOpen(false);
      loadConcentrado();
      Swal.fire({ icon: 'success', title: 'Guardado', text: 'Calificación actualizada correctamente', timer: 1800, showConfirmButton: false, toast: true, position: 'top-end' });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo guardar la calificación' });
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = () => {
    window.open(`/api/export/concentrado/${selectedGrupo}`, '_blank');
  };

  const handleExportBoletas = () => {
    window.open(`/api/export/boletas-grupo/${selectedGrupo}`, '_blank');
  };

  const { materias = [], parciales = [] } = concentrado || {};

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ color: '#1a3a5c', mb: 0.5 }}>Concentrado</Typography>
          <Typography variant="body2" color="text.secondary">
            Calificaciones por materia, parcial y alumno
          </Typography>
        </Box>
<Stack direction="row" spacing={1} flexWrap="wrap">
          <Button variant="outlined" startIcon={<FileDownload />} onClick={handleExportExcel} disabled={!selectedGrupo}>
            Excel Concentrado
          </Button>
          <Button variant="outlined" startIcon={<FileDownload />} onClick={handleExportBoletas} disabled={!selectedGrupo}>
            Boletas Grupo
          </Button>
          <IconButton onClick={loadConcentrado} disabled={loading} title="Recargar">
            <Refresh />
          </IconButton>
          <Button
            variant="outlined" color="error" startIcon={<Delete />}
            disabled={!selectedGrupo}
            onClick={async () => {
              const grupoNombre = grupos.find(g => g.id === selectedGrupo)?.nombre;
              const confirm = await Swal.fire({
                title: `¿Eliminar Grupo ${grupoNombre}?`,
                html: `Se eliminarán <b>todos los alumnos, calificaciones y parciales</b> de este grupo.<br/><br/>Esta acción <b>no se puede deshacer</b>.`,
                icon: 'warning', showCancelButton: true,
                confirmButtonColor: '#c62828', cancelButtonColor: '#aaa',
                confirmButtonText: 'Sí, eliminar todo', cancelButtonText: 'Cancelar',
              });
              if (!confirm.isConfirmed) return;
              try {
                await api.delete(`/config/grupos/${selectedGrupo}`);
                Swal.fire({ icon: 'success', title: 'Eliminado', text: `Grupo ${grupoNombre} eliminado correctamente`, timer: 2000, showConfirmButton: false });
                setSelectedGrupo('');
                setConcentrado(null);
                api.get('/config/grupos').then(r => { setGrupos(r.data); if (r.data.length > 0) setSelectedGrupo(r.data[0].id); });
              } catch {
                Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo eliminar el grupo' });
              }
            }}
          >
            Eliminar Grupo
          </Button>
        </Stack>
      </Box>

{/* Filtros */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ py: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" flexWrap="wrap">
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Grupo</InputLabel>
              <Select value={selectedGrupo} label="Grupo" onChange={e => setSelectedGrupo(e.target.value)}>
                {grupos.map(g => (
                  <MenuItem key={g.id} value={g.id}>
                    Grupo {g.nombre} — Sem. {g.semestre} {g.ciclo}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Parcial</InputLabel>
              <Select value={selectedParcial} label="Parcial" onChange={e => setSelectedParcial(e.target.value)}>
                <MenuItem value="todos">Todos los parciales</MenuItem>
                {(concentrado?.parciales || []).map(p => (
                  <MenuItem key={p.id} value={String(p.numero)}>
                    {p.numero}° Parcial {p.mes ? `— ${p.mes}` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              size="small" placeholder="Buscar alumno..."
              value={search} onChange={e => setSearch(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
              sx={{ minWidth: 240 }}
            />

            {concentrado && (
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Chip label={`${activeMaterias.length} materias`} size="small" color="info" variant="outlined" />
                <Chip label={`${concentrado.alumnos.length} alumnos`} size="small" color="success" variant="outlined" />
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {loading && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, '& .MuiTab-root': { fontWeight: 600 } }}>
        <Tab icon={<TableChart fontSize="small" />} iconPosition="start" label="Tabla" />
        <Tab icon={<BarChart fontSize="small" />} iconPosition="start" label="Estadísticas" />
      </Tabs>

{tab === 0 && concentrado && (
        <Card>
          <TableContainer sx={{ maxHeight: 'calc(100vh - 340px)', overflow: 'auto' }}>
            <Table size="small" stickyHeader sx={{ fontFamily: '"Roboto Mono", "Courier New", monospace' }}>
              <TableHead>
                {/* Fila 1: materias */}
                <TableRow>
                  <TableCell sx={{ bgcolor: '#1a3a5c', color: '#fff', minWidth: 40, position: 'sticky', left: 0, zIndex: 4, fontFamily: 'inherit', fontWeight: 800 }}>#</TableCell>
                  <TableCell sx={{ bgcolor: '#1a3a5c', color: '#fff', minWidth: 220, position: 'sticky', left: 40, zIndex: 4, fontFamily: 'inherit', fontWeight: 800 }}>
                    Grupo {grupos.find(g => g.id === selectedGrupo)?.nombre}
                  </TableCell>
                  {activeMaterias.map(m => (
                    <TableCell
                      key={m.id} align="center" colSpan={visibleParciales.length + 2}
                      sx={{ bgcolor: '#1f4e79', color: '#fff', fontSize: '0.72rem', fontWeight: 800, lineHeight: 1.3, p: 1, border: '1px solid rgba(255,255,255,0.1)', minWidth: (visibleParciales.length + 2) * 52, whiteSpace: 'nowrap', fontFamily: 'inherit' }}
                    >
                      {m.nombre}
                    </TableCell>
                  ))}
                  <TableCell sx={{ bgcolor: '#c8a84b', color: '#fff', fontWeight: 800, minWidth: 80, textAlign: 'center', fontSize: '0.72rem', fontFamily: 'inherit' }}>
                    PROM SEMTR
                  </TableCell>
                </TableRow>

                {/* Fila 2: parciales */}
                <TableRow>
                  <TableCell sx={{ bgcolor: '#2d5f8a', color: '#fff', position: 'sticky', left: 0, zIndex: 4 }} />
                  <TableCell sx={{ bgcolor: '#2d5f8a', color: '#fff', position: 'sticky', left: 40, zIndex: 4 }} />
                  {activeMaterias.map(m => (
                    <React.Fragment key={m.id}>
                      {visibleParciales.map(p => (
                        <TableCell key={p.id} align="center" sx={{ bgcolor: '#2d5f8a', color: '#fff', fontSize: '0.72rem', fontWeight: 700, p: 0.75, minWidth: 50, fontFamily: 'inherit' }}>
                          {p.mes ? p.mes.substring(0, 3) : `${p.numero}°`}
                        </TableCell>
                      ))}
                      <TableCell align="center" sx={{ bgcolor: '#1a6a4a', color: '#fff', fontSize: '0.72rem', fontWeight: 700, p: 0.75, minWidth: 52, fontFamily: 'inherit' }}>PROM</TableCell>
                      <TableCell align="center" sx={{ bgcolor: '#5d1b8a', color: '#fff', fontSize: '0.72rem', fontWeight: 700, p: 0.75, minWidth: 58, fontFamily: 'inherit' }}>P.FINAL</TableCell>
                    </React.Fragment>
                  ))}
                  <TableCell sx={{ bgcolor: '#a8852d', color: '#fff' }} />
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredAlumnos.map((alumno, idx) => {
                  const promSem = alumno.prom_semestral;
                  return (
<TableRow key={alumno.id} hover sx={{ cursor: 'pointer', '&:nth-of-type(odd)': { bgcolor: '#f0f5ff' } }}>
                      <TableCell sx={{ position: 'sticky', left: 0, bgcolor: idx % 2 === 0 ? '#ffffff' : '#f0f5ff', fontWeight: 800, zIndex: 2, fontFamily: 'inherit', fontSize: '0.85rem', borderRight: '1px solid #e0e0e0' }}>
                        {alumno.numero}
                      </TableCell>
                      <TableCell sx={{ position: 'sticky', left: 40, bgcolor: idx % 2 === 0 ? '#ffffff' : '#f0f5ff', zIndex: 2, minWidth: 220, borderRight: '2px solid #c8a84b' }} onClick={() => navigate(`/boletas/${alumno.id}`)}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Avatar sx={{ width: 26, height: 26, fontSize: '0.65rem', bgcolor: '#1a3a5c' }}>
                            {alumno.nombre.charAt(0)}
                          </Avatar>
                          <Box>
                            <Typography sx={{ fontWeight: 800, lineHeight: 1.1, fontSize: '0.82rem', fontFamily: '"Roboto Mono", monospace' }}>
                              {alumno.nombre}
                            </Typography>
                            {alumno.taller && (
                              <Typography variant="caption" color="text.secondary">{alumno.taller}</Typography>
                            )}
                          </Box>
                          <OpenInNew fontSize="small" sx={{ color: '#aaa', ml: 'auto' }} />
                        </Stack>
                      </TableCell>

                      {activeMaterias.map(m => {
                        const grades = alumno.calificaciones_por_materia?.[m.id] || {};
                        const ord = alumno.ordinarios?.[m.id] ?? null;
                        const prom = calcProm(grades);
                        const promFinal = calcPromFinal(grades, ord);

                        return (
                          <React.Fragment key={m.id}>
                            {visibleParciales.map(p => {
                              const g = grades[p.numero] ?? null;
                              return (
                                <TableCell key={p.id} align="center"
                                  sx={{ p: 0.5, bgcolor: GRADE_COLOR(g), cursor: 'cell', '&:hover': { opacity: 0.8 }, minWidth: 50 }}
                                  onClick={() => handleEditGrade(alumno, m, p.numero, g)}
                                >
                                  <Typography sx={{ fontWeight: 900, fontSize: '0.85rem', fontFamily: '"Roboto Mono", monospace' }}>
                                    {g ?? '–'}
                                  </Typography>
                                </TableCell>
                              );
                            })}
                            <TableCell align="center" sx={{ p: 0.5, bgcolor: '#e8f5e9', minWidth: 52 }}>
                              <Typography sx={{ fontWeight: 800, fontSize: '0.8rem', color: '#1b5e20', fontFamily: '"Roboto Mono", monospace' }}>
                                {prom !== null ? prom.toFixed(2) : '–'}
                              </Typography>
                            </TableCell>
                            <TableCell align="center" sx={{ p: 0.5, bgcolor: '#ede7f6', minWidth: 58 }}>
                              <Typography sx={{ fontWeight: 800, fontSize: '0.8rem', color: '#4a148c', fontFamily: '"Roboto Mono", monospace' }}>
                                {promFinal !== null ? promFinal.toFixed(2) : '–'}
                              </Typography>
                            </TableCell>
                          </React.Fragment>
                        );
                      })}

                      <TableCell align="center" sx={{ bgcolor: promSem >= 8 ? '#c8e6c9' : promSem >= 6 ? '#fff9c4' : '#ffcdd2', minWidth: 80 }}>
                        <Typography sx={{ fontWeight: 900, fontSize: '0.88rem', fontFamily: '"Roboto Mono", monospace' }}>
                          {promSem !== null ? promSem.toFixed(2) : '–'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {filteredAlumnos.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={100} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      {search ? 'No se encontraron alumnos' : 'No hay datos. Importa calificaciones primero.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {tab === 1 && concentrado && (
        <StatsPanel
          alumnos={filteredAlumnos}
          materias={materias}
          parciales={parciales}
        />
      )}

      <EditGradeDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        cell={editCell}
        onSave={handleSaveGrade}
      />
    </Box>
  );
}
