const supabase = require('../config/supabase');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/respuesta');

const CAMPOS = 'id, nombre, identificacion, email, telefono, direccion, activo, creado_en';

// Toma solo los campos permitidos del body y limpia espacios
function limpiar(body) {
  const texto = (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);
  return {
    nombre: texto(body.nombre),
    identificacion: texto(body.identificacion),
    email: texto(body.email),
    telefono: texto(body.telefono),
    direccion: texto(body.direccion),
  };
}

// Convierte errores de la base de datos en errores entendibles
function traducir(error) {
  if (error.code === '23505') {
    return new AppError(409, 'DUPLICADO', 'Ya existe un cliente con esa identificación.');
  }
  return error;
}

async function listar(req, res) {
  const { buscar } = req.query;
  let consulta = supabase.from('clientes').select(CAMPOS).order('nombre');
  if (buscar) {
    consulta = consulta.ilike('nombre', `%${buscar}%`);
  }
  const { data, error } = await consulta;
  if (error) throw error;
  ok(res, data);
}

async function obtener(req, res) {
  const { data, error } = await supabase
    .from('clientes').select(CAMPOS).eq('id', req.params.id).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'Cliente no encontrado.');
  ok(res, data);
}

async function crear(req, res) {
  const datos = limpiar(req.body);
  if (!datos.nombre) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El nombre es obligatorio.');
  }
  const { data, error } = await supabase
    .from('clientes').insert(datos).select(CAMPOS).single();
  if (error) throw traducir(error);
  res.status(201);
  ok(res, data);
}

async function actualizar(req, res) {
  const datos = limpiar(req.body);
  if (!datos.nombre) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El nombre es obligatorio.');
  }
  if (typeof req.body.activo === 'boolean') {
    datos.activo = req.body.activo;
  }
  const { data, error } = await supabase
    .from('clientes').update(datos).eq('id', req.params.id).select(CAMPOS).maybeSingle();
  if (error) throw traducir(error);
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'Cliente no encontrado.');
  ok(res, data);
}

module.exports = { listar, obtener, crear, actualizar };