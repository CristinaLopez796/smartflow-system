import { useEffect, useState } from 'react';
import {
  View, Text, Pressable, ScrollView, StyleSheet,
} from 'react-native';
import { colores, espacio, radio, tipo } from '../theme';
import CabeceraPantalla from '../components/CabeceraPantalla';
import Boton from '../components/Boton';
import Tarjeta from '../components/Tarjeta';
import Campo from '../components/Campo';
import Aviso from '../components/Aviso';
import { listarClientes } from '../services/api/clientes';
import { listarProductos } from '../services/api/productos';
import { crearPedido } from '../services/api/pedidos';

const TASA = 15;
const dinero = (n) => `L ${Number(n).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const stockDe = (p) => {
  const i = Array.isArray(p.inventario) ? p.inventario[0] : p.inventario;
  return i ? i.existencias : 0;
};

export default function PedidoFormulario({ onCerrar, onCreado }) {
  const [cliente, setCliente] = useState(null);
  const [buscarCli, setBuscarCli] = useState('');
  const [clientes, setClientes] = useState([]);
  const [buscarProd, setBuscarProd] = useState('');
  const [productos, setProductos] = useState([]);
  const [lineas, setLineas] = useState([]);   // { producto, cantidad: '1' }
  const [notas, setNotas] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cliente) return undefined;
    const t = setTimeout(async () => {
      try {
        const r = await listarClientes(buscarCli);
        setClientes(r.filter((c) => c.activo !== false).slice(0, 6));
      } catch (e) { setError(e.message); }
    }, 300);
    return () => clearTimeout(t);
  }, [buscarCli, cliente]);

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const r = await listarProductos(buscarProd);
        setProductos(r.filter((p) => p.activo).slice(0, 6));
      } catch (e) { setError(e.message); }
    }, 300);
    return () => clearTimeout(t);
  }, [buscarProd]);

  const agregar = (p) => {
    if (lineas.some((l) => l.producto.id === p.id)) return;
    setLineas([...lineas, { producto: p, cantidad: '1' }]);
  };
  const cambiarCantidad = (id, valor) =>
    setLineas(lineas.map((l) => (l.producto.id === id ? { ...l, cantidad: valor.replace(/[^0-9]/g, '') } : l)));
  const quitar = (id) => setLineas(lineas.filter((l) => l.producto.id !== id));

  let subtotal = 0;
  let impuesto = 0;
  lineas.forEach((l) => {
    const importe = (parseInt(l.cantidad, 10) || 0) * Number(l.producto.precio);
    subtotal += importe;
    if (l.producto.aplica_impuesto) impuesto += (importe * TASA) / 100;
  });

  const guardar = async () => {
    setError('');
    if (!cliente) return setError('Elige un cliente.');
    if (lineas.length === 0) return setError('Agrega al menos un producto.');
    if (lineas.some((l) => !(parseInt(l.cantidad, 10) > 0))) return setError('Cada cantidad debe ser mayor a 0.');

    setGuardando(true);
    try {
      const pedido = await crearPedido({
        cliente_id: cliente.id,
        notas,
        items: lineas.map((l) => ({ producto_id: l.producto.id, cantidad: parseInt(l.cantidad, 10) })),
      });
      onCreado(pedido);
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  };

  // Encabezado de cada paso (solo visual)
  const paso = (texto, listo) => (
    <View style={s.paso}>
      <View style={[s.pasoMarca, listo && s.pasoMarcaListo]} />
      <Text style={s.subtitulo}>{texto}</Text>
    </View>
  );

  return (
    <ScrollView contentContainerStyle={s.pantalla}>
      <CabeceraPantalla rotulo="Pedidos" titulo="Nuevo pedido" subtitulo="Elige el cliente, agrega productos y revisa el total" />

      <Tarjeta>
        {paso('1. Cliente', !!cliente)}
        {cliente ? (
          <View style={[s.filaEntre, s.elegido]}>
            <View style={s.filaIzq}>
              <View style={s.avatar}><Text style={s.avatarTxt}>{(cliente.nombre || '?')[0]}</Text></View>
              <Text style={s.nombre}>{cliente.nombre}</Text>
            </View>
            <Boton titulo="Cambiar" variante="secundario" tamano="sm" onPress={() => { setCliente(null); setBuscarCli(''); }} />
          </View>
        ) : (
          <>
            <Campo placeholder="Buscar cliente por nombre" value={buscarCli} onChangeText={setBuscarCli} />
            {clientes.map((c) => (
              <Pressable key={c.id} style={({ hovered }) => [s.opcion, hovered && s.opcionEncima]} onPress={() => setCliente(c)}>
                <Text style={s.dato}>{c.nombre}</Text>
              </Pressable>
            ))}
          </>
        )}
      </Tarjeta>

      <Tarjeta>
        {paso('2. Productos', lineas.length > 0)}
        <Campo placeholder="Buscar producto por nombre o SKU" value={buscarProd} onChangeText={setBuscarProd} />
        {productos.map((p) => (
          <Pressable key={p.id} style={({ hovered }) => [s.opcion, hovered && s.opcionEncima]} onPress={() => agregar(p)}>
            <Text style={s.dato}>{p.nombre} ({p.sku}) · {dinero(p.precio)} · stock {stockDe(p)}</Text>
            <Text style={s.mas}>+ Agregar</Text>
          </Pressable>
        ))}
      </Tarjeta>

      <Tarjeta>
        {paso('3. Detalle del pedido', false)}
        {lineas.length === 0 && <Text style={s.vacio}>Aún no hay productos.</Text>}
        {lineas.map((l) => {
          const cant = parseInt(l.cantidad, 10) || 0;
          const sinStock = cant > stockDe(l.producto);
          return (
            <View key={l.producto.id} style={s.linea}>
              <Text style={s.nombre}>{l.producto.nombre}</Text>
              <View style={s.filaEntre}>
                <View style={s.filaIzq}>
                  <Text style={s.dato}>{dinero(l.producto.precio)} ×</Text>
                  <Campo style={s.cantidad} value={l.cantidad} onChangeText={(v) => cambiarCantidad(l.producto.id, v)} keyboardType="number-pad" />
                </View>
                <View style={s.filaIzq}>
                  <Text style={s.importe}>{dinero(cant * Number(l.producto.precio))}</Text>
                  <Pressable onPress={() => quitar(l.producto.id)} style={({ hovered }) => [s.quitarBtn, hovered && s.quitarBtnEncima]}>
                    <Text style={s.quitar}>Quitar</Text>
                  </Pressable>
                </View>
              </View>
              {sinStock && <Aviso tono="advertencia">Stock actual: {stockDe(l.producto)}. No podrá confirmarse hasta que haya existencias.</Aviso>}
            </View>
          );
        })}

        <Campo placeholder="Notas (opcional)" value={notas} onChangeText={setNotas} />

        <View style={s.resumen}>
          <View style={s.filaEntre}><Text style={s.datoResumen}>Subtotal</Text><Text style={s.importeResumen}>{dinero(subtotal)}</Text></View>
          <View style={s.filaEntre}><Text style={s.datoResumen}>ISV ({TASA}%)</Text><Text style={s.importeResumen}>{dinero(impuesto)}</Text></View>
          <View style={[s.filaEntre, s.filaTotal]}><Text style={s.totalTxt}>Total estimado</Text><Text style={s.total}>{dinero(subtotal + impuesto)}</Text></View>
        </View>
      </Tarjeta>

      {!!error && <Aviso tono="peligro">{error}</Aviso>}

      <View style={s.fila}>
        <Boton
          titulo={guardando ? 'Guardando...' : 'Crear pedido'}
          tamano="lg"
          disabled={guardando}
          cargando={guardando}
          onPress={guardar}
        />
        <Boton titulo="Cancelar" variante="secundario" tamano="lg" onPress={onCerrar} />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: espacio.xl, paddingBottom: 40, gap: espacio.lg },
  paso: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, marginBottom: 2 },
  pasoMarca: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: colores.primario },
  pasoMarcaListo: { backgroundColor: colores.primario },
  subtitulo: tipo.subtitulo,
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, flexWrap: 'wrap' },
  filaEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.sm, flexWrap: 'wrap' },
  filaIzq: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, flexShrink: 1 },
  elegido: { backgroundColor: colores.primarioSuave, borderRadius: radio.sm, padding: espacio.md },
  avatar: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: colores.primario,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarTxt: { color: colores.textoInverso, fontWeight: '800' },
  cantidad: { width: 64, paddingVertical: 6, paddingHorizontal: 6, textAlign: 'center' },
  opcion: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.sm,
    paddingVertical: 10, paddingHorizontal: espacio.md, borderRadius: radio.sm,
    backgroundColor: colores.superficieAlterna, borderWidth: 1, borderColor: colores.borde,
  },
  opcionEncima: { borderColor: colores.primario, backgroundColor: colores.primarioSuave },
  linea: { gap: espacio.sm, paddingVertical: espacio.sm, borderBottomWidth: 1, borderBottomColor: colores.borde },
  nombre: { fontSize: 15, fontWeight: '700', color: colores.texto, flexShrink: 1 },
  dato: { fontSize: 14, color: colores.textoSecundario, flexShrink: 1 },
  importe: { fontSize: 14, fontWeight: '700', color: colores.texto, ...tipo.numero },
  mas: { color: colores.primario, fontWeight: '800', fontSize: 13, flexShrink: 0 },
  quitarBtn: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: radio.sm },
  quitarBtnEncima: { backgroundColor: colores.peligroSuave },
  quitar: { color: colores.peligro, fontWeight: '700', fontSize: 13 },
  vacio: { color: colores.textoTenue, fontStyle: 'italic' },
  resumen: {
    backgroundColor: colores.tinta, borderRadius: radio.md, padding: espacio.lg, gap: 6, marginTop: espacio.xs,
  },
  datoResumen: { fontSize: 14, color: colores.textoInversoTenue },
  importeResumen: { fontSize: 14, color: colores.textoInverso, fontWeight: '600', ...tipo.numero },
  filaTotal: { borderTopWidth: 1, borderTopColor: colores.tintaBorde, paddingTop: espacio.sm, marginTop: 4 },
  totalTxt: { fontSize: 16, fontWeight: '800', color: colores.textoInverso },
  total: { fontSize: 22, fontWeight: '800', color: colores.acento, ...tipo.numero },
});
