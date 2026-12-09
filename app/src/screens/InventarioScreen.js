import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, Switch, ActivityIndicator, StyleSheet,
} from 'react-native';
import { colores, espacio, radio, tipo } from '../theme';
import CabeceraPantalla from '../components/CabeceraPantalla';
import Boton from '../components/Boton';
import Tarjeta from '../components/Tarjeta';
import Campo from '../components/Campo';
import Insignia from '../components/Insignia';
import Aviso from '../components/Aviso';
import EstadoVacio from '../components/EstadoVacio';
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
      <CabeceraPantalla rotulo="Almacén" titulo="Inventario" subtitulo="Existencias y mínimos por producto" />

      {!!aviso && <Aviso tono="exito">{aviso}</Aviso>}

      {accion && (
        <Tarjeta acento={colores.primario}>
          <Text style={s.subtitulo}>{ACCIONES[accion.tipo].titulo}</Text>
          <Text style={s.dato}>
            {accion.fila.productos?.nombre} ({accion.fila.productos?.sku}) · existencias {accion.fila.existencias} · mínimo {accion.fila.minimo}
          </Text>
          <View style={s.campo}>
            <Text style={s.etiqueta}>{ACCIONES[accion.tipo].etiqueta}</Text>
            <Campo
              style={s.campoNumero}
              value={valor}
              onChangeText={setValor}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          {!!errorForm && <Aviso tono="peligro">{errorForm}</Aviso>}
          <View style={s.fila}>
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

      <View style={s.barraFiltros}>
        <View style={{ flexGrow: 1, flexBasis: 240 }}>
          <Campo
            placeholder="Buscar por nombre o SKU"
            value={buscar}
            onChangeText={setBuscar}
          />
        </View>
        <View style={[s.fila, s.interruptor]}>
          <Text style={s.etiqueta}>Solo productos bajo el mínimo</Text>
          <Switch
            value={soloBajos}
            onValueChange={setSoloBajos}
            trackColor={{ false: colores.bordeFuerte, true: colores.advertencia }}
          />
        </View>
      </View>

      {cargando && <ActivityIndicator color={colores.primario} style={{ marginVertical: 16 }} />}
      {!!error && <Aviso tono="peligro">{error}</Aviso>}
      {!cargando && !error && visibles.length === 0 && (
        <EstadoVacio>No hay productos que mostrar.</EstadoVacio>
      )}

      <View style={s.rejilla}>
        {visibles.map((f) => {
          const agotado = f.existencias === 0;
          const bajo = !agotado && f.existencias <= f.minimo;
          const tono = agotado ? colores.peligro : bajo ? colores.advertencia : colores.exito;
          return (
            <Tarjeta
              key={f.producto_id}
              acento={tono}
              estilo={[s.tarjeta, agotado && s.tarjetaAgotada, bajo && s.tarjetaBaja]}
            >
              <View style={s.filaArriba}>
                <View style={{ flexShrink: 1, gap: 4 }}>
                  <Text style={s.nombre}>{f.productos?.nombre}</Text>
                  <Text style={s.sku}>SKU: {f.productos?.sku}</Text>
                </View>
                <View style={s.cifra}>
                  <Text style={[s.cifraNumero, { color: tono }]}>{f.existencias}</Text>
                </View>
              </View>
              <Text style={s.dato}>Existencias: {f.existencias}   ·   Mínimo: {f.minimo}</Text>
              <View style={s.fila}>
                {agotado && <Insignia tono="peligro">AGOTADO</Insignia>}
                {bajo && <Insignia tono="advertencia">BAJO EL MÍNIMO</Insignia>}
              </View>
              {puedeEditar && (
                <View style={s.fila}>
                  <Boton titulo="Entrada" tamano="sm" onPress={() => abrir('entrada', f)} />
                  <Boton titulo="Ajustar" variante="secundario" tamano="sm" onPress={() => abrir('ajuste', f)} />
                  <Boton titulo="Mínimo" variante="secundario" tamano="sm" onPress={() => abrir('minimo', f)} />
                </View>
              )}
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
  campo: { gap: 6 },
  campoNumero: { maxWidth: 220 },
  etiqueta: tipo.etiqueta,
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, flexWrap: 'wrap' },
  barraFiltros: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.md, alignItems: 'stretch' },
  interruptor: {
    justifyContent: 'space-between', backgroundColor: colores.superficie, borderRadius: radio.sm,
    paddingVertical: 8, paddingHorizontal: espacio.md, borderWidth: 1.5, borderColor: colores.borde,
    flexGrow: 1, flexBasis: 240,
  },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.md },
  tarjeta: { flexGrow: 1, flexBasis: 300 },
  tarjetaAgotada: { backgroundColor: '#FFF8F8' },
  tarjetaBaja: { backgroundColor: '#FFFBF2' },
  filaArriba: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: espacio.sm },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto },
  sku: {
    alignSelf: 'flex-start', fontSize: 12, fontWeight: '700', color: colores.neutroTexto, letterSpacing: 0.4,
    backgroundColor: colores.neutroSuave, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden',
  },
  cifra: {
    minWidth: 52, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radio.md,
    backgroundColor: colores.superficieAlterna, borderWidth: 1, borderColor: colores.borde, alignItems: 'center',
  },
  cifraNumero: { fontSize: 22, fontWeight: '800', ...tipo.numero },
  dato: { fontSize: 14, color: colores.textoSecundario },
});
