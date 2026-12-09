import { peticion } from './clientes';

export const listarInventario = () => peticion('/inventario');

export const registrarEntrada = (productoId, cantidad) =>
  peticion(`/inventario/${productoId}/entradas`, { metodo: 'POST', cuerpo: { cantidad } });

export const ajustarInventario = (productoId, cantidad) =>
  peticion(`/inventario/${productoId}/ajustes`, { metodo: 'POST', cuerpo: { cantidad } });

export const definirMinimo = (productoId, minimo) =>
  peticion(`/inventario/${productoId}/minimo`, { metodo: 'PATCH', cuerpo: { minimo } });