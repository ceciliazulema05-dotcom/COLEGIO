import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Card, CardContent, FormControl, InputLabel,
  Select, MenuItem, Stack, Chip, LinearProgress, Alert, Divider, Avatar
} from '@mui/material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, ScatterChart, Scatter, ZAxis, Legend, ReferenceLine
} from 'recharts';
import api from '../lib/api';

const COLORS = ['#1a3a5c', '#2d5f8a', '#4a8fc7', '#c8a84b', '#e6c97a', '#4caf50', '#ff9800', '#f44336', '#9c27b0'];

export default function EstadisticasPage() {
  const [grupos, setGrupos] = useState([]);
  const [selectedGrupo, setSelectedGrupo] = useState('');
  const [concentrado, setConcentrado] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/config/grupos').then(r => {
      setGrupos(r.data);
      if (r.data.length > 0) setSelectedGrupo(r.data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!selectedGrupo) return;
    setLoading(true);
    api.get(`/calificaciones/concentrado?grupo_id=${selectedGrupo}`)
      .then(r => setConcentrado(r.data))
      .finally(() => setLoading(false));
  }, [selectedGrupo]);

  const stats = useMemo(() => {
    if (!concentrado) return null;
    const { alumnos, materias } = concentrado;

    // Promedio real por materia (not divided by 4)
    const subjectStats = materias.map(m => {
      const allGrades = [];
      alumnos.forEach(a => {
        const grades = a.calificaciones_por_materia?.[m.id] || {};
        const vals = Object.values(grades).filter(v => v !== null);
        if (vals.length > 0) {
          const avg = vals.reduce((x, y) => x + y, 0) / vals.length;
          allGrades.push(avg);
        }
      });
      const avg = allGrades.length ? allGrades.reduce((a, b) => a + b, 0) / allGrades.length : 0;
      const min = allGrades.length ? Math.min(...allGrades) : 0;
      const max = allGrades.length ? Math.max(...allGrades) : 0;
      return {
        id: m.id,
        nombre: m.nombre,
        short: m.nombre.split(' ').slice(-2).join(' '),
        avg: Math.round(avg * 100) / 100,
        min: Math.round(min * 100) / 100,
        max: Math.round(max * 100) / 100,
        count: allGrades.length,
      };
    }).filter(s => s.count > 0);

    // Ranking alumnos
    const alumnoStats = alumnos.map(a => {
      const grades = [];
      materias.forEach(m => {
        const cal = a.calificaciones_por_materia?.[m.id] || {};
        const vals = Object.values(cal).filter(v => v !== null);
        if (vals.length > 0) grades.push(vals.reduce((x, y) => x + y, 0) / vals.length);
      });
      const avg = grades.length ? grades.reduce((x, y) => x + y, 0) / grades.length : 0;
      return { ...a, realAvg: Math.round(avg * 100) / 100 };
    }).sort((a, b) => b.realAvg - a.realAvg);

    // Evolución por parcial
    const parcialEvol = (concentrado.parciales || []).map(p => {
      const grades = [];
      alumnos.forEach(a => {
        materias.forEach(m => {
          const g = a.calificaciones_por_materia?.[m.id]?.[p.numero];
          if (g !== null && g !== undefined) grades.push(g);
        });
      });
      const avg = grades.length ? grades.reduce((x, y) => x + y, 0) / grades.length : 0;
      return { parcial: `${p.numero}° ${p.mes || ''}`, avg: Math.round(avg * 100) / 100 };
    });

    // Distribución de calificaciones
    const allGrades = [];
    alumnos.forEach(a => materias.forEach(m => {
      const cal = a.calificaciones_por_materia?.[m.id] || {};
      Object.values(cal).forEach(g => { if (g !== null) allGrades.push(g); });
    }));
    const distribBuckets = { '10': 0, '9': 0, '8': 0, '7': 0, '6': 0, '<6': 0 };
    allGrades.forEach(g => {
      if (g === 10) distribBuckets['10']++;
      else if (g >= 9) distribBuckets['9']++;
      else if (g >= 8) distribBuckets['8']++;
      else if (g >= 7) distribBuckets['7']++;
      else if (g >= 6) distribBuckets['6']++;
      else distribBuckets['<6']++;
    });
    const distribData = Object.entries(distribBuckets).map(([k, v]) => ({ rango: k, cantidad: v, pct: allGrades.length ? Math.round(v / allGrades.length * 100) : 0 }));

    const groupAvg = alumnoStats.reduce((a, b) => a + b.realAvg, 0) / (alumnoStats.length || 1);

    return { subjectStats, alumnoStats, parcialEvol, distribData, groupAvg: Math.round(groupAvg * 100) / 100, totalGrades: allGrades.length };
  }, [concentrado]);

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ color: '#1a3a5c', mb: 0.5 }}>Estadísticas</Typography>
        <Typography variant="body2" color="text.secondary">
          Análisis de rendimiento académico del grupo
        </Typography>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ py: 2 }}>
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel>Grupo</InputLabel>
            <Select value={selectedGrupo} label="Grupo" onChange={e => setSelectedGrupo(e.target.value)}>
              {grupos.map(g => (
                <MenuItem key={g.id} value={g.id}>Grupo {g.nombre} — Sem. {g.semestre} {g.ciclo}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </CardContent>
      </Card>

      {loading && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}

      {stats && (
        <>
          {/* KPIs */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
            {[
              { label: 'Promedio del Grupo', value: stats.groupAvg, color: '#1a3a5c', bg: '#e3f2fd' },
              { label: 'Total Calificaciones', value: stats.totalGrades, color: '#2e7d32', bg: '#e8f5e9' },
              { label: 'Mejor Materia', value: stats.subjectStats.sort((a,b)=>b.avg-a.avg)[0]?.avg, color: '#1b5e20', bg: '#c8e6c9' },
              { label: 'Materia a Reforzar', value: stats.subjectStats.sort((a,b)=>a.avg-b.avg)[0]?.avg, color: '#b71c1c', bg: '#ffcdd2' },
            ].map((kpi, i) => (
              <Card key={i} sx={{ bgcolor: kpi.bg }}>
                <CardContent sx={{ py: 1.5 }}>
                  <Typography variant="overline" fontSize="0.6rem" sx={{ color: kpi.color }}>{kpi.label}</Typography>
                  <Typography variant="h4" fontWeight={700} sx={{ color: kpi.color }}>{kpi.value}</Typography>
                </CardContent>
              </Card>
            ))}
          </Box>

          {/* Gráfica materia rendimiento */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' }, gap: 2, mb: 2 }}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  Promedio por Materia (Escala Real)
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stats.subjectStats} layout="vertical" margin={{ left: 110, right: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 10]} tickCount={6} />
                    <YAxis type="category" dataKey="short" tick={{ fontSize: 10 }} width={110} />
                    <Tooltip formatter={(v, k, p) => [v, p.payload.nombre]} />
                    <ReferenceLine x={7} stroke="#ff9800" strokeDasharray="3 3" />
                    <ReferenceLine x={9} stroke="#4caf50" strokeDasharray="3 3" />
                    <Bar dataKey="avg" radius={4} name="Promedio">
                      {stats.subjectStats.map((s, i) => (
                        <Cell key={i} fill={s.avg >= 9 ? '#4caf50' : s.avg >= 7 ? '#ff9800' : '#f44336'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  Distribución de Calificaciones
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stats.distribData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="rango" />
                    <YAxis />
                    <Tooltip formatter={(v, _, p) => [`${v} (${p.payload.pct}%)`]} />
                    <Bar dataKey="cantidad" radius={4} name="Cantidad">
                      {stats.distribData.map((d, i) => (
                        <Cell key={i} fill={
                          d.rango === '10' ? '#1b5e20' :
                          d.rango === '9' ? '#4caf50' :
                          d.rango === '8' ? '#8bc34a' :
                          d.rango === '7' ? '#ff9800' :
                          d.rango === '6' ? '#ff5722' : '#c62828'
                        } />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Box>

          {/* Evolución por parcial */}
          {stats.parcialEvol.length > 1 && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  Evolución del Grupo por Parcial
                </Typography>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={stats.parcialEvol}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="parcial" />
                    <YAxis domain={[6, 10]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="avg" stroke="#1a3a5c" strokeWidth={3} dot={{ r: 5, fill: '#c8a84b' }} name="Promedio Grupo" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Ranking alumnos */}
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                Ranking de Alumnos
              </Typography>
              <Stack spacing={1}>
                {stats.alumnoStats.slice(0, 10).map((a, i) => (
                  <Box key={a.id}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Typography variant="body2" fontWeight={700} sx={{ width: 24, color: i < 3 ? '#c8a84b' : 'text.secondary' }}>
                        {i + 1}
                      </Typography>
                      <Avatar sx={{ width: 30, height: 30, fontSize: '0.7rem', bgcolor: '#1a3a5c' }}>
                        {a.nombre.charAt(0)}
                      </Avatar>
                      <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>{a.nombre}</Typography>
                      <Box sx={{ width: 160 }}>
                        <LinearProgress
                          variant="determinate"
                          value={(a.realAvg / 10) * 100}
                          sx={{
                            height: 8, borderRadius: 4,
                            bgcolor: '#f0f0f0',
                            '& .MuiLinearProgress-bar': {
                              bgcolor: a.realAvg >= 9 ? '#4caf50' : a.realAvg >= 7 ? '#ff9800' : '#f44336',
                            }
                          }}
                        />
                      </Box>
                      <Chip
                        label={a.realAvg.toFixed(1)}
                        size="small"
                        sx={{
                          fontWeight: 700, minWidth: 48,
                          bgcolor: a.realAvg >= 9 ? '#c8e6c9' : a.realAvg >= 7 ? '#fff9c4' : '#ffcdd2',
                        }}
                      />
                    </Stack>
                    {i < stats.alumnoStats.length - 1 && <Divider sx={{ mt: 1 }} />}
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </>
      )}

      {!stats && !loading && (
        <Alert severity="info">
          Selecciona un grupo para ver estadísticas. Asegúrate de haber importado calificaciones primero.
        </Alert>
      )}
    </Box>
  );
}
