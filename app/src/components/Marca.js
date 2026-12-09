import { View, Text, StyleSheet } from 'react-native';
import { colores } from '../theme';

// Logotipo de SmartFlow: cuadro redondeado con tres "corrientes" y un punto ámbar.
export function Logo({ tamano = 40 }) {
  const r = tamano / 4;
  return (
    <View style={[s.logo, { width: tamano, height: tamano, borderRadius: r }]}>
      <View style={[s.corriente, { width: tamano * 0.5, height: tamano * 0.1, top: tamano * 0.28, left: tamano * 0.2 }]} />
      <View style={[s.corriente, { width: tamano * 0.38, height: tamano * 0.1, top: tamano * 0.45, left: tamano * 0.32, opacity: 0.8 }]} />
      <View style={[s.corriente, { width: tamano * 0.26, height: tamano * 0.1, top: tamano * 0.62, left: tamano * 0.2, opacity: 0.6 }]} />
      <View style={[s.punto, { width: tamano * 0.16, height: tamano * 0.16, borderRadius: tamano, top: tamano * 0.6, left: tamano * 0.58 }]} />
    </View>
  );
}

// Logo + nombre
export default function Marca({ tamano = 40, claro = true }) {
  return (
    <View style={s.fila}>
      <Logo tamano={tamano} />
      <View>
        <Text style={[s.nombre, { fontSize: tamano * 0.46, color: claro ? colores.textoInverso : colores.texto }]}>
          SmartFlow
        </Text>
        <Text style={[s.sub, { color: claro ? colores.acento : colores.primario }]}>ERP</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  logo: { backgroundColor: colores.primario, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  corriente: { position: 'absolute', backgroundColor: '#FFFFFF', borderRadius: 4 },
  punto: { position: 'absolute', backgroundColor: colores.acento },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nombre: { fontWeight: '800', letterSpacing: -0.4 },
  sub: { fontSize: 10, fontWeight: '800', letterSpacing: 2.4, marginTop: -1 },
});
