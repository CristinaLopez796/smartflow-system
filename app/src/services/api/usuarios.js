import { peticion } from './clientes';

export function listarUsuarios(buscar = '') {
  const q = buscar ? `?buscar=${encodeURIComponent(buscar)}` : '';
  return peticion(`/usuarios${q}`);
}

export function crearUsuario(datos) {
  return peticion('/usuarios', { metodo: 'POST', cuerpo: datos });
}

export function editarUsuario(id, datos) {
  return peticion(`/usuarios/${id}`, { metodo: 'PATCH', cuerpo: datos });
}

export function cambiarEstadoUsuario(id, activo) {
  return peticion(`/usuarios/${id}/estado`, { metodo: 'PATCH', cuerpo: { activo } });
}