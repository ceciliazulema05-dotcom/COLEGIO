const express = require('express');
const router = express.Router();
const supabase = require('../utils/supabase');

// GET /api/alumnos?grupo_id=&search=
router.get('/', async (req, res) => {
  try {
    const { grupo_id, search } = req.query;

    let query = supabase
      .from('alumnos')
      .select(`
        id, numero, nombre, taller,
        grupo:grupos(id, nombre, semestre, ciclo)
      `)
      .order('numero');

    if (grupo_id) query = query.eq('grupo_id', grupo_id);
    if (search) query = query.ilike('nombre', `%${search}%`);

    const { data, error } = await query;
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/alumnos/:id - alumno con todas sus calificaciones
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [alumnoRes, calRes, ordRes] = await Promise.all([
      supabase.from('alumnos').select(`
        id, numero, nombre, taller,
        grupo:grupos(id, nombre, semestre, ciclo)
      `).eq('id', id).single(),

      supabase.from('calificaciones').select(`
        id, calificacion,
        materia:materias(id, nombre, orden, es_taller),
        parcial:parciales(id, numero, mes)
      `).eq('alumno_id', id).order('materia_id'),

      supabase.from('ordinarios').select(`
        id, calificacion,
        materia:materias(id, nombre, orden, es_taller)
      `).eq('alumno_id', id),
    ]);

    if (alumnoRes.error) throw alumnoRes.error;

    // Obtener parciales del grupo
    const { data: parciales } = await supabase
      .from('parciales')
      .select('id, numero, mes')
      .eq('grupo_id', alumnoRes.data.grupo.id)
      .order('numero');

// Solo materias que este alumno tiene calificaciones
    const calMap = {};
    for (const cal of (calRes.data || [])) {
      if (!calMap[cal.materia.id]) calMap[cal.materia.id] = {};
      calMap[cal.materia.id][cal.parcial.numero] = cal.calificacion;
    }

    const ordMap = {};
    for (const ord of (ordRes.data || [])) {
      ordMap[ord.materia.id] = ord.calificacion;
    }

    const matIdsConCalif = [...new Set((calRes.data || []).map(c => c.materia.id))];
    const { data: materias } = await supabase
      .from('materias')
      .select('id, nombre, orden, es_taller')
      .in('id', matIdsConCalif)
      .order('orden');

    // Construir materias con calificaciones
    const materiasConCalif = (materias || []).map(m => {
      const calificaciones = calMap[m.id] || {};
      const ordinario = ordMap[m.id] ?? null;
      const available = Object.values(calificaciones).filter(v => v !== null);
      const prom = available.length > 0 ? available.reduce((a, b) => a + b, 0) / 4 : null;
      const promFinal = prom !== null ? (ordinario !== null ? (prom + ordinario) / 2 : prom / 2) : null;

      return {
        ...m,
        calificaciones,
        ordinario,
        prom: prom !== null ? Math.round(prom * 100) / 100 : null,
        promFinal: promFinal !== null ? Math.round(promFinal * 1000000) / 1000000 : null,
      };
    });

    const promSemTotal = materiasConCalif.reduce((a, m) => a + (m.promFinal || 0), 0);
    const promSemestral = Math.round((promSemTotal / materias.length) * 1000000) / 1000000;

    res.json({
      ...alumnoRes.data,
      materias: materiasConCalif,
      parciales,
      promSemestral,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/alumnos/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, numero, taller } = req.body;
    const { data, error } = await supabase
      .from('alumnos')
      .update({ nombre, numero, taller })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/alumnos/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('alumnos').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/alumnos/grupos/list
router.get('/grupos/list', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('grupos')
      .select('id, nombre, semestre, ciclo')
      .order('nombre');
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
