import { useState, useEffect } from 'react';
import {
  Box, Paper, Typography, TextField, Button, Grid, Divider,
  Alert, Snackbar, CircularProgress, Avatar, Chip, Card, CardContent
} from '@mui/material';
import {
  School, Save, Settings, Person, Phone, LocationOn, Badge
} from '@mui/icons-material';
import api from '../lib/api';
import Swal from 'sweetalert2';

export default function ConfigPage() {
  const [config, setConfig] = useState({
    nombre_escuela: '',
    ciclo_escolar: '',
    direccion: '',
    clave_centro: '',
    telefono: '',
    director: '',
    subdirector: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });

  useEffect(() => {
    api.get('/config').then(r => {
      if (r.data) setConfig(prev => ({ ...prev, ...r.data }));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleChange = (field) => (e) => setConfig(prev => ({ ...prev, [field]: e.target.value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/config', config);
      Swal.fire({ icon: 'success', title: '¡Guardado!', text: 'Configuración actualizada correctamente', timer: 2000, showConfirmButton: false, toast: true, position: 'top-end' });
    } catch {
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo guardar la configuración' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight={300}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box maxWidth={900} mx="auto">
      {/* Header */}
      <Box display="flex" alignItems="center" gap={2} mb={4}>
        <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
          <Settings />
        </Avatar>
        <Box>
          <Typography variant="h5" fontWeight={700}>Configuración del Sistema</Typography>
          <Typography variant="body2" color="text.secondary">
            Datos institucionales del plantel
          </Typography>
        </Box>
      </Box>

      {/* Preview Card */}
      <Card sx={{ mb: 4, background: 'linear-gradient(135deg, #1a3a5c 0%, #2d5f8a 100%)', color: 'white' }}>
        <CardContent sx={{ py: 3 }}>
          <Box textAlign="center">
            <School sx={{ fontSize: 40, mb: 1, color: '#c8a84b' }} />
            <Typography variant="h6" fontWeight={700}>
              {config.nombre_escuela || 'NOMBRE DE LA INSTITUCIÓN'}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.85, mt: 0.5 }}>
              CICLO ESCOLAR {config.ciclo_escolar || '—'}
            </Typography>
            <Box display="flex" justifyContent="center" gap={2} mt={2} flexWrap="wrap">
              {config.clave_centro && (
                <Chip label={`Clave: ${config.clave_centro}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: 'white' }} />
              )}
              {config.telefono && (
                <Chip label={`Tel: ${config.telefono}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: 'white' }} />
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Form */}
      <Paper sx={{ p: 4 }}>
        <Box display="flex" alignItems="center" gap={1} mb={3}>
          <School color="primary" />
          <Typography variant="h6" fontWeight={600}>Datos del Plantel</Typography>
        </Box>

        <Grid container spacing={3}>
          <Grid item xs={12}>
            <TextField
              fullWidth label="Nombre de la Institución" value={config.nombre_escuela}
              onChange={handleChange('nombre_escuela')}
              InputProps={{ startAdornment: <School sx={{ mr: 1, color: 'text.secondary' }} /> }}
              helperText="Nombre oficial completo del plantel"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Ciclo Escolar" value={config.ciclo_escolar}
              onChange={handleChange('ciclo_escolar')}
              placeholder="Ej: 2025-2026"
              helperText="Formato: AAAA-AAAA"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Clave del Centro de Trabajo" value={config.clave_centro}
              onChange={handleChange('clave_centro')}
              InputProps={{ startAdornment: <Badge sx={{ mr: 1, color: 'text.secondary' }} /> }}
              placeholder="Ej: 25PBH0127G"
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth label="Dirección" value={config.direccion}
              onChange={handleChange('direccion')}
              InputProps={{ startAdornment: <LocationOn sx={{ mr: 1, color: 'text.secondary' }} /> }}
              placeholder="Ej: Javier Mina No. 264, Los Mochis, Ahome, Sinaloa"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Teléfono" value={config.telefono}
              onChange={handleChange('telefono')}
              InputProps={{ startAdornment: <Phone sx={{ mr: 1, color: 'text.secondary' }} /> }}
              placeholder="Ej: 6688-181765"
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 4 }} />

        <Box display="flex" alignItems="center" gap={1} mb={3}>
          <Person color="primary" />
          <Typography variant="h6" fontWeight={600}>Personal Directivo</Typography>
        </Box>

        <Grid container spacing={3}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Director(a)" value={config.director}
              onChange={handleChange('director')}
              placeholder="Ej: Lic. Francisco Palma Alvarado"
              helperText="Nombre completo con grado académico"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Subdirector(a)" value={config.subdirector}
              onChange={handleChange('subdirector')}
              placeholder="Ej: Prof. José Daniel Moreno Guerrero"
              helperText="Nombre completo con grado académico"
            />
          </Grid>
        </Grid>

        <Box display="flex" justifyContent="flex-end" mt={4}>
          <Button
            variant="contained" size="large" startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <Save />}
            onClick={handleSave} disabled={saving}
            sx={{ px: 4, py: 1.5, fontWeight: 600 }}
          >
            {saving ? 'Guardando...' : 'Guardar Configuración'}
          </Button>
        </Box>
      </Paper>

      <Snackbar open={snack.open} autoHideDuration={4000} onClose={() => setSnack(p => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snack.severity} onClose={() => setSnack(p => ({ ...p, open: false }))} sx={{ width: '100%' }}>
          {snack.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
