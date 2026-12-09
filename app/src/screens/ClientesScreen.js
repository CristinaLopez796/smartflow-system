import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, Switch, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { listarClientes, crearCliente, actualizarCliente } from '../services/api/clientes';
import { colores, espacio, radio, tipo } from '../theme';
import CabeceraPantalla from '../components/CabeceraPantalla';
import Boton from '../components/Boton';
import Tarjeta from '../components/Tarjeta';
import Campo from '../components/Campo';
import Insignia from '../components/Insignia';
import Aviso from '../components/Aviso';
import EstadoVacio from '../components/EstadoVacio';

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
        <CabeceraPantalla rotulo="Clientes" titulo={form.id ? 'Editar cliente' : 'Nuevo cliente'} />

        <Tarjeta estilo={estilos.formulario}>
          {CAMPOS.map(([campo, etiqueta]) => (
            <View key={campo} style={estilos.campo}>
              <Text style={estilos.etiqueta}>{etiqueta}</Text>
              <Campo
                value={form[campo]}
                onChangeText={(t) => setForm({ ...form, [campo]: t })}
                autoCapitalize={campo === 'email' ? 'none' : 'sentences'}
                keyboardType={campo === 'telefono' ? 'phone-pad' : campo === 'email' ? 'email-address' : 'default'}
              />
            </View>
          ))}

          {form.id && (
            <View style={[estilos.fila, estilos.interruptor]}>
              <Text style={estilos.etiqueta}>Cliente activo</Text>
              <Switch
                value={form.activo}
                onValueChange={(v) => setForm({ ...form, activo: v })}
                trackColor={{ false: colores.bordeFuerte, true: colores.primario }}
              />
            </View>
          )}

          {error ? <Aviso tono="peligro">{error}</Aviso> : null}

          <View style={estilos.botones}>
            <Boton
              titulo={guardando ? 'Guardando...' : 'Guardar'}
              tamano="lg"
              bloque
              onPress={guardar}
              disabled={guardando}
              cargando={guardando}
            />
            <Boton titulo="Cancelar" variante="secundario" tamano="lg" bloque onPress={() => setForm(null)} />
          </View>
        </Tarjeta>
      </ScrollView>
    );
  }

  // ---------- Vista de lista ----------
  return (
    <View style={{ flex: 1 }}>
      <View style={estilos.encabezado}>
        <CabeceraPantalla rotulo="Comercial" titulo="Clientes" subtitulo="Tu cartera de clientes">
          {puedeEditar && (
            <Boton titulo="+ Nuevo" onPress={abrirNuevo} />
          )}
        </CabeceraPantalla>

        <Campo
          placeholder="Buscar por nombre..."
          value={buscar}
          onChangeText={setBuscar}
        />

        {error ? <Aviso tono="peligro">{error}</Aviso> : null}
        {cargando && <ActivityIndicator color={colores.primario} style={{ marginTop: 4 }} />}
      </View>

      <ScrollView contentContainerStyle={[estilos.contenido, estilos.rejilla]}>
        {!cargando && !error && clientes.length === 0 && (
          <View style={{ flexBasis: '100%' }}>
            <EstadoVacio>No hay clientes para mostrar.</EstadoVacio>
          </View>
        )}

        {clientes.map((c) => (
          <Tarjeta
            key={c.id}
            estilo={[estilos.tarjeta, !c.activo && estilos.tarjetaInactiva]}
            onPress={() => puedeEditar && abrirEdicion(c)}
          >
            <View style={estilos.fila}>
              <View style={estilos.filaIzq}>
                <View style={[estilos.avatar, !c.activo && estilos.avatarInactivo]}>
                  <Text style={estilos.avatarTexto}>{(c.nombre || '?')[0]}</Text>
                </View>
                <Text style={estilos.nombre}>{c.nombre}</Text>
              </View>
              <Insignia estado={c.activo ? 'activo' : 'inactivo'}>
                {c.activo ? 'Activo' : 'Inactivo'}
              </Insignia>
            </View>
            <View style={estilos.datos}>
              {c.identificacion ? <Text style={estilos.dato}>ID: {c.identificacion}</Text> : null}
              {c.telefono ? <Text style={estilos.dato}>Tel: {c.telefono}</Text> : null}
              {c.email ? <Text style={estilos.dato}>{c.email}</Text> : null}
            </View>
          </Tarjeta>
        ))}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: espacio.xl, paddingBottom: 40, gap: espacio.md },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: espacio.xs },
  encabezado: { paddingHorizontal: espacio.xl, paddingTop: espacio.xl, paddingBottom: espacio.sm, gap: espacio.md },
  formulario: { gap: espacio.md, maxWidth: 640, width: '100%' },
  campo: { gap: 6 },
  etiqueta: tipo.etiqueta,
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.sm },
  filaIzq: { flexDirection: 'row', alignItems: 'center', gap: espacio.md, flexShrink: 1 },
  interruptor: {
    backgroundColor: colores.superficieAlterna, borderRadius: radio.sm, padding: espacio.md,
    borderWidth: 1, borderColor: colores.borde,
  },
  botones: { gap: espacio.sm, marginTop: espacio.xs },
  tarjeta: { flexGrow: 1, flexBasis: 300 },
  tarjetaInactiva: { backgroundColor: colores.superficieAlterna },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colores.primarioSuave,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInactivo: { backgroundColor: colores.neutroSuave },
  avatarTexto: { color: colores.primario, fontWeight: '800', fontSize: 16 },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto, flexShrink: 1 },
  datos: { gap: 3, paddingLeft: 52 },
  dato: { fontSize: 14, color: colores.textoSecundario },
});
