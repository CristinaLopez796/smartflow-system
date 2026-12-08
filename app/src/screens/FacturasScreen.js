import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, Pressable, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { listarFacturas, descargarPdf } from '../services/api/facturas';

const FILTROS = ['todas', 'pendiente', 'pagada', 'anulada'];
const COLOR = { pendiente: '#ef6c00', pagada: '#2e7d32', anulada: '#757575' };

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
      <Text style={s.titulo}>Facturas</Text>

      <View style={s.filtros}>
        {FILTROS.map((f) => (
          <Pressable key={f} style={[s.chip, filtro === f && s.chipActivo]} onPress={() => setFiltro(f)}>
            <Text style={[s.chipTxt, filtro === f && s.chipTxtActivo]}>{f}</Text>
          </Pressable>
        ))}
      </View>

      {!!errorPdf && <Text style={s.error}>{errorPdf}</Text>}
      {cargando && <ActivityIndicator />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!cargando && !error && facturas.length === 0 && <Text style={s.dato}>No hay facturas.</Text>}

      {!cargando && facturas.map((f) => (
        <View key={f.id} style={s.tarjeta}>
          <View style={s.fila}>
            <Text style={s.nombre}>{f.numero}</Text>
            <Text style={[s.badge, { backgroundColor: COLOR[f.estado_pago] || '#757575' }]}>{f.estado_pago}</Text>
          </View>
          <Text style={s.dato}>Cliente: {f.pedido?.cliente?.nombre || '—'}</Text>
          <Text style={s.dato}>Pedido: {f.pedido?.numero || '—'} · Emitida: {fecha(f.fecha_emision)}</Text>
          <View style={s.fila}>
            <Text style={s.dato}>Subtotal {dinero(f.subtotal)} · ISV {dinero(f.impuesto)}</Text>
            <Text style={s.nombre}>{dinero(f.total)}</Text>
          </View>
          <Pressable
            style={[s.btn, descargando === f.id && s.btnOff]}
            disabled={descargando === f.id}
            onPress={() => pdf(f)}
          >
            <Text style={s.btnTxt}>{descargando === f.id ? 'Descargando…' : 'Descargar PDF'}</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: 16, gap: 10 },
  titulo: { fontSize: 22, fontWeight: '700' },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#eceff3' },
  chipActivo: { backgroundColor: '#1565c0' },
  chipTxt: { color: '#222', textTransform: 'capitalize' },
  chipTxtActivo: { color: '#fff', fontWeight: '600' },
  tarjeta: { backgroundColor: '#fff', borderRadius: 10, padding: 14, gap: 6, borderWidth: 1, borderColor: '#e2e5ea' },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  nombre: { fontSize: 16, fontWeight: '600' },
  dato: { fontSize: 14, color: '#333' },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden', color: '#fff' },
  btn: { backgroundColor: '#1565c0', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, alignSelf: 'flex-start' },
  btnOff: { opacity: 0.6 },
  btnTxt: { color: '#fff', fontWeight: '600' },
  error: { color: '#d32f2f' },
});
