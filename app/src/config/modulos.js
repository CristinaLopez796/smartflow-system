// Módulos del sistema. "listo" indica si ya tiene pantalla construida.
export const MODULOS = {
  dashboard: { titulo: 'Dashboard', listo: true },
  clientes: { titulo: 'Clientes', listo: true },
  productos: { titulo: 'Productos', listo: true },
  inventario: { titulo: 'Inventario', listo: true },
  pedidos: { titulo: 'Pedidos', listo: true },
  facturas: { titulo: 'Facturas', listo: true },
  usuarios: { titulo: 'Usuarios', listo: true },
};

// Menú de cada rol
export const MODULOS_POR_ROL = {
  administrador: ['dashboard', 'clientes', 'productos', 'inventario', 'pedidos', 'facturas', 'usuarios'],
  vendedor: ['clientes', 'productos', 'pedidos'],
  almacen: ['productos', 'inventario', 'pedidos'],
  facturacion: ['clientes', 'pedidos', 'facturas'],
  cliente: ['pedidos', 'facturas'],
};