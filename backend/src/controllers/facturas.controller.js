const PDFDocument = require('pdfkit');
const negocio = require('../config/negocio');
const supabase = require('../config/supabase');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/respuesta');

const ESTADOS_PAGO = ['pendiente', 'pagada', 'anulada'];
const LISTA = 'id, numero, pedido_id, fecha_emision, subtotal, tasa_impuesto, impuesto, total, estado_pago, metodo_pago, fecha_pago, pedido:pedidos(id, numero, creado_por, cliente:clientes(id, nombre))';
const DETALLE = 'id, numero, pedido_id, fecha_emision, subtotal, tasa_impuesto, impuesto, total, estado_pago, metodo_pago, fecha_pago, pedido:pedidos(id, numero, notas, creado_por, cliente:clientes(id, nombre, identificacion, email, telefono, direccion), detalle_pedido(cantidad, precio_unitario, subtotal, producto:productos(sku, nombre)))';

function idDe(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'DATOS_INVALIDOS', 'El id no es válido.');
  return id;
}

async function buscar(id) {
  const { data, error } = await supabase.from('facturas').select(DETALLE).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'La factura no existe.');
  return data;
}

// El vendedor solo ve las facturas de sus propios pedidos
function verPropia(req, factura) {
  if (req.usuario.rol === 'vendedor' && factura.pedido?.creado_por !== req.usuario.id) {
    throw new AppError(403, 'PROHIBIDO', 'Solo puedes ver las facturas de tus propios pedidos.');
  }
}

function traducirRpc(error) {
  if (error.code === 'P0001') return new AppError(409, 'REGLA_NEGOCIO', error.message);
  if (error.code === '23505') return new AppError(409, 'DUPLICADO', 'Ese pedido ya tiene factura.');
  return error;
}

async function emitir(req, res) {
  const pedidoId = idDe(req);
  const { data: pedido, error: ePed } = await supabase
    .from('pedidos').select('id').eq('id', pedidoId).maybeSingle();
  if (ePed) throw ePed;
  if (!pedido) throw new AppError(404, 'NO_ENCONTRADO', 'El pedido no existe.');

  const { data, error } = await supabase.rpc('emitir_factura', {
    p_pedido_id: pedidoId,
    p_emitida_por: req.usuario.id,
  });
  if (error) throw traducirRpc(error);

  const facturaId = Array.isArray(data) ? data[0].id : data.id;
  res.status(201);
  return ok(res, await buscar(facturaId));
}

async function listar(req, res) {
  const pagina = Math.max(1, parseInt(req.query.pagina, 10) || 1);
  const limite = Math.min(50, Math.max(1, parseInt(req.query.limite, 10) || 20));
  const { estado_pago: estadoPago } = req.query;

  let q = supabase.from('facturas').select(LISTA, { count: 'exact' });

  if (req.usuario.rol === 'vendedor') {
    const { data: propios, error: eP } = await supabase
      .from('pedidos').select('id').eq('creado_por', req.usuario.id);
    if (eP) throw eP;
    if (propios.length === 0) return ok(res, { items: [], total: 0, pagina, limite });
    q = q.in('pedido_id', propios.map((p) => p.id));
  }

  if (estadoPago) {
    if (!ESTADOS_PAGO.includes(estadoPago)) throw new AppError(400, 'DATOS_INVALIDOS', 'El estado de pago no es válido.');
    q = q.eq('estado_pago', estadoPago);
  }

  const desde = (pagina - 1) * limite;
  const { data, error, count } = await q
    .order('fecha_emision', { ascending: false })
    .range(desde, desde + limite - 1);
  if (error) throw error;

  return ok(res, { items: data, total: count, pagina, limite });
}

async function obtener(req, res) {
  const factura = await buscar(idDe(req));
  verPropia(req, factura);
  return ok(res, factura);
}

