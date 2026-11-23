// Módulos del sistema. "listo" indica si ya tiene pantalla construida.
export const MODULOS = {
  clientes: { titulo: 'Clientes', listo: true },
  productos: { titulo: 'Productos', listo: false },
  inventario: { titulo: 'Inventario', listo: false },
  pedidos: { titulo: 'Pedidos', listo: false },
  facturas: { titulo: 'Facturas', listo: false },
  usuarios: { titulo: 'Usuarios', listo: false },
};

// Menú de cada rol
export const MODULOS_POR_ROL = {
  administrador: ['clientes', 'productos', 'inventario', 'pedidos', 'facturas', 'usuarios'],
  vendedor: ['clientes', 'productos', 'pedidos'],
  almacen: ['productos', 'inventario', 'pedidos'],
  facturacion: ['clientes', 'pedidos', 'facturas'],
  cliente: ['pedidos', 'facturas'],
};