const supabase = require('../config/supabase');
const { ok } = require('../utils/respuesta');

const OFFSET_MS = 6 * 60 * 60 * 1000; // Honduras = UTC-6

// "2026-12-08" según la hora de Honduras
function claveLocal(fecha) {
  return new Date(new Date(fecha).getTime() - OFFSET_MS).toISOString().slice(0, 10);
}

const redondear = (n) => Number(n.toFixed(2));

async function resumen(req, res) {
  const ahora = new Date(Date.now() - OFFSET_MS);
  const y = ahora.getUTCFullYear();
  const m = ahora.getUTCMonth();
  const d = ahora.getUTCDate();
  const hoy = ahora.toISOString().slice(0, 10);
  const mes = hoy.slice(0, 7);

  // Desde el inicio del mes o hace 6 días, lo que sea más antiguo
  const inicioMes = new Date(Date.UTC(y, m, 1) + OFFSET_MS);
  const inicio7 = new Date(Date.UTC(y, m, d - 6) + OFFSET_MS);
  const desde = inicioMes < inicio7 ? inicioMes : inicio7;

  const [facturasR, pedidosR, inventarioR] = await Promise.all([
    supabase.from('facturas').select('fecha_emision, total')
      .neq('estado_pago', 'anulada').gte('fecha_emision', desde.toISOString()),
    supabase.from('pedidos').select('estado').range(0, 9999),
    supabase.from('inventario')
      .select('existencias, minimo, producto:productos(id, sku, nombre, activo)'),
  ]);
  if (facturasR.error) throw facturasR.error;
  if (pedidosR.error) throw pedidosR.error;
  if (inventarioR.error) throw inventarioR.error;

  // Ventas
  let ventasHoy = 0;
  let ventasMes = 0;
  const porDia = {};
  for (const f of facturasR.data) {
    const clave = claveLocal(f.fecha_emision);
    const total = Number(f.total);
    if (clave === hoy) ventasHoy += total;
    if (clave.startsWith(mes)) ventasMes += total;
    porDia[clave] = (porDia[clave] || 0) + total;
  }
  const ultimos7Dias = [];
  for (let i = 6; i >= 0; i--) {
    const fecha = new Date(Date.UTC(y, m, d - i)).toISOString().slice(0, 10);
    ultimos7Dias.push({ fecha, total: redondear(porDia[fecha] || 0) });
  }

  // Pedidos por estado
  const pedidosPorEstado = { pendiente: 0, confirmado: 0, facturado: 0, cancelado: 0 };
  for (const p of pedidosR.data) {
    pedidosPorEstado[p.estado] = (pedidosPorEstado[p.estado] || 0) + 1;
  }

  // Productos en o bajo el mínimo
  const bajos = inventarioR.data
    .filter((i) => i.producto && i.producto.activo && i.existencias <= i.minimo)
    .sort((a, b) => a.existencias - b.existencias);

  ok(res, {
    ventas: { hoy: redondear(ventasHoy), mes: redondear(ventasMes), ultimos7Dias },
    pedidosPorEstado,
    stockBajo: {
      total: bajos.length,
      items: bajos.slice(0, 10).map((i) => ({
        producto_id: i.producto.id,
        sku: i.producto.sku,
        nombre: i.producto.nombre,
        existencias: i.existencias,
        minimo: i.minimo,
      })),
    },
  });
}

module.exports = { resumen };