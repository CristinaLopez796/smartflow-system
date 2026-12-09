const supabase = require('../config/supabase');
const { ok } = require('../utils/respuesta');

async function listar(req, res) {
  const { data, error } = await supabase
    .from('roles')
    .select('id, nombre, descripcion')
    .order('id');
  if (error) throw error;
  ok(res, data);
}

module.exports = { listar };