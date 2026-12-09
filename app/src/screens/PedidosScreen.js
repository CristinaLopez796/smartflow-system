import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, Pressable, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { listarPedidos, obtenerPedido, confirmarPedido, cancelarPedido } from '../services/api/pedidos';
import PedidoFormulario from './PedidoFormulario';
import { emitirFactura } from '../services/api/facturas';
import { colores, espacio, radio, tipo, TONOS, TONO_ESTADO } from '../theme';
import CabeceraPantalla from '../components/CabeceraPantalla';
import Boton from '../components/Boton';
import Tarjeta from '../components/Tarjeta';
import Insignia from '../components/Insignia';
import Aviso from '../components/Aviso';
import Chip from '../components/Chip';
import EstadoVacio from '../components/EstadoVacio';

const FILTROS = ['todos', 'pendiente', 'confirmado', 'facturado', 'entregado', 'cancelado'];
// Color de la franja lateral de cada tarjeta según su estado
const COLOR = (estado) => (TONOS[TONO_ESTADO[estado]] || TONOS.neutro).punto;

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
      <CabeceraPantalla rotulo="Ventas" titulo="Pedidos" subtitulo="Toca un pedido para ver su detalle">
        {puedeGestionar && (
          <Boton titulo="+ Nuevo pedido" onPress={() => { setAvisoCrear(''); setCreando(true); }} />
        )}
      </CabeceraPantalla>
      {!!avisoCrear && <Aviso tono="exito">{avisoCrear}</Aviso>}

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={s.fila}>
          {FILTROS.map((f) => (
            <Chip key={f} texto={f} activo={filtro === f} onPress={() => setFiltro(f)} />
          ))}
        </View>
      </ScrollView>

      {cargando && <ActivityIndicator color={colores.primario} style={{ marginVertical: 16 }} />}
      {!!error && <Aviso tono="peligro">{error}</Aviso>}
      {!cargando && !error && pedidos.length === 0 && (
        <EstadoVacio>No hay pedidos que mostrar.</EstadoVacio>
      )}

      {pedidos.map((p) => (
        <Tarjeta key={p.id} acento={COLOR(p.estado)} estilo={abierto === p.id && s.tarjetaAbierta}>
          <Pressable onPress={() => abrir(p)} style={s.resumen}>
            <View style={s.filaEntre}>
              <Text style={s.numero}>{p.numero}</Text>
              <Insignia estado={p.estado}>{p.estado.toUpperCase()}</Insignia>
            </View>
            <View style={s.filaEntre}>
              <Text style={s.dato}>{p.cliente?.nombre} · {fecha(p.creado_en)}</Text>
              <View style={s.filaTotal}>
                <Text style={s.total}>{dinero(p.total)}</Text>
                <View style={[s.flecha, abierto === p.id && s.flechaAbierta]} />
              </View>
            </View>
          </Pressable>

          {abierto === p.id && (
            <View style={s.detalle}>
              {cargandoDetalle && <ActivityIndicator color={colores.primario} />}
              {!!aviso && <Aviso tono="exito">{aviso}</Aviso>}
              {!!errorAccion && <Aviso tono="peligro">{errorAccion}</Aviso>}

              {detalle && (
                <>
                  <Text style={s.rotulo}>Productos</Text>
                  {detalle.detalle_pedido.map((d) => (
                    <View key={d.id} style={s.filaLinea}>
                      <Text style={s.dato}>{d.cantidad} × {d.producto?.nombre}</Text>
                      <Text style={s.importe}>{dinero(d.subtotal)}</Text>
                    </View>
                  ))}
                  <View style={s.totales}>
                    <View style={s.filaEntre}><Text style={s.dato}>Subtotal</Text><Text style={s.importe}>{dinero(detalle.subtotal)}</Text></View>
                    <View style={s.filaEntre}><Text style={s.dato}>ISV (15%)</Text><Text style={s.importe}>{dinero(detalle.impuesto)}</Text></View>
                    <View style={[s.filaEntre, s.filaGranTotal]}><Text style={s.granTotalTxt}>Total</Text><Text style={s.granTotal}>{dinero(detalle.total)}</Text></View>
                  </View>
                  {!!detalle.notas && <Text style={s.notas}>Notas: {detalle.notas}</Text>}

                  <View style={s.acciones}>
                    {puedeFacturar && detalle.estado === 'confirmado' && (
                      <Boton titulo="Emitir factura" variante="exito" disabled={accionando} onPress={emitir} />
                    )}
                    {puedeConfirmar(detalle) && (
                      <Boton titulo="Confirmar pedido" disabled={accionando} onPress={() => ejecutar('confirmar')} />
                    )}
                    {puedeCancelar(detalle) && !preguntaCancelar && (
                      <Boton titulo="Cancelar pedido" variante="secundario" disabled={accionando} onPress={() => setPreguntaCancelar(true)} />
                    )}
                    {preguntaCancelar && (
                      <>
                        <Boton titulo="Sí, cancelar" variante="peligro" disabled={accionando} onPress={() => ejecutar('cancelar')} />
                        <Boton titulo="No" variante="secundario" onPress={() => setPreguntaCancelar(false)} />
                      </>
                    )}
                  </View>
                </>
              )}
            </View>
          )}
        </Tarjeta>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: espacio.xl, paddingBottom: 40, gap: espacio.md },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, flexWrap: 'wrap' },
  filaEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.sm, flexWrap: 'wrap' },
  tarjetaAbierta: { borderColor: colores.bordeFuerte },
  resumen: { gap: espacio.sm },
  numero: { fontSize: 16, fontWeight: '800', color: colores.texto, letterSpacing: 0.2 },
  dato: { fontSize: 14, color: colores.textoSecundario, flexShrink: 1 },
  filaTotal: { flexDirection: 'row', alignItems: 'center', gap: espacio.md },
  total: { fontSize: 17, fontWeight: '800', color: colores.texto, ...tipo.numero },
  // Flecha dibujada con dos bordes de un cuadro girado
  flecha: {
    width: 9, height: 9, borderRightWidth: 2, borderBottomWidth: 2, borderColor: colores.textoTenue,
    transform: [{ rotate: '-45deg' }],
  },
  flechaAbierta: { transform: [{ rotate: '45deg' }], marginTop: -4 },

  detalle: {
    marginTop: espacio.sm, padding: espacio.md, gap: espacio.sm,
    backgroundColor: colores.superficieAlterna, borderRadius: radio.sm, borderWidth: 1, borderColor: colores.borde,
  },
  rotulo: tipo.rotulo,
  filaLinea: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.sm,
    paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colores.borde, borderStyle: 'dashed',
  },
  importe: { fontSize: 14, color: colores.texto, fontWeight: '600', ...tipo.numero },
  totales: { gap: 6, marginTop: espacio.xs },
  filaGranTotal: { paddingTop: espacio.sm, marginTop: 2, borderTopWidth: 1, borderTopColor: colores.bordeFuerte },
  granTotalTxt: { fontSize: 16, fontWeight: '800', color: colores.texto },
  granTotal: { fontSize: 18, fontWeight: '800', color: colores.primario, ...tipo.numero },
  notas: {
    fontSize: 13, color: colores.textoSecundario, fontStyle: 'italic',
    backgroundColor: colores.acentoSuave, padding: espacio.sm, borderRadius: radio.sm,
  },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, flexWrap: 'wrap', marginTop: espacio.xs },
});
