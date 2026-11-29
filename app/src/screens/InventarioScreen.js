import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, Switch, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import {
  listarInventario, registrarEntrada, ajustarInventario, definirMinimo,
} from '../services/api/inventario';

const ACCIONES = {
  entrada: { titulo: 'Registrar entrada', etiqueta: 'Cantidad que ingresa (mayor a 0)' },
  ajuste: { titulo: 'Ajuste manual', etiqueta: 'Cantidad a sumar o restar (use - para restar)' },
  minimo: { titulo: 'Stock mínimo', etiqueta: 'Nuevo mínimo (0 o más)' },
};

export default function InventarioScreen() {
  const { usuario } = useAuth();
  const puedeEditar = ['administrador', 'almacen'].includes(usuario.rol);

  const [filas, setFilas] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [soloBajos, setSoloBajos] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [accion, setAccion] = useState(null);   // { tipo, fila } o null
  const [valor, setValor] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setFilas(await listarInventario());
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const abrir = (tipo, fila) => {
    setAccion({ tipo, fila });
    setValor(tipo === 'minimo' ? String(fila.minimo) : '');
    setErrorForm('');
    setAviso('');
  };
  const cerrar = () => { setAccion(null); setValor(''); setErrorForm(''); };

  const guardar = async () => {
    const n = Number(valor);
    if (valor.trim() === '' || !Number.isInteger(n)) return setErrorForm('Escribe un número entero.');
    if (accion.tipo === 'entrada' && n <= 0) return setErrorForm('La entrada debe ser mayor a 0.');
    if (accion.tipo === 'ajuste' && n === 0) return setErrorForm('El ajuste no puede ser 0.');
    if (accion.tipo === 'minimo' && n < 0) return setErrorForm('El mínimo no puede ser negativo.');

    const id = accion.fila.producto_id;
    setGuardando(true);
    setErrorForm('');
    try {
      if (accion.tipo === 'entrada') await registrarEntrada(id, n);
      else if (accion.tipo === 'ajuste') await ajustarInventario(id, n);
      else await definirMinimo(id, n);
      setAviso(`Listo: ${accion.fila.productos?.nombre} actualizado.`);
      cerrar();
      cargar();
    } catch (e) {
      setErrorForm(e.message);
    } finally {
      setGuardando(false);
    }
  };

  const texto = buscar.trim().toLowerCase();
  const visibles = filas.filter((f) => {
    const p = f.productos || {};
    const coincide = !texto
      || (p.nombre || '').toLowerCase().includes(texto)
      || (p.sku || '').toLowerCase().includes(texto);
    const bajo = f.existencias <= f.minimo;
    return coincide && (!soloBajos || bajo);
  });

  return (
    <ScrollView contentContainerStyle={s.pantalla}>
      <Text style={s.titulo}>Inventario</Text>

      {!!aviso && <Text style={s.ok}>{aviso}</Text>}

      {accion && (
        <View style={s.tarjeta}>
          <Text style={s.subtitulo}>{ACCIONES[accion.tipo].titulo}</Text>
          <Text style={s.dato}>
            {accion.fila.productos?.nombre} ({accion.fila.productos?.sku}) · existencias {accion.fila.existencias} · mínimo {accion.fila.minimo}
          </Text>
          <Text style={s.etiqueta}>{ACCIONES[accion.tipo].etiqueta}</Text>
          <TextInput
            style={s.input}
            value={valor}
            onChangeText={setValor}
            keyboardType="numbers-and-punctuation"
          />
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
      <View style={s.fila}>
        <Text style={s.etiqueta}>Solo productos bajo el mínimo</Text>
        <Switch value={soloBajos} onValueChange={setSoloBajos} />
      </View>

      {cargando && <ActivityIndicator style={{ marginVertical: 16 }} />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!cargando && !error && visibles.length === 0 && (
        <Text style={s.vacio}>No hay productos que mostrar.</Text>
      )}

      {visibles.map((f) => {
        const agotado = f.existencias === 0;
        const bajo = !agotado && f.existencias <= f.minimo;
        return (
          <View key={f.producto_id} style={[s.tarjeta, (agotado || bajo) && s.alerta]}>
            <Text style={s.nombre}>{f.productos?.nombre}</Text>
            <Text style={s.dato}>SKU: {f.productos?.sku}</Text>
            <Text style={s.dato}>Existencias: {f.existencias}   ·   Mínimo: {f.minimo}</Text>
            <View style={s.fila}>
              {agotado && <Text style={[s.badge, s.rojo]}>AGOTADO</Text>}
              {bajo && <Text style={[s.badge, s.naranja]}>BAJO EL MÍNIMO</Text>}
            </View>
            {puedeEditar && (
              <View style={s.fila}>
                <Pressable style={s.btn} onPress={() => abrir('entrada', f)}>
                  <Text style={s.btnTxt}>Entrada</Text>
                </Pressable>
                <Pressable style={s.btnGris} onPress={() => abrir('ajuste', f)}>
                  <Text style={s.btnGrisTxt}>Ajustar</Text>
                </Pressable>
                <Pressable style={s.btnGris} onPress={() => abrir('minimo', f)}>
                  <Text style={s.btnGrisTxt}>Mínimo</Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pantalla: { padding: 16, gap: 10 },
  titulo: { fontSize: 22, fontWeight: '700' },
  subtitulo: { fontSize: 17, fontWeight: '600' },
  tarjeta: { backgroundColor: '#fff', borderRadius: 10, padding: 14, gap: 6, borderWidth: 1, borderColor: '#e2e5ea' },
  alerta: { borderColor: '#ef6c00', borderWidth: 2, backgroundColor: '#fff8f0' },
  etiqueta: { fontSize: 13, color: '#444' },
  input: { borderWidth: 1, borderColor: '#cfd4dc', borderRadius: 8, padding: 10, backgroundColor: '#fff' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  nombre: { fontSize: 16, fontWeight: '600' },
  dato: { fontSize: 14, color: '#333' },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden', color: '#fff' },
  rojo: { backgroundColor: '#d32f2f' },
  naranja: { backgroundColor: '#ef6c00' },
  btn: { backgroundColor: '#1565c0', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8 },
  btnOff: { opacity: 0.6 },
  btnTxt: { color: '#fff', fontWeight: '600' },
  btnGris: { backgroundColor: '#eceff3', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8 },
  btnGrisTxt: { color: '#222', fontWeight: '600' },
  error: { color: '#d32f2f' },
  ok: { color: '#2e7d32', fontWeight: '600' },
  vacio: { color: '#666', textAlign: 'center', marginTop: 12 },
});