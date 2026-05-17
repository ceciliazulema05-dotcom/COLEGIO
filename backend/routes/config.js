const express = require('express');
const router = express.Router();
const supabase = require('../utils/supabase');

router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase.from('school_config').select('*').eq('id', 1).single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/', async (req, res) => {
  try {
    const { nombre, ciclo, direccion, clave, telefono, director, subdirector } = req.body;
    const { data, error } = await supabase
      .from('school_config')
      .update({ nombre, ciclo, direccion, clave, telefono, director, subdirector })
      .eq('id', 1)
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/grupos', async (req, res) => {
  try {
    const { data, error } = await supabase.from('grupos').select('id, nombre, semestre, ciclo').order('nombre');
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/materias', async (req, res) => {
  try {
    const { data, error } = await supabase.from('materias').select('*').order('orden');
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// DELETE /api/config/grupos/:id — elimina grupo y todo su contenido en cascada
router.delete('/grupos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('grupos').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
