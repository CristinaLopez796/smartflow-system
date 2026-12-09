import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import {
  listarUsuarios, crearUsuario, editarUsuario, cambiarEstadoUsuario,
} from '../services/api/usuarios';
import { colores, espacio, radio, tipo } from '../theme';
import CabeceraPantalla from '../components/CabeceraPantalla';
import Boton from '../components/Boton';
import Tarjeta from '../components/Tarjeta';
import Campo from '../components/Campo';
import Insignia from '../components/Insignia';
import Aviso from '../components/Aviso';
import Chip from '../components/Chip';
import EstadoVacio from '../components/EstadoVacio';

// Color del avatar según el rol (solo visual)
const COLOR_ROL = {
  administrador: colores.tinta, vendedor: colores.primario, almacen: '#C2410C', facturacion: colores.morado,
};

const ROLES = ['administrador', 'vendedor', 'almacen', 'facturacion'];
const VACIO = { nombre_completo: '', email: '', password: '', rol: 'vendedor' };

export default function UsuariosScreen() {
  const [usuarios, setUsuarios] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);        // null = cerrado
  const [editandoId, setEditandoId] = useState(null);
  const [confirmarId, setConfirmarId] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async (texto) => {
    setCargando(true);
    setError('');
    try {
      const datos = await listarUsuarios(texto);
      setUsuarios(Array.isArray(datos) ? datos : datos.items || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => cargar(buscar), 300);
    return () => clearTimeout(t);
  }, [buscar, cargar]);

  const abrirNuevo = () => { setEditandoId(null); setForm({ ...VACIO }); setError(''); };
  const abrirEditar = (u) => {
    setEditandoId(u.id);
    setForm({ nombre_completo: u.nombre_completo, email: u.email, password: '', rol: u.rol });
    setError('');
  };

  const guardar = async () => {
    setError('');
    if (!form.nombre_completo.trim()) return setError('El nombre es obligatorio');
    if (!editandoId && (!form.email.trim() || form.password.length < 8)) {
      return setError('Correo obligatorio y contraseña de mínimo 8 caracteres');
    }
    setGuardando(true);
    try {
      if (editandoId) {
        await editarUsuario(editandoId, { nombre_completo: form.nombre_completo.trim(), rol: form.rol });
      } else {
        await crearUsuario({
          nombre_completo: form.nombre_completo.trim(),
          email: form.email.trim(),
          password: form.password,
          rol: form.rol,
        });
      }
      setForm(null);
      cargar(buscar);
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (u) => {
    setError('');
    try {
      await cambiarEstadoUsuario(u.id, !u.activo);
      setConfirmarId(null);
      cargar(buscar);
    } catch (e) {
      setError(e.message);
    }
  };

  // Ayudante visual: el tercer argumento es solo el estilo del botón
  const boton = (texto, onPress, variante = 'primario') => (
    <Boton titulo={texto} onPress={onPress} variante={variante} tamano="sm" />
  );

  const iniciales = (nombre) => String(nombre || '?')
    .split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={s.pantalla}>
      <CabeceraPantalla rotulo="Administración" titulo="Usuarios" subtitulo="Cuentas del equipo y sus roles" />

      {error ? <Aviso tono="peligro">{error}</Aviso> : null}

      {form ? (
        <Tarjeta acento={colores.primario} estilo={s.formulario}>
          <Text style={s.subtitulo}>{editandoId ? 'Editar usuario' : 'Nuevo usuario'}</Text>
          <Campo placeholder="Nombre completo" value={form.nombre_completo}
            onChangeText={(v) => setForm({ ...form, nombre_completo: v })} />
          {!editandoId && (
            <>
              <Campo placeholder="Correo" autoCapitalize="none" keyboardType="email-address"
                value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
              <Campo placeholder="Contraseña (mínimo 8)" secureTextEntry
                value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} />
            </>
          )}
          <Text style={s.etiqueta}>Rol</Text>
          <View style={s.fila}>
            {ROLES.map((r) => (
              <Chip key={r} texto={r} capitalizar={false} activo={form.rol === r} onPress={() => setForm({ ...form, rol: r })} />
            ))}
          </View>
          <View style={[s.fila, { marginTop: espacio.xs }]}>
            <Boton titulo={guardando ? 'Guardando…' : 'Guardar'} onPress={guardar} cargando={guardando} />
            <Boton titulo="Cancelar" variante="secundario" onPress={() => setForm(null)} />
          </View>
        </Tarjeta>
      ) : (
        <View style={s.barra}>
          <View style={{ flexGrow: 1, flexBasis: 220 }}>
            <Campo placeholder="Buscar por nombre o correo"
              value={buscar} onChangeText={setBuscar} />
          </View>
          <Boton titulo="+ Nuevo usuario" onPress={abrirNuevo} />
        </View>
      )}

      {cargando ? <ActivityIndicator color={colores.primario} style={{ marginTop: 16 }} /> : null}

      <View style={s.rejilla}>
        {usuarios.map((u) => (
          <Tarjeta key={u.id} estilo={[s.tarjeta, !u.activo && s.inactivo]}>
            <View style={s.filaArriba}>
              <View style={[s.avatar, { backgroundColor: u.activo ? (COLOR_ROL[u.rol] || colores.neutro) : colores.neutro }]}>
                <Text style={s.avatarTexto}>{iniciales(u.nombre_completo)}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.nombre}>{u.nombre_completo}</Text>
                <Text style={s.dato}>{u.email}</Text>
              </View>
            </View>
            <View style={s.fila}>
              <Text style={s.rol}>Rol: {u.rol}</Text>
              <Insignia estado={u.activo ? 'activo' : 'inactivo'}>{u.activo ? 'Activo' : 'Inactivo'}</Insignia>
            </View>
            <View style={s.fila}>
              {boton('Editar', () => abrirEditar(u), 'secundario')}
              {confirmarId === u.id ? (
                <>
                  {boton(u.activo ? '¿Sí, desactivar?' : '¿Sí, activar?', () => cambiarEstado(u), u.activo ? 'peligro' : 'exito')}
                  {boton('No', () => setConfirmarId(null), 'secundario')}
                </>
              ) : (
                boton(u.activo ? 'Desactivar' : 'Activar', () => setConfirmarId(u.id), u.activo ? 'peligroSuave' : 'exito')
              )}
            </View>
          </Tarjeta>
        ))}
      </View>

      {!cargando && usuarios.length === 0 ? <EstadoVacio>No hay usuarios.</EstadoVacio> : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: espacio.xl, paddingBottom: 40, gap: espacio.md },
  subtitulo: tipo.subtitulo,
  etiqueta: { ...tipo.etiqueta, marginTop: espacio.xs },
  formulario: { gap: espacio.md, maxWidth: 640, width: '100%' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, flexWrap: 'wrap' },
  barra: { flexDirection: 'row', alignItems: 'center', gap: espacio.md, flexWrap: 'wrap' },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.md },
  tarjeta: { flexGrow: 1, flexBasis: 300, gap: espacio.md },
  inactivo: { opacity: 0.7, backgroundColor: colores.superficieAlterna },
  filaArriba: { flexDirection: 'row', alignItems: 'center', gap: espacio.md },
  avatar: { width: 44, height: 44, borderRadius: radio.md, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { color: colores.textoInverso, fontWeight: '800', fontSize: 15 },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto },
  dato: { fontSize: 14, color: colores.textoSecundario },
  rol: {
    fontSize: 12, fontWeight: '700', color: colores.neutroTexto,
    backgroundColor: colores.neutroSuave, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radio.pill, overflow: 'hidden',
  },
});
