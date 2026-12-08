import { peticion } from './clientes';

export const listarPedidos = (estado = '') =>
  peticion(`/pedidos?limite=50${estado ? `&estado=${estado}` : ''}`);

export const obtenerPedido = (id) => peticion(`/pedidos/${id}`);

export const confirmarPedido = (id) =>
  peticion(`/pedidos/${id}/confirmar`, { metodo: 'POST' });

export const cancelarPedido = (id) =>
  peticion(`/pedidos/${id}/cancelar`, { metodo: 'POST' });

export const crearPedido = (datos) =>
  peticion('/pedidos', { metodo: 'POST', cuerpo: datos });