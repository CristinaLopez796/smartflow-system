const supabase = require('../config/supabase');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/respuesta');

const BASE = 'id, sku, nombre, descripcion, precio, aplica_impuesto, activo';
const CON_STOCK = `${BASE}, inventario(existencias, minimo)`;

const texto = (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

function limpiar(body) {
  const precio = body.precio === '' || body.precio == null ? NaN : Number(body.precio);
  return {
    sku: texto(body.sku),
    nombre: texto(body.nombre),
    descripcion: texto(body.descripcion),
    precio,
    aplica_impuesto: body.aplica_impuesto !== false,
  };
}

function validar(d) {
  if (!d.sku || !d.nombre) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El SKU y el nombre son obligatorios.');
  }
  if (!Number.isFinite(d.precio) || d.precio < 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El precio debe ser un número mayor o igual a 0.');
  }
}

function traducir(error) {
  if (error.code === '23505') {
    return new AppError(409, 'DUPLICADO', 'Ya existe un producto con ese SKU.');
  }
  return error;
}

async function listar(req, res) {
  let consulta = supabase.from('productos').select(CON_STOCK).order('nombre');
  const buscar = (req.query.buscar || '').replace(/[,()%*]/g, ' ').trim();
  if (buscar) {
    consulta = consulta.or(`nombre.ilike.%${buscar}%,sku.ilike.%${buscar}%`);
  }
  const { data, error } = await consulta;
  if (error) throw error;
  ok(res, data);
}

async function obtener(req, res) {
  const { data, error } = await supabase
    .from('productos').select(CON_STOCK).eq('id', req.params.id).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'Producto no encontrado.');
  ok(res, data);
}

async function crear(req, res) {
  const datos = limpiar(req.body);
  validar(datos);
  const { data, error } = await supabase
    .from('productos').insert(datos).select(BASE).single();
  if (error) throw traducir(error);
  res.status(201);
  ok(res, data);
}

async function actualizar(req, res) {
  const datos = limpiar(req.body);
  validar(datos);
  if (typeof req.body.activo === 'boolean') {
    if (req.usuario.rol !== 'administrador') {
      throw new AppError(403, 'PROHIBIDO', 'Solo el administrador puede activar o desactivar productos.');
    }
    datos.activo = req.body.activo;
  }
  const { data, error } = await supabase
    .from('productos').update(datos).eq('id', req.params.id).select(BASE).maybeSingle();
  if (error) throw traducir(error);
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'Producto no encontrado.');
  ok(res, data);
}

module.exports = { listar, obtener, crear, actualizar };