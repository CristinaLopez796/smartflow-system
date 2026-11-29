import { supabase } from '../supabase';

import { API_URL } from '../../config/api';

// Hace la petición a la API mandando el token de la sesión actual
export async function peticion(ruta, opciones = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: opciones.metodo || 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
    });
  } catch (e) {
    throw new Error('No se pudo conectar con el servidor.');
  }

  const json = await respuesta.json();
  if (!json.ok) throw new Error(json.error.mensaje);
  return json.data;
}

export const listarClientes = (buscar = '') =>
  peticion(`/clientes?buscar=${encodeURIComponent(buscar)}`);

export const crearCliente = (datos) =>
  peticion('/clientes', { metodo: 'POST', cuerpo: datos });

export const actualizarCliente = (id, datos) =>
  peticion(`/clientes/${id}`, { metodo: 'PUT', cuerpo: datos });