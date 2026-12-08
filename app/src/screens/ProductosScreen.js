import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, Switch, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { listarProductos, crearProducto, actualizarProducto } from '../services/api/productos';

const VACIO = { sku: '', nombre: '', descripcion: '', precio: '', aplica_impuesto: true, activo: true };

const dinero = (n) => `L ${Number(n).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Supabase puede devolver el inventario como objeto o como lista de 1 elemento
const stockDe = (p) => (Array.isArray(p.inventario) ? p.inventario[0] : p.inventario) || null;

export default function ProductosScreen() {
  const { usuario } = useAuth();
  const puedeEditar = ['administrador', 'almacen'].includes(usuario.rol);
  const puedeDesactivar = usuario.rol === 'administrador';

  const [productos, setProductos] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState(null);      // null = formulario cerrado
  const [editandoId, setEditandoId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState('');

  const cargar = useCallback(async (texto) => {
    setCargando(true);
    setError('');
    try {
      setProductos(await listarProductos(texto));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  // Busca 300 ms despues de que dejas de escribir
  useEffect(() => {
    const t = setTimeout(() => cargar(buscar), 300);
    return () => clearTimeout(t);
  }, [buscar, cargar]);

  const nuevo = () => { setForm({ ...VACIO }); setEditandoId(null); setErrorForm(''); };
  const editar = (p) => {
    setForm({
      sku: p.sku, nombre: p.nombre, descripcion: p.descripcion || '',
      precio: String(p.precio), aplica_impuesto: p.aplica_impuesto, activo: p.activo,
    });
    setEditandoId(p.id);
    setErrorForm('');
  };
  const cerrar = () => { setForm(null); setEditandoId(null); setErrorForm(''); };
  const cambiar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const guardar = async () => {
    const precio = Number(form.precio);
    if (!form.sku.trim() || !form.nombre.trim()) return setErrorForm('El SKU y el nombre son obligatorios.');
    if (form.precio.trim() === '' || !Number.isFinite(precio) || precio < 0)
      return setErrorForm('El precio debe ser un número mayor o igual a 0.');

    const datos = {
      sku: form.sku, nombre: form.nombre, descripcion: form.descripcion,
      precio, aplica_impuesto: form.aplica_impuesto,
    };
    if (editandoId && puedeDesactivar) datos.activo = form.activo;

    setGuardando(true);
    setErrorForm('');
    try {
      if (editandoId) await actualizarProducto(editandoId, datos);
      else await crearProducto(datos);
      cerrar();
      cargar(buscar);
    } catch (e) {
      setErrorForm(e.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.pantalla}>
      <View style={s.cabecera}>
        <Text style={s.titulo}>Productos</Text>
        {puedeEditar && !form && (
          <Pressable style={s.btn} onPress={nuevo}>
            <Text style={s.btnTxt}>+ Nuevo</Text>
          </Pressable>
        )}
      </View>

      {form && (
        <View style={s.tarjeta}>
          <Text style={s.subtitulo}>{editandoId ? 'Editar producto' : 'Nuevo producto'}</Text>

          <Text style={s.etiqueta}>SKU *</Text>
          <TextInput style={s.input} value={form.sku} onChangeText={(v) => cambiar('sku', v)} autoCapitalize="characters" />

          <Text style={s.etiqueta}>Nombre *</Text>
          <TextInput style={s.input} value={form.nombre} onChangeText={(v) => cambiar('nombre', v)} />

          <Text style={s.etiqueta}>Descripción</Text>
          <TextInput style={s.input} value={form.descripcion} onChangeText={(v) => cambiar('descripcion', v)} />

          <Text style={s.etiqueta}>Precio (L) *</Text>
          <TextInput style={s.input} value={form.precio} onChangeText={(v) => cambiar('precio', v)} keyboardType="decimal-pad" />

          <View style={s.fila}>
            <Text style={s.etiqueta}>Aplica ISV (15%)</Text>
            <Switch value={form.aplica_impuesto} onValueChange={(v) => cambiar('aplica_impuesto', v)} />
          </View>

          {editandoId && puedeDesactivar && (
            <View style={s.fila}>
              <Text style={s.etiqueta}>Activo</Text>
              <Switch value={form.activo} onValueChange={(v) => cambiar('activo', v)} />
            </View>
          )}

          {!!errorForm && <Text style={s.error}>{errorForm}</Text>}

          <View style={s.fila}>
            <Pressable style={[s.btn, guardando && s.btnOff]} onPress={guardar} disabled={guardando}>
              <Text style={s.btnTxt}>{guardando ? 'Guardando...' : 'Guardar'}</Text>
            </Pressable>
            <Pressable style={s.btnGris} onPress={cerrar}>
              <Text style={s.btnGrisTxt}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      )}

      <TextInput
        style={s.input}
        placeholder="Buscar por nombre o SKU"
        value={buscar}
        onChangeText={setBuscar}
      />

      {cargando && <ActivityIndicator style={{ marginVertical: 16 }} />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!cargando && !error && productos.length === 0 && (
        <Text style={s.vacio}>No hay productos que mostrar.</Text>
      )}

      {productos.map((p) => {
        const st = stockDe(p);
        const existencias = st ? st.existencias : 0;
        const agotado = existencias === 0;
        const bajo = !agotado && st && existencias <= st.minimo;
        return (
          <View key={p.id} style={[s.tarjeta, !p.activo && s.inactivo]}>
            <Text style={s.nombre}>{p.nombre}</Text>
            <Text style={s.dato}>SKU: {p.sku}</Text>
            <Text style={s.dato}>Precio: {dinero(p.precio)} {p.aplica_impuesto ? '(+ ISV)' : '(sin ISV)'}</Text>
            <Text style={s.dato}>Existencias: {existencias}</Text>
            <View style={s.fila}>
              {agotado && <Text style={[s.badge, s.rojo]}>AGOTADO</Text>}
              {bajo && <Text style={[s.badge, s.naranja]}>STOCK BAJO</Text>}
              {!p.activo && <Text style={[s.badge, s.gris]}>INACTIVO</Text>}
            </View>
            {puedeEditar && (
              <Pressable style={s.btnGris} onPress={() => editar(p)}>
                <Text style={s.btnGrisTxt}>Editar</Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: 16, gap: 10 },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titulo: { fontSize: 22, fontWeight: '700' },
  subtitulo: { fontSize: 17, fontWeight: '600', marginBottom: 4 },
  tarjeta: { backgroundColor: '#fff', borderRadius: 10, padding: 14, gap: 6, borderWidth: 1, borderColor: '#e2e5ea' },
  inactivo: { opacity: 0.55 },
  etiqueta: { fontSize: 13, color: '#444', marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#cfd4dc', borderRadius: 8, padding: 10, backgroundColor: '#fff' },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  nombre: { fontSize: 16, fontWeight: '600' },
  dato: { fontSize: 14, color: '#333' },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden', color: '#fff' },
  rojo: { backgroundColor: '#d32f2f' },
  naranja: { backgroundColor: '#ef6c00' },
  gris: { backgroundColor: '#757575' },
  btn: { backgroundColor: '#1565c0', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  btnOff: { opacity: 0.6 },
  btnTxt: { color: '#fff', fontWeight: '600' },
  btnGris: { backgroundColor: '#eceff3', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, alignSelf: 'flex-start' },
  btnGrisTxt: { color: '#222', fontWeight: '600' },
  error: { color: '#d32f2f' },
  vacio: { color: '#666', textAlign: 'center', marginTop: 12 },
});