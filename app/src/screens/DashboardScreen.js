import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { obtenerDashboard } from '../services/api/dashboard';
import { colores, espacio, radio, sombra, tipo, TONOS } from '../theme';
import CabeceraPantalla from '../components/CabeceraPantalla';
import Boton from '../components/Boton';
import Tarjeta from '../components/Tarjeta';
import Aviso from '../components/Aviso';
import Insignia from '../components/Insignia';
import FondoFlow from '../components/FondoFlow';

const dinero = (n) => 'L ' + Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const ETIQUETAS = { pendiente: 'Pendientes', confirmado: 'Confirmados', facturado: 'Facturados', cancelado: 'Cancelados' };
const COLORES = { pendiente: TONOS.advertencia, confirmado: TONOS.info, facturado: TONOS.morado, cancelado: TONOS.peligro };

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

  // Solo presentación: fecha de hoy para el subtítulo
  const hoyTexto = new Date().toLocaleDateString('es-HN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <CabeceraPantalla rotulo="Panel" titulo="Resumen del negocio" subtitulo={hoyTexto}>
        <Boton titulo="Actualizar" variante="secundario" onPress={cargar} cargando={cargando} />
      </CabeceraPantalla>

      {cargando && !datos ? <ActivityIndicator color={colores.primario} size="large" style={{ marginTop: 24 }} /> : null}
      {error ? <Aviso tono="peligro">{error}</Aviso> : null}

      {datos ? (
        <>
          <View style={estilos.fila}>
            <View style={[estilos.kpi, estilos.kpiDestacado]}>
              <FondoFlow escala={0.75} />
              <Text style={[estilos.etiqueta, estilos.etiquetaClara]}>Ventas de hoy</Text>
              <Text style={[estilos.valor, estilos.valorClaro]}>{dinero(datos.ventas.hoy)}</Text>
              <View style={estilos.kpiBarra} />
            </View>
            <View style={estilos.kpi}>
              <Text style={estilos.etiqueta}>Ventas del mes</Text>
              <Text style={estilos.valor}>{dinero(datos.ventas.mes)}</Text>
              <View style={[estilos.kpiBarra, { backgroundColor: colores.primario }]} />
            </View>
          </View>

          <Tarjeta>
            <Text style={estilos.subtitulo}>Ventas de los últimos 7 días</Text>
            <View style={estilos.grafica}>
              <View style={estilos.guias}>
                <View style={estilos.guia} />
                <View style={estilos.guia} />
                <View style={estilos.guia} />
              </View>
              {dias.map((d, i) => {
                const esHoy = i === dias.length - 1;
                return (
                  <View key={d.fecha} style={estilos.columna}>
                    <Text style={[estilos.montoBarra, esHoy && estilos.montoHoy]}>{d.total > 0 ? Math.round(d.total) : ''}</Text>
                    <View style={[estilos.barra, esHoy && estilos.barraHoy, { height: Math.max(3, (d.total / maximo) * 120) }]} />
                    <Text style={[estilos.diaBarra, esHoy && estilos.diaHoy]}>{d.fecha.slice(8, 10)}/{d.fecha.slice(5, 7)}</Text>
                  </View>
                );
              })}
            </View>
          </Tarjeta>

          <Tarjeta>
            <Text style={estilos.subtitulo}>Pedidos por estado</Text>
            <View style={estilos.filaEstados}>
              {Object.keys(ETIQUETAS).map((e) => (
                <View key={e} style={[estilos.estado, { backgroundColor: COLORES[e].fondo }]}>
                  <View style={estilos.estadoCabeza}>
                    <View style={[estilos.estadoPunto, { backgroundColor: COLORES[e].punto }]} />
                    <Text style={[estilos.estadoTexto, { color: COLORES[e].texto }]}>{ETIQUETAS[e]}</Text>
                  </View>
                  <Text style={[estilos.estadoNumero, { color: COLORES[e].texto }]}>{datos.pedidosPorEstado[e] || 0}</Text>
                </View>
              ))}
            </View>
          </Tarjeta>

          <Tarjeta>
            <Text style={estilos.subtitulo}>Productos en o bajo el stock mínimo ({datos.stockBajo.total})</Text>
            {datos.stockBajo.items.length === 0 ? (
              <Aviso tono="exito">Todo el inventario está por encima del mínimo.</Aviso>
            ) : (
              datos.stockBajo.items.map((p) => (
                <View key={p.producto_id} style={estilos.filaProducto}>
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.productoNombre}>{p.nombre}</Text>
                    <Text style={estilos.productoSku}>({p.sku})</Text>
                  </View>
                  <Insignia tono={p.existencias === 0 ? 'peligro' : 'advertencia'}>
                    {p.existencias} / mín. {p.minimo}
                  </Insignia>
                </View>
              ))
            )}
          </Tarjeta>
        </>
      ) : null}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { padding: espacio.xl, paddingBottom: 40, gap: espacio.lg },
  fila: { flexDirection: 'row', gap: espacio.lg, flexWrap: 'wrap' },

  kpi: {
    flex: 1, minWidth: 240, backgroundColor: colores.superficie, borderRadius: radio.lg, padding: espacio.xl,
    borderWidth: 1, borderColor: colores.borde, gap: 6, overflow: 'hidden', ...sombra.suave,
  },
  kpiDestacado: { backgroundColor: colores.tinta, borderColor: colores.tinta, ...sombra.media },
  kpiBarra: { width: 36, height: 4, borderRadius: 2, backgroundColor: colores.acento, marginTop: 6 },
  etiqueta: { ...tipo.rotulo },
  etiquetaClara: { color: colores.textoInversoTenue },
  valor: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6, color: colores.texto, ...tipo.numero },
  valorClaro: { color: colores.textoInverso },

  subtitulo: tipo.subtitulo,

  grafica: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 180, marginTop: espacio.sm },
  guias: { position: 'absolute', left: 0, right: 0, top: 24, bottom: 22, justifyContent: 'space-between' },
  guia: { height: 1, backgroundColor: colores.borde },
  columna: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  barra: {
    width: '56%', maxWidth: 48, backgroundColor: '#B9DDE0',
    borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 2, borderBottomRightRadius: 2,
  },
  barraHoy: { backgroundColor: colores.primario },
  montoBarra: { fontSize: 11, color: colores.textoTenue, marginBottom: 4, ...tipo.numero },
  montoHoy: { color: colores.primario, fontWeight: '800' },
  diaBarra: { fontSize: 11, color: colores.textoTenue, marginTop: 6 },
  diaHoy: { color: colores.texto, fontWeight: '700' },

  filaEstados: { flexDirection: 'row', gap: espacio.md, flexWrap: 'wrap' },
  estado: { flex: 1, minWidth: 130, borderRadius: radio.md, padding: espacio.md, gap: espacio.sm },
  estadoCabeza: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  estadoPunto: { width: 8, height: 8, borderRadius: 4 },
  estadoNumero: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5, ...tipo.numero },
  estadoTexto: { fontSize: 13, fontWeight: '700' },

  filaProducto: {
    flexDirection: 'row', alignItems: 'center', gap: espacio.md, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: colores.borde,
  },
  productoNombre: { fontSize: 15, fontWeight: '600', color: colores.texto },
  productoSku: { fontSize: 12, color: colores.textoTenue, marginTop: 1 },
});
