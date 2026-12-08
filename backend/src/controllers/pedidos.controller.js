const supabase = require('../config/supabase');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/respuesta');

const TASA = 15; // ISV en %
const ESTADOS = ['pendiente', 'confirmado', 'facturado', 'entregado', 'cancelado'];
const LISTA = 'id, numero, estado, subtotal, impuesto, total, notas, creado_en, creado_por, cliente_id, cliente:clientes(id, nombre)';
const DETALLE = `${LISTA}, detalle_pedido(id, producto_id, cantidad, precio_unitario, subtotal, producto:productos(sku, nombre))`;

const texto = (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);
const redondear = (n) => Math.round(n * 100) / 100;

function idPedido(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'DATOS_INVALIDOS', 'El id del pedido no es válido.');
  return id;
}

async function buscar(id) {
  const { data, error } = await supabase.from('pedidos').select(DETALLE).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'El pedido no existe.');
  return data;
}

// El vendedor solo puede ver y modificar sus propios pedidos
function verPropio(req, pedido) {
  if (req.usuario.rol === 'vendedor' && pedido.creado_por !== req.usuario.id) {
    throw new AppError(403, 'PROHIBIDO', 'Solo puedes ver y modificar tus propios pedidos.');
  }
}

function traducirRpc(error) {
  // P0001 = error lanzado con "raise exception" dentro de la función SQL
  if (error.code === 'P0001') return new AppError(409, 'REGLA_NEGOCIO', error.message);
  return error;
}

// Valida las líneas, lee los precios de la base y calcula totales
async function armarLineas(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'Agrega al menos un producto al pedido.');
  }
  const lineas = items.map((i) => ({ producto_id: Number(i?.producto_id), cantidad: Number(i?.cantidad) }));
  if (lineas.some((l) => !Number.isInteger(l.producto_id) || l.producto_id <= 0 || !Number.isInteger(l.cantidad) || l.cantidad <= 0)) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'Cada producto necesita un id válido y una cantidad entera mayor a 0.');
  }
  const ids = lineas.map((l) => l.producto_id);
  if (new Set(ids).size !== ids.length) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'No repitas un producto en varias líneas; suma las cantidades.');
  }

  const { data: productos, error } = await supabase
    .from('productos').select('id, nombre, precio, aplica_impuesto, activo').in('id', ids);
  if (error) throw error;
  const porId = new Map(productos.map((p) => [p.id, p]));

  let subtotal = 0;
  let impuesto = 0;
  const detalle = lineas.map((l) => {
    const p = porId.get(l.producto_id);
    if (!p) throw new AppError(404, 'NO_ENCONTRADO', `El producto ${l.producto_id} no existe.`);
    if (!p.activo) throw new AppError(400, 'DATOS_INVALIDOS', `El producto "${p.nombre}" está inactivo.`);
    const importe = l.cantidad * Number(p.precio);
    subtotal += importe;
    if (p.aplica_impuesto) impuesto += (importe * TASA) / 100;
    return { producto_id: l.producto_id, cantidad: l.cantidad, precio_unitario: Number(p.precio) };
  });

  subtotal = redondear(subtotal);
  impuesto = redondear(impuesto);
  return { detalle, subtotal, impuesto, total: redondear(subtotal + impuesto) };
}

async function crear(req, res) {
  const clienteId = Number(req.body.cliente_id);
  if (!Number.isInteger(clienteId) || clienteId <= 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'Elige un cliente para el pedido.');
  }
  const { data: cliente, error: eCli } = await supabase
    .from('clientes').select('id, activo').eq('id', clienteId).maybeSingle();
  if (eCli) throw eCli;
  if (!cliente) throw new AppError(404, 'NO_ENCONTRADO', 'El cliente no existe.');
  if (!cliente.activo) throw new AppError(400, 'DATOS_INVALIDOS', 'El cliente está inactivo.');

  const t = await armarLineas(req.body.items);

  const { data: pedido, error } = await supabase.from('pedidos').insert({
    cliente_id: clienteId,
    creado_por: req.usuario.id,
    notas: texto(req.body.notas),
    subtotal: t.subtotal,
    impuesto: t.impuesto,
    total: t.total,
    tasa_impuesto: TASA,
  }).select('id').single();
  if (error) throw error;

  const { error: eDet } = await supabase
    .from('detalle_pedido').insert(t.detalle.map((d) => ({ ...d, pedido_id: pedido.id })));
  if (eDet) {
    await supabase.from('pedidos').delete().eq('id', pedido.id); // deshace el pedido vacío
    throw eDet;
  }

  res.status(201);
  return ok(res, await buscar(pedido.id));
}

