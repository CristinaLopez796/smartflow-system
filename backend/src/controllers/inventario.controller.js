const supabase = require('../config/supabase');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/respuesta');

const CAMPOS = 'producto_id, existencias, minimo, productos(id, sku, nombre, activo)';

const entero = (v) => (v === '' || v == null ? NaN : Number(v));

function idProducto(req) {
  const id = Number(req.params.productoId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El id del producto no es válido.');
  }
  return id;
}

async function buscarFila(productoId) {
  const { data, error } = await supabase
    .from('inventario').select(CAMPOS).eq('producto_id', productoId).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'Ese producto no tiene inventario.');
  return data;
}

// Calcula las nuevas existencias y las guarda solo si nadie las cambió mientras tanto
async function aplicar(productoId, calcular) {
  const actual = await buscarFila(productoId);
  const nuevas = calcular(actual.existencias);
  if (nuevas < 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El ajuste dejaría las existencias en negativo.');
  }
  const { data, error } = await supabase
    .from('inventario').update({ existencias: nuevas })
    .eq('producto_id', productoId).eq('existencias', actual.existencias)
    .select(CAMPOS).maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new AppError(409, 'CONFLICTO', 'El inventario cambió mientras se guardaba. Intenta de nuevo.');
  }
  return data;
}

async function listar(req, res) {
  const { data, error } = await supabase.from('inventario').select(CAMPOS);
  if (error) throw error;
  data.sort((a, b) => (a.productos?.nombre || '').localeCompare(b.productos?.nombre || ''));
  return ok(res, data);
}

async function bajoMinimo(req, res) {
  const { data, error } = await supabase.from('inventario').select(CAMPOS);
  if (error) throw error;
  const bajos = data.filter((f) => f.productos?.activo && f.existencias <= f.minimo);
  return ok(res, bajos);
}

async function definirMinimo(req, res) {
  const productoId = idProducto(req);
  const minimo = entero(req.body.minimo);
  if (!Number.isInteger(minimo) || minimo < 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El mínimo debe ser un número entero mayor o igual a 0.');
  }
  await buscarFila(productoId);
  const { data, error } = await supabase
    .from('inventario').update({ minimo }).eq('producto_id', productoId).select(CAMPOS).maybeSingle();
  if (error) throw error;
  return ok(res, data);
}

async function registrarEntrada(req, res) {
  const productoId = idProducto(req);
  const cantidad = entero(req.body.cantidad);
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'La cantidad de la entrada debe ser un entero mayor a 0.');
  }
  const data = await aplicar(productoId, (actual) => actual + cantidad);
  return ok(res, data);
}

// cantidad puede ser positiva (suma) o negativa (resta), pero nunca 0
async function ajustar(req, res) {
  const productoId = idProducto(req);
  const cantidad = entero(req.body.cantidad);
  if (!Number.isInteger(cantidad) || cantidad === 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El ajuste debe ser un entero distinto de 0 (use negativo para restar).');
  }
  const data = await aplicar(productoId, (actual) => actual + cantidad);
  return ok(res, data);
}

module.exports = { listar, bajoMinimo, definirMinimo, registrarEntrada, ajustar };