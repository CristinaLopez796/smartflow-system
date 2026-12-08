import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, StyleSheet,
} from 'react-native';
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

  return (
    <ScrollView contentContainerStyle={s.pantalla}>
      <Text style={s.titulo}>Nuevo pedido</Text>

      <View style={s.tarjeta}>
        <Text style={s.subtitulo}>1. Cliente</Text>
        {cliente ? (
          <View style={s.filaEntre}>
            <Text style={s.nombre}>{cliente.nombre}</Text>
            <Pressable style={s.btnGris} onPress={() => { setCliente(null); setBuscarCli(''); }}>
              <Text style={s.btnGrisTxt}>Cambiar</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <TextInput style={s.input} placeholder="Buscar cliente por nombre" value={buscarCli} onChangeText={setBuscarCli} />
            {clientes.map((c) => (
              <Pressable key={c.id} style={s.opcion} onPress={() => setCliente(c)}>
                <Text style={s.dato}>{c.nombre}</Text>
              </Pressable>
            ))}
          </>
        )}
      </View>

      <View style={s.tarjeta}>
        <Text style={s.subtitulo}>2. Productos</Text>
        <TextInput style={s.input} placeholder="Buscar producto por nombre o SKU" value={buscarProd} onChangeText={setBuscarProd} />
        {productos.map((p) => (
          <Pressable key={p.id} style={s.opcion} onPress={() => agregar(p)}>
            <Text style={s.dato}>{p.nombre} ({p.sku}) · {dinero(p.precio)} · stock {stockDe(p)}</Text>
            <Text style={s.mas}>+ Agregar</Text>
          </Pressable>
        ))}
      </View>

      <View style={s.tarjeta}>
        <Text style={s.subtitulo}>3. Detalle del pedido</Text>
        {lineas.length === 0 && <Text style={s.vacio}>Aún no hay productos.</Text>}
        {lineas.map((l) => {
          const cant = parseInt(l.cantidad, 10) || 0;
          const sinStock = cant > stockDe(l.producto);
          return (
            <View key={l.producto.id} style={s.linea}>
              <Text style={s.nombre}>{l.producto.nombre}</Text>
              <View style={s.filaEntre}>
                <Text style={s.dato}>{dinero(l.producto.precio)} ×</Text>
                <TextInput style={s.cantidad} value={l.cantidad} onChangeText={(v) => cambiarCantidad(l.producto.id, v)} keyboardType="number-pad" />
                <Text style={s.dato}>{dinero(cant * Number(l.producto.precio))}</Text>
                <Pressable onPress={() => quitar(l.producto.id)}><Text style={s.quitar}>Quitar</Text></Pressable>
              </View>
              {sinStock && <Text style={s.aviso}>Stock actual: {stockDe(l.producto)}. No podrá confirmarse hasta que haya existencias.</Text>}
            </View>
          );
        })}

        <TextInput style={s.input} placeholder="Notas (opcional)" value={notas} onChangeText={setNotas} />

        <View style={s.filaEntre}><Text style={s.dato}>Subtotal</Text><Text style={s.dato}>{dinero(subtotal)}</Text></View>
        <View style={s.filaEntre}><Text style={s.dato}>ISV ({TASA}%)</Text><Text style={s.dato}>{dinero(impuesto)}</Text></View>
        <View style={s.filaEntre}><Text style={s.nombre}>Total estimado</Text><Text style={s.nombre}>{dinero(subtotal + impuesto)}</Text></View>
      </View>

      {!!error && <Text style={s.error}>{error}</Text>}

      <View style={s.fila}>
        <Pressable style={[s.btn, guardando && s.btnOff]} disabled={guardando} onPress={guardar}>
          <Text style={s.btnTxt}>{guardando ? 'Guardando...' : 'Crear pedido'}</Text>
        </Pressable>
        <Pressable style={s.btnGris} onPress={onCerrar}>
          <Text style={s.btnGrisTxt}>Cancelar</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: 16, gap: 10 },
  titulo: { fontSize: 22, fontWeight: '700' },
  subtitulo: { fontSize: 16, fontWeight: '600' },
  tarjeta: { backgroundColor: '#fff', borderRadius: 10, padding: 14, gap: 8, borderWidth: 1, borderColor: '#e2e5ea' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  filaEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  input: { borderWidth: 1, borderColor: '#cfd4dc', borderRadius: 8, padding: 10, backgroundColor: '#fff' },
  cantidad: { borderWidth: 1, borderColor: '#cfd4dc', borderRadius: 8, padding: 6, width: 60, textAlign: 'center', backgroundColor: '#fff' },
  opcion: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: 10, borderRadius: 8, backgroundColor: '#f4f6f9' },
  linea: { gap: 4, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: '#eceff3' },
  nombre: { fontSize: 15, fontWeight: '600' },
  dato: { fontSize: 14, color: '#333', flexShrink: 1 },
  mas: { color: '#1565c0', fontWeight: '700' },
  quitar: { color: '#d32f2f', fontWeight: '600' },
  aviso: { color: '#ef6c00', fontSize: 13 },
  vacio: { color: '#666' },
  btn: { backgroundColor: '#1565c0', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  btnOff: { opacity: 0.6 },
  btnTxt: { color: '#fff', fontWeight: '600' },
  btnGris: { backgroundColor: '#eceff3', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  btnGrisTxt: { color: '#222', fontWeight: '600' },
  error: { color: '#d32f2f' },
});