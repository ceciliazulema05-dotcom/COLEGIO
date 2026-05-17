const express = require('express');
const multer = require('multer');
const router = express.Router();
const supabase = require('../utils/supabase');
const { parseCalifMensual } = require('../utils/parseExcel');

// Normaliza nombres: quita acentos, trim, mayúsculas
function normalizeName(str) {
  if (!str) return '';
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// POST /api/upload/preview - preview del Excel antes de guardar
router.post('/preview', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No se subió ningún archivo' });

    const parsed = parseCalifMensual(req.file.buffer);
    res.json({ success: true, data: parsed });
  } catch (err) {
    console.error('Error en preview:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/upload/import - guarda el Excel en Supabase
router.post('/import', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No se subió ningún archivo' });

    const parsed = parseCalifMensual(req.file.buffer);
    const { grupo: grupoNombre, semestre, ciclo, parcial: parcialNum, mes, materias: materiasNombres, alumnos } = parsed;

    // 1. Obtener o crear grupo
    let { data: grupoData } = await supabase
      .from('grupos')
      .select('id')
      .eq('nombre', grupoNombre)
      .eq('ciclo', ciclo)
      .single();

    if (!grupoData) {
      const { data: newGrupo, error: grupoErr } = await supabase
        .from('grupos')
        .insert({ nombre: grupoNombre, semestre, ciclo })
        .select('id')
        .single();
      if (grupoErr) throw new Error(`Error creando grupo: ${grupoErr.message}`);
      grupoData = newGrupo;
    }
    const grupoId = grupoData.id;

    // 2. Obtener o crear parcial
    let { data: parcialData } = await supabase
      .from('parciales')
      .select('id')
      .eq('grupo_id', grupoId)
      .eq('numero', parcialNum)
      .single();

    if (!parcialData) {
      const { data: newParcial, error: parcialErr } = await supabase
        .from('parciales')
        .insert({ grupo_id: grupoId, numero: parcialNum, mes })
        .select('id')
        .single();
      if (parcialErr) throw new Error(`Error creando parcial: ${parcialErr.message}`);
      parcialData = newParcial;
    }
    const parcialId = parcialData.id;

// 3. Obtener materias de BD
    const { data: materiasDB } = await supabase.from('materias').select('id, nombre, orden, es_taller');
    const materiaMap = {};
    for (const m of materiasDB) materiaMap[m.nombre.toUpperCase()] = m;

    // Mapear materias del Excel — si no existe, crearla dinámicamente
    const materiaIds = [];
    for (let idx = 0; idx < materiasNombres.length; idx++) {
      const nombre = materiasNombres[idx];
      if (!nombre) { materiaIds.push(null); continue; }

      const key = nombre.toUpperCase();
      if (materiaMap[key]) {
        materiaIds.push(materiaMap[key].id);
      } else {
        // Insertar materia nueva (grupo 601, 401, etc. tienen materias distintas)
        const esTaller = key === 'TALLER' || key.startsWith('TALLER ');
        const { data: newMateria, error: mErr } = await supabase
          .from('materias')
          .insert({ nombre: nombre, orden: 100 + idx, es_taller: esTaller })
          .select('id')
          .single();

        if (mErr) {
          // Puede que ya exista por una carrera paralela — intentar buscarla de nuevo
          const { data: retryM } = await supabase
            .from('materias').select('id').eq('nombre', nombre).single();
          materiaIds.push(retryM?.id || null);
        } else {
          materiaMap[key] = newMateria;
          materiaIds.push(newMateria.id);
        }
      }
    }

// 4. Upsert todos los alumnos de una sola vez
    const errors = [];
    const alumnosValidos = alumnos.filter(a => a.nombre);
    
const { data: alumnosUpserted, error: alumnosErr } = await supabase
      .from('alumnos')
      .upsert(
        alumnosValidos.map(a => ({ grupo_id: grupoId, nombre: normalizeName(a.nombre), numero: a.numero, taller: a.taller })),
        { onConflict: 'grupo_id,nombre', ignoreDuplicates: false }
      )
      .select('id, nombre');

    if (alumnosErr) throw new Error(`Error insertando alumnos: ${alumnosErr.message}`);

    // Mapa nombre → id
const alumnoMap = {};
    for (const a of alumnosUpserted) alumnoMap[normalizeName(a.nombre)] = a.id;

    // 5. Construir todas las calificaciones en un solo array
    const calRows = [];
    for (const alumnoData of alumnosValidos) {
      const alumnoId = alumnoMap[normalizeName(alumnoData.nombre)];
      if (!alumnoId) continue;

      for (let i = 0; i < materiaIds.length; i++) {
        const materiaId = materiaIds[i];
        const calificacion = alumnoData.calificaciones[i];
        if (!materiaId || calificacion === null || calificacion === undefined) continue;
        calRows.push({ alumno_id: alumnoId, materia_id: materiaId, parcial_id: parcialId, calificacion });
      }
    }

    // 6. Upsert todas las calificaciones en chunks de 200
    const CHUNK = 200;
    for (let i = 0; i < calRows.length; i += CHUNK) {
      const chunk = calRows.slice(i, i + CHUNK);
      const { error: calErr } = await supabase
        .from('calificaciones')
        .upsert(chunk, { onConflict: 'alumno_id,materia_id,parcial_id' });
      if (calErr) errors.push(`Error en lote de calificaciones: ${calErr.message}`);
    }

    const imported = alumnosValidos.length;

    res.json({
      success: true,
      imported,
      parcial: parcialNum,
      mes,
      grupo: grupoNombre,
      errors: errors.length > 0 ? errors : undefined,
    });

  } catch (err) {
    console.error('Error en import:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