async function listar(req, res) {
  const pagina = Math.max(1, parseInt(req.query.pagina, 10) || 1);
  const limite = Math.min(50, Math.max(1, parseInt(req.query.limite, 10) || 20));
  const { estado, cliente_id: clienteId, desde, hasta } = req.query;
  const formatoFecha = /^\d{4}-\d{2}-\d{2}$/;

  let q = supabase.from('pedidos').select(LISTA, { count: 'exact' });
  if (req.usuario.rol === 'vendedor') q = q.eq('creado_por', req.usuario.id);

  if (estado) {
    if (!ESTADOS.includes(estado)) throw new AppError(400, 'DATOS_INVALIDOS', 'El estado no es válido.');
    q = q.eq('estado', estado);
  }
  if (clienteId) {
    const c = Number(clienteId);
    if (!Number.isInteger(c) || c <= 0) throw new AppError(400, 'DATOS_INVALIDOS', 'El cliente no es válido.');
    q = q.eq('cliente_id', c);
  }
  if (desde) {
    if (!formatoFecha.test(desde)) throw new AppError(400, 'DATOS_INVALIDOS', 'La fecha "desde" debe ser AAAA-MM-DD.');
    q = q.gte('creado_en', `${desde}T00:00:00-06:00`);
  }
  if (hasta) {
    if (!formatoFecha.test(hasta)) throw new AppError(400, 'DATOS_INVALIDOS', 'La fecha "hasta" debe ser AAAA-MM-DD.');
    q = q.lte('creado_en', `${hasta}T23:59:59-06:00`);
  }

  const desdeFila = (pagina - 1) * limite;
  const { data, error, count } = await q
    .order('creado_en', { ascending: false })
    .range(desdeFila, desdeFila + limite - 1);
  if (error) throw error;

  return ok(res, { items: data, total: count, pagina, limite });
}

async function obtener(req, res) {
  const pedido = await buscar(idPedido(req));
  verPropio(req, pedido);
  return ok(res, pedido);
}

// Reemplaza las líneas del pedido; solo mientras esté pendiente
async function actualizar(req, res) {
  const id = idPedido(req);
  const pedido = await buscar(id);
  verPropio(req, pedido);
  if (pedido.estado !== 'pendiente') {
    throw new AppError(409, 'REGLA_NEGOCIO', 'Solo se puede editar un pedido pendiente.');
  }

  const t = await armarLineas(req.body.items);

  const { error: eBorrar } = await supabase.from('detalle_pedido').delete().eq('pedido_id', id);
  if (eBorrar) throw eBorrar;

  const { error: eDet } = await supabase
    .from('detalle_pedido').insert(t.detalle.map((d) => ({ ...d, pedido_id: id })));
  if (eDet) {
    // restaura las líneas anteriores para no dejar el pedido vacío
    await supabase.from('detalle_pedido').insert(pedido.detalle_pedido.map((d) => ({
      pedido_id: id, producto_id: d.producto_id, cantidad: d.cantidad, precio_unitario: d.precio_unitario,
    })));
    throw eDet;
  }

  const cambios = { subtotal: t.subtotal, impuesto: t.impuesto, total: t.total };
  if (req.body.notas !== undefined) cambios.notas = texto(req.body.notas);
  const { error: eUp } = await supabase.from('pedidos').update(cambios).eq('id', id);
  if (eUp) throw eUp;

  return ok(res, await buscar(id));
}

async function confirmar(req, res) {
  const id = idPedido(req);
  verPropio(req, await buscar(id));
  const { error } = await supabase.rpc('confirmar_pedido', { p_pedido_id: id, p_tasa: TASA });
  if (error) throw traducirRpc(error);
  return ok(res, await buscar(id));
}

async function cancelar(req, res) {
  const id = idPedido(req);
  const pedido = await buscar(id);
  verPropio(req, pedido);
  if (pedido.estado === 'confirmado' && req.usuario.rol !== 'administrador') {
    throw new AppError(403, 'PROHIBIDO', 'Solo el administrador puede cancelar un pedido confirmado.');
  }
  const { error } = await supabase.rpc('cancelar_pedido', { p_pedido_id: id });
  if (error) throw traducirRpc(error);
  return ok(res, await buscar(id));
}

module.exports = { crear, listar, obtener, actualizar, confirmar, cancelar };