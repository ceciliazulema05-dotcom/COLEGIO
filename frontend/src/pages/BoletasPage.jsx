import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, TextField, InputAdornment,
  Grid, Avatar, Chip, Stack, Button, FormControl, InputLabel,
  Select, MenuItem, LinearProgress, Alert, Divider, IconButton, Tooltip
} from '@mui/material';
import {
  Search, School, FileDownload, OpenInNew, Person, FilterList
} from '@mui/icons-material';
import api from '../lib/api';

const TALLER_COLORS = {
  DIBUJO: '#e91e63', MÚSICA: '#9c27b0', DANZA: '#3f51b5',
  VOLEIBOL: '#00897b', PLAYLAB: '#f57c00', DEFAULT: '#607d8b'
};

function AlumnoCard({ alumno, onClick }) {
  const tallerColor = TALLER_COLORS[alumno.taller?.toUpperCase()] || TALLER_COLORS.DEFAULT;
  const initials = alumno.nombre.split(' ').slice(0, 2).map(w => w[0]).join('');

  return (
    <Card
      onClick={onClick}
      sx={{
        cursor: 'pointer', transition: 'all 0.2s',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' },
        border: '1px solid rgba(0,0,0,0.08)',
      }}
    >
      <CardContent sx={{ p: 2 }}>
        <Stack direction="row" alignItems="flex-start" spacing={1.5}>
          <Avatar
            sx={{ width: 48, height: 48, bgcolor: '#1a3a5c', fontWeight: 700, fontSize: '1rem' }}
          >
            {initials}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2, mb: 0.5 }}>
              {alumno.nombre}
            </Typography>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5}>
              <Chip label={`Grupo ${alumno.grupo?.nombre}`} size="small" sx={{ fontSize: '0.65rem', height: 18 }} />
              {alumno.taller && (
                <Chip
                  label={alumno.taller} size="small"
                  sx={{ fontSize: '0.65rem', height: 18, bgcolor: tallerColor, color: '#fff' }}
                />
              )}
            </Stack>
          </Box>
          <OpenInNew fontSize="small" sx={{ color: '#aaa', mt: 0.5 }} />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function BoletasPage() {
  const navigate = useNavigate();
  const [alumnos, setAlumnos] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedGrupo, setSelectedGrupo] = useState('');

  useEffect(() => {
    api.get('/config/grupos').then(r => setGrupos(r.data));
    loadAlumnos();
  }, []);

  const loadAlumnos = async (grupoId = '', q = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (grupoId) params.set('grupo_id', grupoId);
      if (q) params.set('search', q);
      const { data } = await api.get(`/alumnos?${params}`);
      setAlumnos(data);
    } catch (err) {
      setError('Error al cargar alumnos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadAlumnos(selectedGrupo, search);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, selectedGrupo]);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ color: '#1a3a5c', mb: 0.5 }}>Boletas</Typography>
          <Typography variant="body2" color="text.secondary">
            Busca alumnos y accede a su boleta individual
          </Typography>
        </Box>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ py: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth placeholder="Buscar por nombre del alumno..."
              value={search} onChange={e => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                )
              }}
            />
            <FormControl size="medium" sx={{ minWidth: 200 }}>
              <InputLabel>Filtrar por grupo</InputLabel>
              <Select
                value={selectedGrupo} label="Filtrar por grupo"
                onChange={e => setSelectedGrupo(e.target.value)}
              >
                <MenuItem value="">Todos los grupos</MenuItem>
                {grupos.map(g => (
                  <MenuItem key={g.id} value={g.id}>Grupo {g.nombre} — {g.ciclo}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </CardContent>
      </Card>

      {loading && <LinearProgress sx={{ mb: 2, borderRadius: 2 }} />}
      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}

      <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          {alumnos.length} alumno{alumnos.length !== 1 ? 's' : ''} encontrado{alumnos.length !== 1 ? 's' : ''}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Haz clic en una tarjeta para ver la boleta completa
        </Typography>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr', lg: '1fr 1fr 1fr 1fr' }, gap: 2 }}>
        {alumnos.map(alumno => (
          <AlumnoCard
            key={alumno.id}
            alumno={alumno}
            onClick={() => navigate(`/boletas/${alumno.id}`)}
          />
        ))}
      </Box>

      {alumnos.length === 0 && !loading && (
        <Card sx={{ py: 8, textAlign: 'center' }}>
          <School sx={{ fontSize: 64, color: '#ddd', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            {search ? 'No se encontraron alumnos' : 'Aún no hay alumnos registrados'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {!search && 'Importa calificaciones para crear alumnos automáticamente'}
          </Typography>
          {!search && (
            <Button variant="contained" href="/import" sx={{ mt: 2, bgcolor: '#1a3a5c' }}>
              Ir a Importar
            </Button>
          )}
        </Card>
      )}
    </Box>
  );
}
