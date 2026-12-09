import { peticion } from './clientes';

export const listarProductos = (buscar = '') =>
  peticion(`/productos?buscar=${encodeURIComponent(buscar)}`);

export const crearProducto = (datos) =>
  peticion('/productos', { metodo: 'POST', cuerpo: datos });

export const actualizarProducto = (id, datos) =>
  peticion(`/productos/${id}`, { metodo: 'PUT', cuerpo: datos });