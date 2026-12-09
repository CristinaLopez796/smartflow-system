import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { listarFacturas, descargarPdf } from '../services/api/facturas';
import { colores, espacio, radio, tipo, TONOS, TONO_ESTADO } from '../theme';
import CabeceraPantalla from '../components/CabeceraPantalla';
import Boton from '../components/Boton';
import Tarjeta from '../components/Tarjeta';
import Insignia from '../components/Insignia';
import Aviso from '../components/Aviso';
import Chip from '../components/Chip';
import EstadoVacio from '../components/EstadoVacio';

const FILTROS = ['todas', 'pendiente', 'pagada', 'anulada'];
// Color de la franja lateral según el estado de pago
const COLOR = (estado) => (TONOS[TONO_ESTADO[estado]] || TONOS.neutro).punto;

const dinero = (n) => `L ${Number(n).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fecha = (f) => (f ? new Date(f).toLocaleDateString('es-HN') : '');

export default function FacturasScreen() {
  const [filtro, setFiltro] = useState('todas');
  const [facturas, setFacturas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [descargando, setDescargando] = useState(null);
  const [errorPdf, setErrorPdf] = useState('');

  const cargar = useCallback(async (f) => {
    setCargando(true);
    setError('');
    try {
      const data = await listarFacturas(f === 'todas' ? '' : f);
      setFacturas(data.items || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(filtro); }, [filtro, cargar]);

  const pdf = async (f) => {
    setDescargando(f.id);
    setErrorPdf('');
    try {
      await descargarPdf(f.id, f.numero);
    } catch (e) {
      setErrorPdf(e.message);
    } finally {
      setDescargando(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.pantalla}>
      <CabeceraPantalla rotulo="Facturación" titulo="Facturas" subtitulo="Facturas emitidas y su estado de pago" />

      <View style={s.filtros}>
        {FILTROS.map((f) => (
          <Chip key={f} texto={f} activo={filtro === f} onPress={() => setFiltro(f)} />
        ))}
      </View>

      {!!errorPdf && <Aviso tono="peligro">{errorPdf}</Aviso>}
      {cargando && <ActivityIndicator color={colores.primario} style={{ marginVertical: 16 }} />}
      {!!error && <Aviso tono="peligro">{error}</Aviso>}
      {!cargando && !error && facturas.length === 0 && <EstadoVacio>No hay facturas.</EstadoVacio>}

      <View style={s.rejilla}>
        {!cargando && facturas.map((f) => (
          <Tarjeta key={f.id} acento={COLOR(f.estado_pago)} estilo={s.tarjeta}>
            <View style={s.fila}>
              <View>
                <Text style={s.rotulo}>Factura</Text>
                <Text style={s.numero}>{f.numero}</Text>
              </View>
              <Insignia estado={f.estado_pago}>{f.estado_pago}</Insignia>
            </View>

            <View style={s.datos}>
              <Text style={s.dato}>Cliente: {f.pedido?.cliente?.nombre || '—'}</Text>
              <Text style={s.dato}>Pedido: {f.pedido?.numero || '—'} · Emitida: {fecha(f.fecha_emision)}</Text>
            </View>

            {/* Línea punteada tipo "recibo" */}
            <View style={s.corte} />

            <View style={s.importes}>
              <Text style={s.desglose}>Subtotal {dinero(f.subtotal)} · ISV {dinero(f.impuesto)}</Text>
              <Text style={s.total}>{dinero(f.total)}</Text>
            </View>
            <Boton
              titulo={descargando === f.id ? 'Descargando…' : 'Descargar PDF'}
              variante="oscuro"
              disabled={descargando === f.id}
              cargando={descargando === f.id}
              onPress={() => pdf(f)}
            />
          </Tarjeta>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: espacio.xl, paddingBottom: 40, gap: espacio.md },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.sm },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.md },
  tarjeta: { flexGrow: 1, flexBasis: 320, gap: espacio.md },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacio.sm, flexWrap: 'wrap' },
  rotulo: tipo.rotulo,
  numero: { fontSize: 18, fontWeight: '800', color: colores.texto, letterSpacing: 0.2, marginTop: 2 },
  datos: { gap: 4 },
  importes: { gap: 2 },
  dato: { fontSize: 14, color: colores.textoSecundario },
  corte: { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colores.bordeFuerte, marginHorizontal: -espacio.lg + 4 },
  desglose: { fontSize: 13, color: colores.textoTenue, flexShrink: 1, ...tipo.numero },
  total: { fontSize: 22, fontWeight: '800', color: colores.texto, letterSpacing: -0.4, ...tipo.numero },
});
