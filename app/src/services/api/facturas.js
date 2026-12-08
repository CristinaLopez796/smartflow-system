import { Platform } from 'react-native';
import { supabase } from '../supabase';
import { API_URL } from '../../config/api';
import { peticion } from './clientes';

export const listarFacturas = (estadoPago = '') =>
  peticion(`/facturas?limite=50${estadoPago ? `&estado_pago=${estadoPago}` : ''}`);

export const emitirFactura = (pedidoId) =>
  peticion(`/pedidos/${pedidoId}/factura`, { metodo: 'POST' });

// Descarga el PDF (versión web): pide el archivo con el token y lo guarda en el navegador
export async function descargarPdf(id, numero) {
  if (Platform.OS !== 'web') {
    throw new Error('La descarga del PDF está disponible en la versión web.');
  }
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const respuesta = await fetch(`${API_URL}/facturas/${id}/pdf`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!respuesta.ok) {
    let mensaje = 'No se pudo descargar el PDF.';
    try { mensaje = (await respuesta.json()).error?.mensaje || mensaje; } catch (e) { /* sin cuerpo */ }
    throw new Error(mensaje);
  }

  const url = URL.createObjectURL(await respuesta.blob());
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `${numero}.pdf`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}