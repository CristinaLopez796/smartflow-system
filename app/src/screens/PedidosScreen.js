import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, Pressable, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { listarPedidos, obtenerPedido, confirmarPedido, cancelarPedido } from '../services/api/pedidos';
import PedidoFormulario from './PedidoFormulario';
import { emitirFactura } from '../services/api/facturas';

const FILTROS = ['todos', 'pendiente', 'confirmado', 'facturado', 'entregado', 'cancelado'];
const COLOR = {
  pendiente: '#ef6c00', confirmado: '#1565c0', facturado: '#6a1b9a',
  entregado: '#2e7d32', cancelado: '#757575',
};

const dinero = (n) => `L ${Number(n).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fecha = (iso) => new Date(iso).toLocaleDateString('es-HN');

export default function PedidosScreen() {
  const { usuario } = useAuth();
  const puedeGestionar = ['administrador', 'vendedor'].includes(usuario.rol);
  const esAdmin = usuario.rol === 'administrador';

  const puedeFacturar = ['administrador', 'facturacion'].includes(usuario.rol);

  const [filtro, setFiltro] = useState('todos');
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);
  const [avisoCrear, setAvisoCrear] = useState('');

  const [abierto, setAbierto] = useState(null);     // id del pedido expandido
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  const [accionando, setAccionando] = useState(false);
  const [preguntaCancelar, setPreguntaCancelar] = useState(false);
  const [aviso, setAviso] = useState('');
  const [errorAccion, setErrorAccion] = useState('');

  const cargar = useCallback(async (f) => {
    setCargando(true);
    setError('');
    try {
      const r = await listarPedidos(f === 'todos' ? '' : f);
      setPedidos(r.items);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(filtro); }, [filtro, cargar]);

  const abrir = async (p) => {
    setAviso(''); setErrorAccion(''); setPreguntaCancelar(false);
    if (abierto === p.id) { setAbierto(null); setDetalle(null); return; }
    setAbierto(p.id);
    setDetalle(null);
    setCargandoDetalle(true);
    try {
      setDetalle(await obtenerPedido(p.id));
    } catch (e) {
      setErrorAccion(e.message);
    } finally {
      setCargandoDetalle(false);
    }
  };

  const ejecutar = async (tipo) => {
    setAccionando(true); setErrorAccion(''); setAviso(''); setPreguntaCancelar(false);
    try {
      const nuevo = tipo === 'confirmar'
        ? await confirmarPedido(detalle.id)
        : await cancelarPedido(detalle.id);
      setDetalle(nuevo);
      setAviso(tipo === 'confirmar' ? `Pedido ${nuevo.numero} confirmado.` : `Pedido ${nuevo.numero} cancelado.`);
      cargar(filtro);
    } catch (e) {
      setErrorAccion(e.message);
    } finally {
      setAccionando(false);
    }
  };

  const emitir = async () => {
  setAccionando(true); setErrorAccion(''); setAviso('');
  try {
    const f = await emitirFactura(detalle.id);
    setDetalle(await obtenerPedido(detalle.id));
    setAviso(`Factura ${f.numero} emitida.`);
    cargar(filtro);
  } catch (e) {
    setErrorAccion(e.message);
  } finally {
    setAccionando(false);
  }
};

  const puedeConfirmar = (p) => puedeGestionar && p.estado === 'pendiente';
  const puedeCancelar = (p) =>
    puedeGestionar && (p.estado === 'pendiente' || (p.estado === 'confirmado' && esAdmin));

  if (creando) {
    return (
      <PedidoFormulario
        onCerrar={() => setCreando(false)}
        onCreado={(p) => { setCreando(false); setAvisoCrear(`Pedido ${p.numero} creado.`); cargar(filtro); }}
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={s.pantalla}>
      <Text style={s.titulo}>Pedidos</Text>
      {!!avisoCrear && <Text style={s.ok}>{avisoCrear}</Text>}
      {puedeGestionar && (
        <Pressable style={s.btn} onPress={() => { setAvisoCrear(''); setCreando(true); }}>
          <Text style={s.btnTxt}>+ Nuevo pedido</Text>
        </Pressable>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={s.fila}>
          {FILTROS.map((f) => (
            <Pressable key={f} style={[s.chip, filtro === f && s.chipOn]} onPress={() => setFiltro(f)}>
              <Text style={[s.chipTxt, filtro === f && s.chipTxtOn]}>{f}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {cargando && <ActivityIndicator style={{ marginVertical: 16 }} />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!cargando && !error && pedidos.length === 0 && (
        <Text style={s.vacio}>No hay pedidos que mostrar.</Text>
      )}

      {pedidos.map((p) => (
        <View key={p.id} style={s.tarjeta}>
          <Pressable onPress={() => abrir(p)}>
            <View style={s.filaEntre}>
              <Text style={s.nombre}>{p.numero}</Text>
              <Text style={[s.badge, { backgroundColor: COLOR[p.estado] }]}>{p.estado.toUpperCase()}</Text>
            </View>
            <Text style={s.dato}>{p.cliente?.nombre} · {fecha(p.creado_en)}</Text>
            <Text style={s.total}>{dinero(p.total)}</Text>
          </Pressable>

          {abierto === p.id && (
            <View style={s.detalle}>
              {cargandoDetalle && <ActivityIndicator />}
              {!!aviso && <Text style={s.ok}>{aviso}</Text>}
              {!!errorAccion && <Text style={s.error}>{errorAccion}</Text>}

              {detalle && (
                <>
                  {detalle.detalle_pedido.map((d) => (
                    <View key={d.id} style={s.filaEntre}>
                      <Text style={s.dato}>{d.cantidad} × {d.producto?.nombre}</Text>
                      <Text style={s.dato}>{dinero(d.subtotal)}</Text>
                    </View>
                  ))}
                  <View style={s.filaEntre}><Text style={s.dato}>Subtotal</Text><Text style={s.dato}>{dinero(detalle.subtotal)}</Text></View>
                  <View style={s.filaEntre}><Text style={s.dato}>ISV (15%)</Text><Text style={s.dato}>{dinero(detalle.impuesto)}</Text></View>
                  <View style={s.filaEntre}><Text style={s.nombre}>Total</Text><Text style={s.nombre}>{dinero(detalle.total)}</Text></View>
                  {!!detalle.notas && <Text style={s.dato}>Notas: {detalle.notas}</Text>}

{puedeFacturar && detalle.estado === 'confirmado' && (
  <Pressable style={[s.btn, accionando && s.btnOff]} disabled={accionando} onPress={emitir}>
    <Text style={s.btnTxt}>Emitir factura</Text>
  </Pressable>
)}
                  <View style={s.fila}>
                    {puedeConfirmar(detalle) && (
                      <Pressable style={[s.btn, accionando && s.btnOff]} disabled={accionando} onPress={() => ejecutar('confirmar')}>
                        <Text style={s.btnTxt}>Confirmar pedido</Text>
                      </Pressable>
                    )}
                    {puedeCancelar(detalle) && !preguntaCancelar && (
                      <Pressable style={s.btnGris} disabled={accionando} onPress={() => setPreguntaCancelar(true)}>
                        <Text style={s.btnGrisTxt}>Cancelar pedido</Text>
                      </Pressable>
                    )}
                    {preguntaCancelar && (
                      <>
                        <Pressable style={[s.btnRojo, accionando && s.btnOff]} disabled={accionando} onPress={() => ejecutar('cancelar')}>
                          <Text style={s.btnTxt}>Sí, cancelar</Text>
                        </Pressable>
                        <Pressable style={s.btnGris} onPress={() => setPreguntaCancelar(false)}>
                          <Text style={s.btnGrisTxt}>No</Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                </>
              )}
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: 16, gap: 10 },
  titulo: { fontSize: 22, fontWeight: '700' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  filaEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#eceff3' },
  chipOn: { backgroundColor: '#1565c0' },
  chipTxt: { color: '#222', fontWeight: '600', textTransform: 'capitalize' },
  chipTxtOn: { color: '#fff' },
  tarjeta: { backgroundColor: '#fff', borderRadius: 10, padding: 14, gap: 6, borderWidth: 1, borderColor: '#e2e5ea' },
  detalle: { marginTop: 8, paddingTop: 8, gap: 6, borderTopWidth: 1, borderTopColor: '#e2e5ea' },
  nombre: { fontSize: 16, fontWeight: '600' },
  dato: { fontSize: 14, color: '#333' },
  total: { fontSize: 16, fontWeight: '700', marginTop: 2 },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden', color: '#fff' },
  btn: { backgroundColor: '#1565c0', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8 },
  btnRojo: { backgroundColor: '#d32f2f', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8 },
  btnOff: { opacity: 0.6 },
  btnTxt: { color: '#fff', fontWeight: '600' },
  btnGris: { backgroundColor: '#eceff3', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8 },
  btnGrisTxt: { color: '#222', fontWeight: '600' },
  error: { color: '#d32f2f' },
  ok: { color: '#2e7d32', fontWeight: '600' },
  vacio: { color: '#666', textAlign: 'center', marginTop: 12 },
});