import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, Switch, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { listarProductos, crearProducto, actualizarProducto } from '../services/api/productos';
import { colores, espacio, radio, tipo } from '../theme';
import CabeceraPantalla from '../components/CabeceraPantalla';
import Boton from '../components/Boton';
import Tarjeta from '../components/Tarjeta';
import Campo from '../components/Campo';
import Insignia from '../components/Insignia';
import Aviso from '../components/Aviso';
import EstadoVacio from '../components/EstadoVacio';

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

  const interruptor = { false: colores.bordeFuerte, true: colores.primario };

  return (
    <ScrollView contentContainerStyle={s.pantalla}>
      <CabeceraPantalla rotulo="Catálogo" titulo="Productos" subtitulo="Precios, impuestos y existencias">
        {puedeEditar && !form && (
          <Boton titulo="+ Nuevo" onPress={nuevo} />
        )}
      </CabeceraPantalla>

      {form && (
        <Tarjeta acento={colores.primario} estilo={s.formulario}>
          <Text style={s.subtitulo}>{editandoId ? 'Editar producto' : 'Nuevo producto'}</Text>

          <View style={s.dosColumnas}>
            <View style={s.campo}>
              <Text style={s.etiqueta}>SKU *</Text>
              <Campo value={form.sku} onChangeText={(v) => cambiar('sku', v)} autoCapitalize="characters" />
            </View>
            <View style={s.campo}>
              <Text style={s.etiqueta}>Nombre *</Text>
              <Campo value={form.nombre} onChangeText={(v) => cambiar('nombre', v)} />
            </View>
          </View>

          <View style={s.dosColumnas}>
            <View style={s.campo}>
              <Text style={s.etiqueta}>Descripción</Text>
              <Campo value={form.descripcion} onChangeText={(v) => cambiar('descripcion', v)} />
            </View>
            <View style={s.campo}>
              <Text style={s.etiqueta}>Precio (L) *</Text>
              <Campo value={form.precio} onChangeText={(v) => cambiar('precio', v)} keyboardType="decimal-pad" />
            </View>
          </View>

          <View style={[s.fila, s.interruptor]}>
            <Text style={s.etiqueta}>Aplica ISV (15%)</Text>
            <Switch value={form.aplica_impuesto} onValueChange={(v) => cambiar('aplica_impuesto', v)} trackColor={interruptor} />
          </View>

          {editandoId && puedeDesactivar && (
            <View style={[s.fila, s.interruptor]}>
              <Text style={s.etiqueta}>Activo</Text>
              <Switch value={form.activo} onValueChange={(v) => cambiar('activo', v)} trackColor={interruptor} />
            </View>
          )}

          {!!errorForm && <Aviso tono="peligro">{errorForm}</Aviso>}

          <View style={s.botones}>
            <Boton
              titulo={guardando ? 'Guardando...' : 'Guardar'}
              onPress={guardar}
              disabled={guardando}
              cargando={guardando}
            />
            <Boton titulo="Cancelar" variante="secundario" onPress={cerrar} />
          </View>
        </Tarjeta>
      )}

      <Campo
        placeholder="Buscar por nombre o SKU"
        value={buscar}
        onChangeText={setBuscar}
      />

      {cargando && <ActivityIndicator color={colores.primario} style={{ marginVertical: 16 }} />}
      {!!error && <Aviso tono="peligro">{error}</Aviso>}
      {!cargando && !error && productos.length === 0 && (
        <EstadoVacio>No hay productos que mostrar.</EstadoVacio>
      )}

      <View style={s.rejilla}>
        {productos.map((p) => {
          const st = stockDe(p);
          const existencias = st ? st.existencias : 0;
          const agotado = existencias === 0;
          const bajo = !agotado && st && existencias <= st.minimo;
          // Solo visual: largo de la barrita de existencias
          const nivel = st && st.minimo > 0 ? Math.min(1, existencias / (st.minimo * 3)) : (existencias > 0 ? 1 : 0);
          const colorNivel = agotado ? colores.peligro : bajo ? colores.advertencia : colores.exito;
          return (
            <Tarjeta key={p.id} estilo={[s.tarjeta, !p.activo && s.inactivo]}>
              <View style={s.filaArriba}>
                <Text style={s.nombre}>{p.nombre}</Text>
                <Text style={s.sku}>SKU: {p.sku}</Text>
              </View>
              <Text style={s.dato}>Precio: {dinero(p.precio)} {p.aplica_impuesto ? '(+ ISV)' : '(sin ISV)'}</Text>

              <View style={s.stock}>
                <Text style={s.dato}>Existencias: {existencias}</Text>
                <View style={s.pista}>
                  <View style={[s.nivel, { width: `${Math.max(4, nivel * 100)}%`, backgroundColor: colorNivel }]} />
                </View>
              </View>

              <View style={s.filaPie}>
                <View style={s.insignias}>
                  {agotado && <Insignia tono="peligro">AGOTADO</Insignia>}
                  {bajo && <Insignia tono="advertencia">STOCK BAJO</Insignia>}
                  {!p.activo && <Insignia tono="neutro">INACTIVO</Insignia>}
                </View>
                {puedeEditar && (
                  <Boton titulo="Editar" variante="secundario" tamano="sm" onPress={() => editar(p)} />
                )}
              </View>
            </Tarjeta>
          );
        })}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: espacio.xl, paddingBottom: 40, gap: espacio.md },
  subtitulo: tipo.subtitulo,
  formulario: { gap: espacio.md },
  dosColumnas: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.md },
  campo: { gap: 6, flexGrow: 1, flexBasis: 220 },
  etiqueta: tipo.etiqueta,
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacio.sm, flexWrap: 'wrap' },
  interruptor: {
    backgroundColor: colores.superficieAlterna, borderRadius: radio.sm, padding: espacio.md,
    borderWidth: 1, borderColor: colores.borde,
  },
  botones: { flexDirection: 'row', gap: espacio.sm, flexWrap: 'wrap' },

  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.md },
  tarjeta: { flexGrow: 1, flexBasis: 300 },
  inactivo: { opacity: 0.6 },
  filaArriba: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: espacio.sm },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto, flexShrink: 1 },
  sku: {
    alignSelf: 'flex-start', fontSize: 12, fontWeight: '700', color: colores.neutroTexto, letterSpacing: 0.4,
    backgroundColor: colores.neutroSuave, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden',
  },
  dato: { fontSize: 14, color: colores.textoSecundario },
  stock: { gap: 6 },
  pista: { height: 6, borderRadius: 3, backgroundColor: colores.neutroSuave, overflow: 'hidden' },
  nivel: { height: 6, borderRadius: 3 },
  filaPie: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacio.sm, flexWrap: 'wrap', marginTop: 2 },
  insignias: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flexShrink: 1 },
});
