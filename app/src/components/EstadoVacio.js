import { View, Text, StyleSheet } from 'react-native';
import { colores, radio, espacio, tipo } from '../theme';

// Estado vacío amigable: una pequeña ilustración hecha con formas y el mensaje original.
export default function EstadoVacio({ children, detalle }) {
  return (
    <View style={s.contenedor}>
      <View style={s.ilustracion}>
        <View style={[s.hoja, s.hojaAtras]} />
        <View style={s.hoja}>
          <View style={[s.linea, { width: '70%' }]} />
          <View style={[s.linea, { width: '50%' }]} />
          <View style={[s.linea, s.lineaAcento, { width: '35%' }]} />
        </View>
      </View>
      <Text style={s.mensaje}>{children}</Text>
      {detalle ? <Text style={s.detalle}>{detalle}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  contenedor: {
    alignItems: 'center', justifyContent: 'center', gap: espacio.sm,
    paddingVertical: espacio.xxxl, paddingHorizontal: espacio.xl,
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: colores.bordeFuerte,
    borderRadius: radio.lg, backgroundColor: colores.superficieAlterna,
  },
  ilustracion: { width: 72, height: 64, marginBottom: espacio.sm },
  hoja: {
    position: 'absolute', left: 12, top: 4, width: 52, height: 58, borderRadius: 10,
    backgroundColor: colores.superficie, borderWidth: 1.5, borderColor: colores.bordeFuerte,
    padding: 9, gap: 6, justifyContent: 'center',
  },
  hojaAtras: { left: 2, top: 10, backgroundColor: colores.primarioSuave, borderColor: colores.primarioSuave, transform: [{ rotate: '-8deg' }] },
  linea: { height: 5, borderRadius: 3, backgroundColor: colores.borde },
  lineaAcento: { backgroundColor: colores.acento },
  mensaje: { ...tipo.subtitulo, fontSize: 15, textAlign: 'center' },
  detalle: { ...tipo.secundario, textAlign: 'center' },
});
