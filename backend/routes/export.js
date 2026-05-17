const express = require('express');
const router = express.Router();
const supabase = require('../utils/supabase');
const { generateConcentradoExcel } = require('../utils/exportConcentrado');
const { generateBoletaExcel } = require('../utils/exportBoleta');

// GET /api/export/concentrado/:grupo_id
router.get('/concentrado/:grupo_id', async (req, res) => {
  try {
    const { grupo_id } = req.params;

    const { data: grupo } = await supabase.from('grupos').select('*').eq('id', grupo_id).single();
    const { data: config } = await supabase.from('school_config').select('*').eq('id', 1).single();
    const { data: parciales } = await supabase.from('parciales').select('*').eq('grupo_id', grupo_id).order('numero');
    const { data: alumnos } = await supabase.from('alumnos').select('id, numero, nombre, taller').eq('grupo_id', grupo_id).order('numero');

    if (!alumnos?.length) return res.status(404).json({ error: 'No hay alumnos en este grupo' });

    const alumnoIds = alumnos.map(a => a.id);

    // Solo materias con calificaciones para este grupo
    const { data: calIds } = await supabase.from('calificaciones').select('materia_id').in('alumno_id', alumnoIds);
    const matIdsSet = [...new Set((calIds || []).map(c => c.materia_id))];
    const { data: materias } = await supabase.from('materias').select('*').in('id', matIdsSet).order('orden');

    const [calRes, ordRes] = await Promise.all([
      supabase.from('calificaciones').select('alumno_id, materia_id, calificacion, parcial:parciales(numero)').in('alumno_id', alumnoIds),
      supabase.from('ordinarios').select('alumno_id, materia_id, calificacion').in('alumno_id', alumnoIds),
    ]);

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

    const alumnosConCalif = alumnos.map(a => ({
      ...a,
      calificaciones_por_materia: calMap[a.id] || {},
      ordinarios: ordMap[a.id] || {},
    }));

    const buffer = await generateConcentradoExcel(
      { grupo: grupo.nombre, semestre: grupo.semestre, ciclo: grupo.ciclo, alumnos: alumnosConCalif, materias, parciales },
      config
    );

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${grupo.nombre}_CONCENTRADO_${grupo.ciclo}.xlsx"`);
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/export/boleta/:alumno_id - boleta individual
router.get('/boleta/:alumno_id', async (req, res) => {
  try {
    const { alumno_id } = req.params;

    const { data: alumno } = await supabase.from('alumnos').select(`
      id, numero, nombre, taller,
      grupo:grupos(id, nombre, semestre, ciclo)
    `).eq('id', alumno_id).single();

    if (!alumno) return res.status(404).json({ error: 'Alumno no encontrado' });

const { data: config } = await supabase.from('school_config').select('*').eq('id', 1).single();
    const { data: parciales } = await supabase.from('parciales').select('*').eq('grupo_id', alumno.grupo.id).order('numero');

    const [calRes, ordRes] = await Promise.all([
      supabase.from('calificaciones').select('materia_id, calificacion, parcial:parciales(numero)').eq('alumno_id', alumno_id),
      supabase.from('ordinarios').select('materia_id, calificacion').eq('alumno_id', alumno_id),
    ]);

    // Solo materias que este alumno tiene calificaciones
    const matIdsAlumno = [...new Set((calRes.data || []).map(c => c.materia_id))];
    const { data: materias } = await supabase.from('materias').select('*').in('id', matIdsAlumno).order('orden');

    const calMap = {};
    for (const c of (calRes.data || [])) {
      if (!calMap[c.materia_id]) calMap[c.materia_id] = {};
      calMap[c.materia_id][c.parcial.numero] = c.calificacion;
    }
    const ordMap = {};
    for (const o of (ordRes.data || [])) ordMap[o.materia_id] = o.calificacion;

    const alumnoFull = {
      ...alumno,
      semestre: alumno.grupo.semestre,
      ciclo: alumno.grupo.ciclo,
      grupo: alumno.grupo.nombre,
      materias: materias.map(m => ({
        ...m,
        calificaciones: calMap[m.id] || {},
        ordinario: ordMap[m.id] ?? null,
      })),
    };

    const buffer = await generateBoletaExcel([alumnoFull], config, parciales);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="BOLETA_${alumno.nombre.replace(/\s+/g, '_')}.xlsx"`);
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/export/boletas-grupo/:grupo_id - todas las boletas del grupo
router.get('/boletas-grupo/:grupo_id', async (req, res) => {
  try {
    const { grupo_id } = req.params;

    const { data: grupo } = await supabase.from('grupos').select('*').eq('id', grupo_id).single();
    const { data: config } = await supabase.from('school_config').select('*').eq('id', 1).single();
    const { data: parciales } = await supabase.from('parciales').select('*').eq('grupo_id', grupo_id).order('numero');
    const { data: alumnos } = await supabase.from('alumnos').select('id, numero, nombre, taller').eq('grupo_id', grupo_id).order('numero');

    const alumnoIds = alumnos.map(a => a.id);
    // Solo materias con calificaciones para este grupo
    const { data: calIdsB } = await supabase.from('calificaciones').select('materia_id').in('alumno_id', alumnoIds);
    const matIdsB = [...new Set((calIdsB || []).map(c => c.materia_id))];
    const { data: materias } = await supabase.from('materias').select('*').in('id', matIdsB).order('orden');
    const [calRes, ordRes] = await Promise.all([
      supabase.from('calificaciones').select('alumno_id, materia_id, calificacion, parcial:parciales(numero)').in('alumno_id', alumnoIds),
      supabase.from('ordinarios').select('alumno_id, materia_id, calificacion').in('alumno_id', alumnoIds),
    ]);

    const calMap = {};
    const ordMap = {};
    for (const c of (calRes.data || [])) {
      if (!calMap[c.alumno_id]) calMap[c.alumno_id] = {};
      if (!calMap[c.alumno_id][c.materia_id]) calMap[c.alumno_id][c.materia_id] = {};
      calMap[c.alumno_id][c.materia_id][c.parcial.numero] = c.calificacion;
    }
    for (const o of (ordRes.data || [])) {
      if (!ordMap[o.alumno_id]) ordMap[o.alumno_id] = {};
      ordMap[o.alumno_id][o.materia_id] = o.calificacion;
    }

    const alumnosConCalif = alumnos.map(a => ({
      ...a,
      semestre: grupo.semestre,
      ciclo: grupo.ciclo,
      grupo: grupo.nombre,
      materias: materias.map(m => ({
        ...m,
        calificaciones: calMap[a.id]?.[m.id] || {},
        ordinario: ordMap[a.id]?.[m.id] ?? null,
      })),
    }));

    const buffer = await generateBoletaExcel(alumnosConCalif, config, parciales);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="GRUPO_${grupo.nombre}_Sem_${grupo.semestre}_${grupo.ciclo}.xlsx"`);
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
