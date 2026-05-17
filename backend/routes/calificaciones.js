const express = require('express');
const router = express.Router();
const supabase = require('../utils/supabase');

// GET /api/calificaciones/concentrado?grupo_id=
router.get('/concentrado', async (req, res) => {
  try {
    const { grupo_id } = req.query;
    if (!grupo_id) return res.status(400).json({ error: 'grupo_id requerido' });

    const [alumnosRes, calRes, ordRes, parcialesRes, materiasRes] = await Promise.all([
      supabase.from('alumnos').select('id, numero, nombre, taller').eq('grupo_id', grupo_id).order('numero'),
      supabase.from('calificaciones').select(`
        alumno_id, materia_id, calificacion,
        parcial:parciales(numero)
      `).in('alumno_id',
        (await supabase.from('alumnos').select('id').eq('grupo_id', grupo_id)).data?.map(a => a.id) || []
      ),
      supabase.from('ordinarios').select('alumno_id, materia_id, calificacion').in('alumno_id',
        (await supabase.from('alumnos').select('id').eq('grupo_id', grupo_id)).data?.map(a => a.id) || []
      ),
      supabase.from('parciales').select('id, numero, mes').eq('grupo_id', grupo_id).order('numero'),
supabase.from('materias').select('id, nombre, orden, es_taller').order('orden'),
    ]);

    const todasMaterias = materiasRes.data || [];
    const parciales = parcialesRes.data || [];
    const alumnos = alumnosRes.data || [];

    // Mapas de calificaciones
    const calMap = {};
    for (const c of (calRes.data || [])) {
      if (!calMap[c.alumno_id]) calMap[c.alumno_id] = {};
      if (!calMap[c.alumno_id][c.materia_id]) calMap[c.alumno_id][c.materia_id] = {};
      calMap[c.alumno_id][c.materia_id][c.parcial.numero] = c.calificacion;
    }

    const ordMap = {};
    for (const o of (ordRes.data || [])) {
      if (!ordMap[o.alumno_id]) ordMap[o.alumno_id] = {};
      ordMap[o.alumno_id][o.materia_id] = o.calificacion;
    }

    // Solo las materias que tienen al menos una calificación en este grupo
    const materiasConCalif = new Set();
    for (const c of (calRes.data || [])) materiasConCalif.add(c.materia_id);
    const materias = todasMaterias.filter(m => materiasConCalif.has(m.id));

    // Construir respuesta
    const alumnosConCalif = alumnos.map(a => {
      const calPorMateria = {};
      const ordPorMateria = {};
      let promSemTotal = 0;

      for (const m of materias) {
        const grades = calMap[a.id]?.[m.id] || {};
        const ord = ordMap[a.id]?.[m.id] ?? null;
        const available = Object.values(grades).filter(v => v !== null);
        const prom = available.length > 0 ? available.reduce((a, b) => a + b, 0) / 4 : null;
        const promFinal = prom !== null ? (ord !== null ? (prom + ord) / 2 : prom / 2) : null;

        calPorMateria[m.id] = grades;
        ordPorMateria[m.id] = ord;
        if (promFinal !== null) promSemTotal += promFinal;
      }

      return {
        ...a,
        calificaciones_por_materia: calPorMateria,
        ordinarios: ordPorMateria,
        prom_semestral: Math.round((promSemTotal / (materias.length || 1)) * 1000000) / 1000000,
      };
    });

    res.json({ alumnos: alumnosConCalif, materias, parciales });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/calificaciones/:id - editar calificación
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { calificacion } = req.body;
    const { data, error } = await supabase
      .from('calificaciones')
      .update({ calificacion, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/calificaciones - crear/actualizar calificación
router.post('/', async (req, res) => {
  try {
    const { alumno_id, materia_id, parcial_id, calificacion } = req.body;
    const { data, error } = await supabase
      .from('calificaciones')
      .upsert({ alumno_id, materia_id, parcial_id, calificacion, updated_at: new Date().toISOString() },
        { onConflict: 'alumno_id,materia_id,parcial_id' })
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/calificaciones - eliminar calificación
router.delete('/', async (req, res) => {
  try {
    const { alumno_id, materia_id, parcial_id } = req.body;
    const { error } = await supabase
      .from('calificaciones')
      .delete()
      .eq('alumno_id', alumno_id)
      .eq('materia_id', materia_id)
      .eq('parcial_id', parcial_id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/calificaciones/ordinario - crear/actualizar ordinario
router.put('/ordinario/upsert', async (req, res) => {
  try {
    const { alumno_id, materia_id, calificacion } = req.body;
    const { data, error } = await supabase
      .from('ordinarios')
      .upsert({ alumno_id, materia_id, calificacion, updated_at: new Date().toISOString() },
        { onConflict: 'alumno_id,materia_id' })
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
