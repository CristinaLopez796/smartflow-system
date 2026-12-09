import { Pressable, Text, StyleSheet } from 'react-native';
import { colores, radio } from '../theme';

// Opción tipo "píldora" para filtros. onPress se pasa tal cual.
// capitalizar: muestra la primera letra en mayúscula (solo visual).
export default function Chip({ texto, activo, onPress, capitalizar = true }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }) => [s.chip, hovered && !activo && s.encima, activo && s.activo]}
    >
      <Text style={[s.texto, capitalizar && s.capitalizar, activo && s.textoActivo]}>{texto}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: radio.pill,
    backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde,
  },
  encima: { borderColor: colores.bordeFuerte, backgroundColor: colores.superficieAlterna },
  activo: { backgroundColor: colores.tinta, borderColor: colores.tinta },
  texto: { color: colores.textoSecundario, fontWeight: '600', fontSize: 13 },
  capitalizar: { textTransform: 'capitalize' },
  textoActivo: { color: colores.textoInverso },
});