const dinero = (n) => `L ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fechaCorta = (iso) => new Date(iso).toLocaleDateString('es-HN', { timeZone: 'America/Tegucigalpa' });

async function pdf(req, res) {
  const factura = await buscar(idDe(req));
  verPropia(req, factura);

  // La fecha de creación fija del PDF es la de la factura: así dos descargas dan el mismo archivo
  const doc = new PDFDocument({
    size: 'LETTER',
    margin: 50,
    info: {
      Title: `Factura ${factura.numero}`,
      Author: negocio.nombre,
      CreationDate: new Date(factura.fecha_emision),
    },
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${factura.numero}.pdf"`);
  doc.pipe(res);

  // Encabezado del negocio
  doc.font('Helvetica-Bold').fontSize(20).fillColor('#000').text(negocio.nombre);
  doc.font('Helvetica').fontSize(10).fillColor('#444')
    .text(`RTN: ${negocio.rtn}`)
    .text(negocio.direccion)
    .text(`Tel: ${negocio.telefono}  ·  ${negocio.correo}`);

  // Datos de la factura (derecha)
  doc.fillColor('#000').font('Helvetica-Bold').fontSize(16)
    .text(`FACTURA ${factura.numero}`, 50, 50, { align: 'right' });
  doc.font('Helvetica').fontSize(10)
    .text(`Fecha: ${fechaCorta(factura.fecha_emision)}`, { align: 'right' })
    .text(`Pedido: ${factura.pedido.numero}`, { align: 'right' })
    .text(`Estado de pago: ${factura.estado_pago}`, { align: 'right' });

  // Cliente
  const c = factura.pedido.cliente;
  doc.moveDown(3);
  doc.font('Helvetica-Bold').fontSize(11).text('Cliente');
  doc.font('Helvetica').fontSize(10).text(c.nombre);
  if (c.identificacion) doc.text(`Identificación: ${c.identificacion}`);
  if (c.telefono) doc.text(`Teléfono: ${c.telefono}`);
  if (c.email) doc.text(`Correo: ${c.email}`);
  if (c.direccion) doc.text(`Dirección: ${c.direccion}`);

  // Tabla de detalle
  let y = doc.y + 20;
  doc.font('Helvetica-Bold').fontSize(10);
  doc.text('SKU', 50, y, { width: 70 });
  doc.text('Producto', 120, y, { width: 200 });
  doc.text('Cant.', 320, y, { width: 50, align: 'right' });
  doc.text('Precio', 380, y, { width: 80, align: 'right' });
  doc.text('Importe', 470, y, { width: 90, align: 'right' });
  y += 16;
  doc.moveTo(50, y).lineTo(562, y).stroke('#999');
  y += 8;

  doc.font('Helvetica').fontSize(10);
  factura.pedido.detalle_pedido.forEach((d) => {
    if (y > 690) { doc.addPage(); y = 50; }
    doc.text(d.producto?.sku || '', 50, y, { width: 70 });
    doc.text(d.producto?.nombre || '', 120, y, { width: 200 });
    doc.text(String(d.cantidad), 320, y, { width: 50, align: 'right' });
    doc.text(dinero(d.precio_unitario), 380, y, { width: 80, align: 'right' });
    doc.text(dinero(d.subtotal), 470, y, { width: 90, align: 'right' });
    y += 18;
  });

  // Totales
  y += 6;
  doc.moveTo(50, y).lineTo(562, y).stroke('#999');
  y += 10;
  doc.text('Subtotal', 380, y, { width: 80, align: 'right' });
  doc.text(dinero(factura.subtotal), 470, y, { width: 90, align: 'right' });
  y += 16;
  doc.text(`ISV (${Number(factura.tasa_impuesto)}%)`, 380, y, { width: 80, align: 'right' });
  doc.text(dinero(factura.impuesto), 470, y, { width: 90, align: 'right' });
  y += 18;
  doc.font('Helvetica-Bold').fontSize(12);
  doc.text('TOTAL', 380, y, { width: 80, align: 'right' });
  doc.text(dinero(factura.total), 470, y, { width: 90, align: 'right' });

  doc.font('Helvetica').fontSize(8).fillColor('#777')
    .text('Documento generado por SmartFlow ERP', 50, 730, { align: 'center', width: 512 });

  doc.end();
}

module.exports = { emitir, listar, obtener, pdf };