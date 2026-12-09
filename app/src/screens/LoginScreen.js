import { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, useWindowDimensions,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { colores, espacio, radio, sombra, tipo } from '../theme';
import Marca, { Logo } from '../components/Marca';
import FondoFlow from '../components/FondoFlow';
import Campo from '../components/Campo';
import Boton from '../components/Boton';
import Aviso from '../components/Aviso';

// Textos decorativos del panel de marca
const PUNTOS = [
  ['Pedidos', 'del registro a la factura en minutos'],
  ['Inventario', 'alertas de stock mínimo al instante'],
  ['Facturación', 'PDF listo para enviar al cliente'],
];

export default function LoginScreen() {
  const { login } = useAuth();
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    if (!correo.trim() || !clave) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }
    setError('');
    setEnviando(true);
    try {
      await login(correo, clave);
    } catch (e) {
      if (e.message === 'CREDENCIALES') {
        // Mensaje genérico: no revela si falló el correo o la contraseña
        setError('Correo o contraseña incorrectos.');
      } else if (e.codigo) {
        setError(e.message);
      } else {
        setError('No se pudo conectar con el servidor. Intenta de nuevo.');
      }
    } finally {
      setEnviando(false);
    }
  }

  // Solo para el diseño: en pantallas anchas se muestra el panel de marca al lado
  const { width } = useWindowDimensions();
  const ancha = width >= 860;

  return (
    <View style={estilos.pantalla}>
      {ancha ? (
        <View style={estilos.panelMarca}>
          <FondoFlow escala={1.6} />
          <Marca tamano={44} />
          <View style={estilos.mensajeMarca}>
            <Text style={estilos.lema}>Tu negocio,{'\n'}en un solo flujo.</Text>
            <Text style={estilos.lemaSub}>
              Clientes, inventario, pedidos y facturas conectados en un mismo lugar.
            </Text>
            <View style={estilos.puntos}>
              {PUNTOS.map(([t, d]) => (
                <View key={t} style={estilos.punto}>
                  <View style={estilos.puntoMarca} />
                  <Text style={estilos.puntoTexto}>
                    <Text style={estilos.puntoTitulo}>{t}</Text> · {d}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={estilos.pie}>© SmartFlow ERP</Text>
        </View>
      ) : null}

      <ScrollView
        style={estilos.ladoFormulario}
        contentContainerStyle={estilos.centro}
        keyboardShouldPersistTaps="handled"
      >
        {!ancha ? (
          <View style={estilos.bandaMovil}>
            <FondoFlow escala={0.9} />
            <Marca tamano={38} />
          </View>
        ) : null}

        <View style={[estilos.tarjeta, !ancha && estilos.tarjetaMovil]}>
          <View style={estilos.encabezado}>
            {ancha ? <Logo tamano={34} /> : null}
            <Text style={[estilos.titulo, ancha && estilos.tituloConLogo]}>SmartFlow ERP</Text>
            <Text style={estilos.subtitulo}>Inicia sesión para continuar</Text>
          </View>

          <View style={estilos.campo}>
            <Text style={estilos.etiqueta}>Correo</Text>
            <Campo
              placeholder="Correo"
              autoCapitalize="none"
              keyboardType="email-address"
              value={correo}
              onChangeText={setCorreo}
            />
          </View>
          <View style={estilos.campo}>
            <Text style={estilos.etiqueta}>Contraseña</Text>
            <Campo
              placeholder="Contraseña"
              secureTextEntry
              value={clave}
              onChangeText={setClave}
              onSubmitEditing={entrar}
            />
          </View>

          {error ? <Aviso tono="peligro">{error}</Aviso> : null}

          <Boton
            titulo="Entrar"
            onPress={entrar}
            disabled={enviando}
            cargando={enviando}
            tamano="lg"
            bloque
            estilo={estilos.boton}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, flexDirection: 'row', backgroundColor: colores.fondo },

  // Panel de marca (solo en pantallas anchas)
  panelMarca: {
    flex: 1, maxWidth: 560, backgroundColor: colores.tinta, padding: 48,
    justifyContent: 'space-between', overflow: 'hidden',
  },
  mensajeMarca: { gap: espacio.lg, maxWidth: 420 },
  lema: { color: colores.textoInverso, fontSize: 40, fontWeight: '800', letterSpacing: -1, lineHeight: 46 },
  lemaSub: { color: colores.textoInversoTenue, fontSize: 16, lineHeight: 24 },
  puntos: { gap: espacio.md, marginTop: espacio.sm },
  punto: { flexDirection: 'row', alignItems: 'center', gap: espacio.md },
  puntoMarca: { width: 22, height: 6, borderRadius: 3, backgroundColor: colores.acento },
  puntoTexto: { color: colores.textoInversoTenue, fontSize: 14, flexShrink: 1 },
  puntoTitulo: { color: colores.textoInverso, fontWeight: '700' },
  pie: { color: colores.textoInversoTenue, fontSize: 12, opacity: 0.8 },

  // Lado del formulario
  ladoFormulario: { flex: 1 },
  centro: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: espacio.xl },
  bandaMovil: {
    alignSelf: 'stretch', backgroundColor: colores.tinta, borderRadius: radio.xl,
    paddingVertical: 28, paddingHorizontal: espacio.xxl, marginBottom: -28, paddingBottom: 56,
    overflow: 'hidden', maxWidth: 420, width: '100%',
  },
  tarjeta: {
    width: '100%', maxWidth: 400, backgroundColor: colores.superficie, borderRadius: radio.lg,
    padding: 28, gap: espacio.lg, borderWidth: 1, borderColor: colores.borde, ...sombra.media,
  },
  tarjetaMovil: { maxWidth: 380, ...sombra.fuerte },
  encabezado: { gap: espacio.xs, marginBottom: espacio.xs },
  titulo: tipo.titulo,
  tituloConLogo: { marginTop: espacio.md },
  subtitulo: tipo.secundario,
  campo: { gap: 6 },
  etiqueta: tipo.etiqueta,
  boton: { marginTop: espacio.xs },
});