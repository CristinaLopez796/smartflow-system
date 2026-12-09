import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import {
  listarUsuarios, crearUsuario, editarUsuario, cambiarEstadoUsuario,
} from '../services/api/usuarios';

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

  const boton = (texto, onPress, color = '#2563eb') => (
    <TouchableOpacity onPress={onPress} style={{ backgroundColor: color, padding: 10, borderRadius: 6, marginRight: 8, marginTop: 6 }}>
      <Text style={{ color: '#fff', fontWeight: '600' }}>{texto}</Text>
    </TouchableOpacity>
  );

  const campo = { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, padding: 10, marginTop: 8, backgroundColor: '#fff' };

  return (
    <ScrollView style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>Usuarios</Text>

      {error ? <Text style={{ color: '#b91c1c', marginTop: 8 }}>{error}</Text> : null}

      {form ? (
        <View style={{ marginTop: 12, padding: 12, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8 }}>
          <Text style={{ fontWeight: '700' }}>{editandoId ? 'Editar usuario' : 'Nuevo usuario'}</Text>
          <TextInput style={campo} placeholder="Nombre completo" value={form.nombre_completo}
            onChangeText={(v) => setForm({ ...form, nombre_completo: v })} />
          {!editandoId && (
            <>
              <TextInput style={campo} placeholder="Correo" autoCapitalize="none" keyboardType="email-address"
                value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
              <TextInput style={campo} placeholder="Contraseña (mínimo 8)" secureTextEntry
                value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} />
            </>
          )}
          <Text style={{ marginTop: 10, fontWeight: '600' }}>Rol</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {ROLES.map((r) => (
              <TouchableOpacity key={r} onPress={() => setForm({ ...form, rol: r })}
                style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, marginRight: 8, marginTop: 6,
                  backgroundColor: form.rol === r ? '#2563eb' : '#e2e8f0' }}>
                <Text style={{ color: form.rol === r ? '#fff' : '#0f172a' }}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: 'row' }}>
            {boton(guardando ? 'Guardando…' : 'Guardar', guardar)}
            {boton('Cancelar', () => setForm(null), '#64748b')}
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <TextInput style={[campo, { flex: 1, marginTop: 0 }]} placeholder="Buscar por nombre o correo"
            value={buscar} onChangeText={setBuscar} />
          {boton('+ Nuevo usuario', abrirNuevo)}
        </View>
      )}

      {cargando ? <ActivityIndicator style={{ marginTop: 16 }} /> : null}

      {usuarios.map((u) => (
        <View key={u.id} style={{ marginTop: 10, padding: 12, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8,
          opacity: u.activo ? 1 : 0.6 }}>
          <Text style={{ fontWeight: '700' }}>{u.nombre_completo}</Text>
          <Text>{u.email}</Text>
          <Text>
            Rol: {u.rol} · <Text style={{ color: u.activo ? '#15803d' : '#b91c1c' }}>{u.activo ? 'Activo' : 'Inactivo'}</Text>
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {boton('Editar', () => abrirEditar(u), '#475569')}
            {confirmarId === u.id ? (
              <>
                {boton(u.activo ? '¿Sí, desactivar?' : '¿Sí, activar?', () => cambiarEstado(u), '#b91c1c')}
                {boton('No', () => setConfirmarId(null), '#64748b')}
              </>
            ) : (
              boton(u.activo ? 'Desactivar' : 'Activar', () => setConfirmarId(u.id), u.activo ? '#dc2626' : '#16a34a')
            )}
          </View>
        </View>
      ))}

      {!cargando && usuarios.length === 0 ? <Text style={{ marginTop: 16 }}>No hay usuarios.</Text> : null}
    </ScrollView>
  );
}