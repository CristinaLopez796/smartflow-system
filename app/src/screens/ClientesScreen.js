import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, Switch, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { listarClientes, crearCliente, actualizarCliente } from '../services/api/clientes';

const VACIO = { nombre: '', identificacion: '', email: '', telefono: '', direccion: '', activo: true };

const CAMPOS = [
  ['nombre', 'Nombre *'],
  ['identificacion', 'Identificación'],
  ['email', 'Correo'],
  ['telefono', 'Teléfono'],
  ['direccion', 'Dirección'],
];

export default function ClientesScreen() {
  const { usuario } = useAuth();
  const puedeEditar = ['administrador', 'vendedor'].includes(usuario.rol);

  const [clientes, setClientes] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null); // null = se ve la lista; objeto = se ve el formulario
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setClientes(await listarClientes(buscar.trim()));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [buscar]);

  // Recarga la lista al escribir en el buscador (con una pequeña espera)
  useEffect(() => {
    const espera = setTimeout(cargar, 300);
    return () => clearTimeout(espera);
  }, [cargar]);

  function abrirNuevo() {
    setError('');
    setForm({ ...VACIO });
  }

  function abrirEdicion(c) {
    setError('');
    setForm({
      id: c.id,
      nombre: c.nombre,
      identificacion: c.identificacion || '',
      email: c.email || '',
      telefono: c.telefono || '',
      direccion: c.direccion || '',
      activo: c.activo,
    });
  }

  async function guardar() {
    if (!form.nombre.trim()) {
      setError('El nombre es obligatorio.');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      const { id, ...datos } = form;
      if (id) await actualizarCliente(id, datos);
      else await crearCliente(datos);
      setForm(null);
      await cargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  }

  // ---------- Vista de formulario ----------
  if (form) {
    return (
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Text style={estilos.titulo}>{form.id ? 'Editar cliente' : 'Nuevo cliente'}</Text>

        {CAMPOS.map(([campo, etiqueta]) => (
          <View key={campo} style={estilos.campo}>
            <Text style={estilos.etiqueta}>{etiqueta}</Text>
            <TextInput
              style={estilos.input}
              value={form[campo]}
              onChangeText={(t) => setForm({ ...form, [campo]: t })}
              autoCapitalize={campo === 'email' ? 'none' : 'sentences'}
              keyboardType={campo === 'telefono' ? 'phone-pad' : campo === 'email' ? 'email-address' : 'default'}
            />
          </View>
        ))}

        {form.id && (
          <View style={estilos.fila}>
            <Text style={estilos.etiqueta}>Cliente activo</Text>
            <Switch value={form.activo} onValueChange={(v) => setForm({ ...form, activo: v })} />
          </View>
        )}

        {error ? <Text style={estilos.error}>{error}</Text> : null}

        <Pressable style={estilos.botonPrimario} onPress={guardar} disabled={guardando}>
          <Text style={estilos.botonTexto}>{guardando ? 'Guardando...' : 'Guardar'}</Text>
        </Pressable>
        <Pressable style={estilos.botonSecundario} onPress={() => setForm(null)}>
          <Text style={estilos.botonSecundarioTexto}>Cancelar</Text>
        </Pressable>
      </ScrollView>
    );
  }

  // ---------- Vista de lista ----------
  return (
    <View style={{ flex: 1 }}>
      <View style={estilos.encabezado}>
        <Text style={estilos.titulo}>Clientes</Text>
        {puedeEditar && (
          <Pressable style={estilos.botonNuevo} onPress={abrirNuevo}>
            <Text style={estilos.botonTexto}>+ Nuevo</Text>
          </Pressable>
        )}
      </View>

      <TextInput
        style={[estilos.input, { marginHorizontal: 16 }]}
        placeholder="Buscar por nombre..."
        value={buscar}
        onChangeText={setBuscar}
      />

      {error ? <Text style={[estilos.error, { margin: 16 }]}>{error}</Text> : null}
      {cargando && <ActivityIndicator style={{ margin: 16 }} />}

      <ScrollView contentContainerStyle={estilos.contenido}>
        {!cargando && !error && clientes.length === 0 && (
          <Text style={estilos.vacio}>No hay clientes para mostrar.</Text>
        )}

        {clientes.map((c) => (
          <Pressable
            key={c.id}
            style={estilos.tarjeta}
            onPress={() => puedeEditar && abrirEdicion(c)}
          >
            <View style={estilos.fila}>
              <Text style={estilos.nombre}>{c.nombre}</Text>
              <Text style={[estilos.estado, c.activo ? estilos.activo : estilos.inactivo]}>
                {c.activo ? 'Activo' : 'Inactivo'}
              </Text>
            </View>
            {c.identificacion ? <Text style={estilos.dato}>ID: {c.identificacion}</Text> : null}
            {c.telefono ? <Text style={estilos.dato}>Tel: {c.telefono}</Text> : null}
            {c.email ? <Text style={estilos.dato}>{c.email}</Text> : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  titulo: { fontSize: 20, fontWeight: 'bold', color: '#1e3a8a' },
  campo: { gap: 4 },
  etiqueta: { fontSize: 14, color: '#334155', fontWeight: '600' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 12, fontSize: 16 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tarjeta: { backgroundColor: '#fff', borderRadius: 10, padding: 14, gap: 4 },
  nombre: { fontSize: 16, fontWeight: 'bold', color: '#0f172a', flexShrink: 1 },
  dato: { fontSize: 14, color: '#475569' },
  estado: { fontSize: 12, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  activo: { backgroundColor: '#dcfce7', color: '#166534' },
  inactivo: { backgroundColor: '#fee2e2', color: '#991b1b' },
  vacio: { textAlign: 'center', color: '#64748b', marginTop: 24 },
  error: { color: '#b91c1c', fontSize: 14 },
  botonNuevo: { backgroundColor: '#1e3a8a', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
  botonPrimario: { backgroundColor: '#1e3a8a', borderRadius: 8, padding: 14, alignItems: 'center' },
  botonTexto: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  botonSecundario: { borderWidth: 1, borderColor: '#1e3a8a', borderRadius: 8, padding: 14, alignItems: 'center' },
  botonSecundarioTexto: { color: '#1e3a8a', fontSize: 16, fontWeight: 'bold' },
});