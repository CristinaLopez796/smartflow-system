import { peticion } from './clientes';

export function obtenerDashboard() {
  return peticion('/dashboard');
}