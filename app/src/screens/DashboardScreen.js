import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { obtenerDashboard } from '../services/api/dashboard';

const dinero = (n) => 'L ' + Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const ETIQUETAS = { pendiente: 'Pendientes', confirmado: 'Confirmados', facturado: 'Facturados', cancelado: 'Cancelados' };
const COLORES = { pendiente: '#f59e0b', confirmado: '#2563eb', facturado: '#16a34a', cancelado: '#dc2626' };

export default function DashboardScreen() {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setDatos(await obtenerDashboard());
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const dias = datos?.ventas.ultimos7Dias || [];
  const maximo = Math.max(1, ...dias.map((d) => d.total));

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <View style={estilos.fila}>
        <Text style={estilos.titulo}>Resumen del negocio</Text>
        <Pressable style={estilos.boton} onPress={cargar}>
          <Text style={estilos.botonTexto}>Actualizar</Text>
        </Pressable>
      </View>

      {cargando && !datos ? <ActivityIndicator style={{ marginTop: 24 }} /> : null}
      {error ? <Text style={estilos.error}>{error}</Text> : null}

      {datos ? (
        <>
          <View style={estilos.fila}>
            <View style={estilos.tarjeta}>
              <Text style={estilos.etiqueta}>Ventas de hoy</Text>
              <Text style={estilos.valor}>{dinero(datos.ventas.hoy)}</Text>
            </View>
            <View style={estilos.tarjeta}>
              <Text style={estilos.etiqueta}>Ventas del mes</Text>
              <Text style={estilos.valor}>{dinero(datos.ventas.mes)}</Text>
            </View>
          </View>

          <View style={estilos.caja}>
            <Text style={estilos.subtitulo}>Ventas de los últimos 7 días</Text>
            <View style={estilos.grafica}>
              {dias.map((d) => (
                <View key={d.fecha} style={estilos.columna}>
                  <Text style={estilos.montoBarra}>{d.total > 0 ? Math.round(d.total) : ''}</Text>
                  <View style={[estilos.barra, { height: Math.max(3, (d.total / maximo) * 120) }]} />
                  <Text style={estilos.diaBarra}>{d.fecha.slice(8, 10)}/{d.fecha.slice(5, 7)}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={estilos.caja}>
            <Text style={estilos.subtitulo}>Pedidos por estado</Text>
            <View style={estilos.fila}>
              {Object.keys(ETIQUETAS).map((e) => (
                <View key={e} style={[estilos.estado, { borderColor: COLORES[e] }]}>
                  <Text style={[estilos.estadoNumero, { color: COLORES[e] }]}>{datos.pedidosPorEstado[e] || 0}</Text>
                  <Text style={estilos.estadoTexto}>{ETIQUETAS[e]}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={estilos.caja}>
            <Text style={estilos.subtitulo}>Productos en o bajo el stock mínimo ({datos.stockBajo.total})</Text>
            {datos.stockBajo.items.length === 0 ? (
              <Text style={estilos.etiqueta}>Todo el inventario está por encima del mínimo.</Text>
            ) : (
              datos.stockBajo.items.map((p) => (
                <View key={p.producto_id} style={estilos.filaProducto}>
                  <Text style={{ flex: 1 }}>{p.nombre} ({p.sku})</Text>
                  <Text style={estilos.alerta}>{p.existencias} / mín. {p.minimo}</Text>
                </View>
              ))
            )}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { padding: 16, gap: 12 },
  fila: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#1e3a8a' },
  boton: { backgroundColor: '#1e3a8a', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  botonTexto: { color: '#fff', fontWeight: '600' },
  error: { color: '#b91c1c' },
  tarjeta: { flex: 1, minWidth: 150, backgroundColor: '#fff', borderRadius: 10, padding: 16 },
  etiqueta: { color: '#64748b' },
  valor: { fontSize: 24, fontWeight: 'bold', color: '#0f172a', marginTop: 4 },
  caja: { backgroundColor: '#fff', borderRadius: 10, padding: 16, gap: 10 },
  subtitulo: { fontWeight: '700', color: '#0f172a' },
  grafica: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 170 },
  columna: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  barra: { width: '60%', backgroundColor: '#2563eb', borderRadius: 4 },
  montoBarra: { fontSize: 11, color: '#334155', marginBottom: 2 },
  diaBarra: { fontSize: 11, color: '#64748b', marginTop: 4 },
  estado: { flex: 1, minWidth: 90, borderWidth: 2, borderRadius: 10, padding: 10, alignItems: 'center' },
  estadoNumero: { fontSize: 24, fontWeight: 'bold' },
  estadoTexto: { color: '#334155', fontSize: 12 },
  filaProducto: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  alerta: { color: '#b91c1c', fontWeight: '600' },
});