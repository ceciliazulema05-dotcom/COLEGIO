import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Button, Chip, Stack, Avatar,
  Table, TableBody, TableCell, TableHead, TableRow, TableContainer,
  LinearProgress, Alert, Divider, Tabs, Tab, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField
} from '@mui/material';
import {
  ArrowBack, FileDownload, BarChart, Receipt, Edit, CheckCircle,
  TrendingUp, TrendingDown, School, Close
} from '@mui/icons-material';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart as ReBarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip as ReTooltip, Cell, ReferenceLine
} from 'recharts';
import api from '../lib/api';
import Swal from 'sweetalert2';

const MES_ORDER = ['FEBRERO', 'MARZO', 'ABRIL', 'MAYO'];

const gradeColor = (g) => {
  if (g === null || g === undefined) return '#f5f5f5';
  if (g >= 9) return '#c8e6c9';
  if (g >= 7) return '#fff9c4';
  return '#ffcdd2';
};

function EditGradeDialog({ open, onClose, materia, parcialId, parcialNum, mes, currentValue, alumnoId, onSaved }) {
  const [value, setValue] = useState('');
  useEffect(() => { setValue(currentValue !== null ? String(currentValue) : ''); }, [currentValue, open]);

  const handleSave = async () => {
    const num = value === '' ? null : parseFloat(value);
    if (num !== null && (isNaN(num) || num < 0 || num > 10)) {
      Swal.fire({ icon: 'warning', title: 'Valor inválido', text: 'La calificación debe ser entre 0 y 10', confirmButtonColor: '#1a3a5c' });
      return;
    }
    try {
      await api.post('/calificaciones', {
        alumno_id: alumnoId,
        materia_id: materia.id,
        parcial_id: parcialId,
        calificacion: num,
      });
      onSaved();
      onClose();
      Swal.fire({ icon: 'success', title: 'Guardado', timer: 1500, showConfirmButton: false, toast: true, position: 'top-end' });
    } catch {
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo guardar la calificación' });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>
        Editar — {mes}
        <IconButton onClick={onClose} sx={{ position: 'absolute', right: 8, top: 8 }}><Close /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>{materia?.nombre}</Typography>
        <TextField
          fullWidth autoFocus label="Calificación (0–10)"
          value={value} onChange={e => setValue(e.target.value)}
          type="number" inputProps={{ min: 0, max: 10, step: 0.5 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button onClick={handleSave} variant="contained" sx={{ bgcolor: '#1a3a5c' }}>Guardar</Button>
      </DialogActions>
    </Dialog>
  );
}

function StatsPanel({ materias, alumno }) {
  const radarData = materias
    .filter(m => m.prom !== null)
    .map(m => ({
      subject: m.nombre.split(' ').slice(-1)[0],
      fullName: m.nombre,
      value: Math.min(10, (m.prom || 0) * 4 / 4), // normalized
    }));

  const barData = materias
    .filter(m => m.prom !== null)
    .map(m => ({ materia: m.nombre.split(' ').pop(), prom: m.prom, fullName: m.nombre }))
    .sort((a, b) => b.prom - a.prom);

  const best = barData[0];
  const worst = barData[barData.length - 1];
  const countApproved = materias.filter(m => m.prom !== null && m.prom * 4 / 4 >= 6).length;
  const countAll = materias.filter(m => m.prom !== null).length;

  return (
    <Box sx={{ mt: 3 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: '1fr 1fr 1fr 1fr' }, gap: 2, mb: 3 }}>
        <Card sx={{ bgcolor: '#e8f5e9' }}>
          <CardContent sx={{ py: 1.5 }}>
            <Typography variant="overline" color="success.main" fontSize="0.6rem">Se le facilita</Typography>
            <Typography variant="body2" fontWeight={700} noWrap>{best?.fullName?.split(',')[0]}</Typography>
            <Typography variant="h5" color="success.main" fontWeight={700}>{best?.prom?.toFixed(1)}</Typography>
          </CardContent>
        </Card>
        <Card sx={{ bgcolor: '#fff3e0' }}>
          <CardContent sx={{ py: 1.5 }}>
            <Typography variant="overline" color="warning.main" fontSize="0.6rem">A mejorar</Typography>
            <Typography variant="body2" fontWeight={700} noWrap>{worst?.fullName?.split(',')[0]}</Typography>
            <Typography variant="h5" color="warning.main" fontWeight={700}>{worst?.prom?.toFixed(1)}</Typography>
          </CardContent>
        </Card>
        <Card sx={{ bgcolor: '#e3f2fd' }}>
          <CardContent sx={{ py: 1.5 }}>
            <Typography variant="overline" color="primary.main" fontSize="0.6rem">Prom. Semestral</Typography>
            <Typography variant="h4" color="primary.main" fontWeight={700}>{alumno.promSemestral?.toFixed(2)}</Typography>
          </CardContent>
        </Card>
        <Card sx={{ bgcolor: '#f3e5f5' }}>
          <CardContent sx={{ py: 1.5 }}>
            <Typography variant="overline" fontSize="0.6rem" color="secondary.main">Materias al corriente</Typography>
            <Typography variant="h4" fontWeight={700} color="secondary.main">{countApproved}/{countAll}</Typography>
          </CardContent>
        </Card>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Promedio por Materia
            </Typography>
            <ResponsiveContainer width="100%" height={260}>
              <ReBarChart data={barData} layout="vertical" margin={{ left: 70, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 10]} tickCount={6} />
                <YAxis type="category" dataKey="materia" tick={{ fontSize: 10 }} width={70} />
                <ReTooltip formatter={(v, _, p) => [v?.toFixed(2), p.payload.fullName]} />
                <ReferenceLine x={7} stroke="#ff9800" strokeDasharray="3 3" label={{ value: 'Mín.', position: 'insideTop', fontSize: 10 }} />
                <Bar dataKey="prom" radius={4}>
                  {barData.map((d, i) => (
                    <Cell key={i} fill={d.prom >= 9 ? '#4caf50' : d.prom >= 7 ? '#ff9800' : '#f44336'} />
                  ))}
                </Bar>
              </ReBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Perfil Académico
            </Typography>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData.slice(0, 8)}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                <PolarRadiusAxis domain={[0, 10]} tick={{ fontSize: 9 }} tickCount={4} />
                <Radar dataKey="value" stroke="#1a3a5c" fill="#1a3a5c" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}

export default function BoletaDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [alumno, setAlumno] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(0);
  const [editDialog, setEditDialog] = useState({ open: false, materia: null, parcialId: null, parcialNum: null, mes: '', val: null });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/alumnos/${id}`);
      setAlumno(data);
    } catch (err) {
      setError('Error al cargar la boleta');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  if (loading) return <LinearProgress sx={{ mt: 4, borderRadius: 2 }} />;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!alumno) return null;

  const { materias = [], parciales = [], promSemestral } = alumno;

  const handleEditClick = (materia, parcial, val) => {
    setEditDialog({ open: true, materia, parcialId: parcial.id, parcialNum: parcial.numero, mes: parcial.mes || `${parcial.numero}°`, val });
  };

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
        <IconButton onClick={() => navigate('/boletas')} sx={{ border: '1px solid #ddd' }}>
          <ArrowBack />
        </IconButton>
        <Avatar sx={{ bgcolor: '#1a3a5c', width: 52, height: 52, fontWeight: 700 }}>
          {alumno.nombre.split(' ').slice(0, 2).map(w => w[0]).join('')}
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#1a3a5c' }}>{alumno.nombre}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
            <Chip label={`Grupo ${alumno.grupo?.nombre}`} size="small" />
            <Chip label={`Sem. ${alumno.grupo?.semestre} ${alumno.grupo?.ciclo}`} size="small" variant="outlined" />
            {alumno.taller && <Chip label={alumno.taller} size="small" color="secondary" />}
          </Stack>
        </Box>
        <Button
          variant="outlined" startIcon={<FileDownload />} size="small"
          onClick={() => window.open(`/api/export/boleta/${id}`, '_blank')}
        >
          Exportar Boleta
        </Button>
      </Stack>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, '& .MuiTab-root': { fontWeight: 600 } }}>
        <Tab icon={<Receipt fontSize="small" />} iconPosition="start" label="Boleta" />
        <Tab icon={<BarChart fontSize="small" />} iconPosition="start" label="Estadísticas" />
      </Tabs>

      {tab === 0 && (
        <Card>
          {/* Header institucional */}
          <CardContent sx={{ borderBottom: '2px solid #1a3a5c', pb: 1.5 }}>
            <Typography variant="body2" align="center" sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
              Gobierno del Estado Libre y Soberano de Sinaloa • Secretaría de Educación Pública y Cultura • Subsecretaría de Educación Media Superior
            </Typography>
            <Typography variant="h6" align="center" fontWeight={700} sx={{ mt: 0.5 }}>
              COLEGIO JOSEFA ORTIZ DE DOMÍNGUEZ PREPARATORIA
            </Typography>
            <Typography variant="body2" align="center" sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
              CICLO {alumno.grupo?.ciclo} • Javier Mina No. 264 Los Mochis, Ahome, Sinaloa.
            </Typography>
            <Typography variant="h6" align="center" sx={{ mt: 1, bgcolor: '#1a3a5c', color: '#fff', py: 0.5, borderRadius: 1, fontWeight: 700 }}>
              BOLETA DE CALIFICACIONES
            </Typography>
          </CardContent>

          <CardContent sx={{ pb: 1 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between">
              <Typography variant="body1">
                <strong>Nombre del Alumno:</strong> {alumno.nombre.split(' ').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ')}
              </Typography>
              <Typography variant="body1">
                <strong>Semestre:</strong> {alumno.grupo?.semestre}   {alumno.grupo?.ciclo}   &nbsp;&nbsp;
                <strong>Grupo:</strong> {alumno.grupo?.nombre}
              </Typography>
            </Stack>
          </CardContent>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#1a3a5c' }}>
                  <TableCell sx={{ color: '#fff', fontWeight: 700, minWidth: 260 }}>ASIGNATURAS</TableCell>
                  {parciales.map(p => (
                    <TableCell key={p.id} align="center" sx={{ color: '#fff', fontWeight: 700, minWidth: 55 }}>
                      {p.mes ? p.mes.substring(0, 3).toUpperCase() : `${p.numero}°`}
                    </TableCell>
                  ))}
                  {/* Pad to 4 columns */}
                  {Array.from({ length: Math.max(0, 4 - parciales.length) }).map((_, i) => (
                    <TableCell key={`pad-${i}`} align="center" sx={{ color: '#fff', fontWeight: 700, minWidth: 55 }}>–</TableCell>
                  ))}
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700, minWidth: 100 }}>PROMEDIO PARCIAL</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700, minWidth: 80 }}>ORDINARIO</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700, minWidth: 120 }}>PROMEDIO FINAL</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {materias.map((m, idx) => {
                  const nombreDisplay = m.es_taller ? `TALLER-${alumno.taller || m.nombre}` : m.nombre;
                  return (
                    <TableRow key={m.id} sx={{ '&:nth-of-type(odd)': { bgcolor: '#f8fafc' } }} hover>
                      <TableCell sx={{ fontWeight: 500, fontSize: '0.8rem' }}>{nombreDisplay}</TableCell>
                      {parciales.map(p => {
                        const g = m.calificaciones?.[p.numero] ?? null;
                        return (
                          <TableCell
                            key={p.id} align="center"
                            sx={{ bgcolor: gradeColor(g), cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
                            onClick={() => handleEditClick(m, p, g)}
                          >
                            <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.3}>
                              <Typography variant="body2" fontWeight={700}>{g ?? '–'}</Typography>
                              <Edit sx={{ fontSize: 10, opacity: 0.4 }} />
                            </Stack>
                          </TableCell>
                        );
                      })}
                      {Array.from({ length: Math.max(0, 4 - parciales.length) }).map((_, i) => (
                        <TableCell key={`pad-${i}`} align="center" sx={{ color: '#bbb' }}>–</TableCell>
                      ))}
                      <TableCell align="center" sx={{ bgcolor: '#e8f5e9', fontWeight: 700, color: '#2e7d32' }}>
                        {m.prom !== null ? m.prom.toFixed(2) : '–'}
                      </TableCell>
                      <TableCell align="center" sx={{ bgcolor: '#ede7f6', fontWeight: 700 }}>
                        {m.ordinario ?? '–'}
                      </TableCell>
                      <TableCell align="center" sx={{ bgcolor: '#e3f2fd', fontWeight: 700, color: '#1a3a5c' }}>
                        {m.promFinal !== null ? m.promFinal.toFixed(4) : '–'}
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* Fila de promedio semestral */}
                <TableRow sx={{ bgcolor: '#1a3a5c' }}>
                  <TableCell colSpan={4 + 1} sx={{ color: '#fff', fontWeight: 700, textAlign: 'right', pr: 3 }}>
                    Promedio Semestre {alumno.grupo?.semestre}
                  </TableCell>
                  <TableCell colSpan={3} align="center" sx={{ bgcolor: '#c8a84b' }}>
                    <Typography variant="h6" fontWeight={700} sx={{ color: '#fff' }}>
                      {promSemestral?.toFixed(4) || '–'}
                    </Typography>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>

          {/* Firmas */}
          <CardContent sx={{ pt: 4, pb: 3 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, mt: 2 }}>
              <Box sx={{ textAlign: 'center', borderTop: '1px solid #333', pt: 1 }}>
                <Typography variant="body2">Lic. Francisco Palma Alvarado</Typography>
                <Typography variant="body2" fontWeight={700}>DIRECTOR</Typography>
              </Box>
              <Box sx={{ textAlign: 'center', borderTop: '1px solid #333', pt: 1 }}>
                <Typography variant="body2">Prof. José Daniel Moreno Guerrero</Typography>
                <Typography variant="body2" fontWeight={700}>SUBDIRECTOR</Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}

      {tab === 1 && <StatsPanel materias={materias} alumno={alumno} />}

      <EditGradeDialog
        open={editDialog.open}
        onClose={() => setEditDialog(d => ({ ...d, open: false }))}
        materia={editDialog.materia}
        parcialId={editDialog.parcialId}
        parcialNum={editDialog.parcialNum}
        mes={editDialog.mes}
        currentValue={editDialog.val}
        alumnoId={id}
        onSaved={load}
      />
    </Box>
  );
}
