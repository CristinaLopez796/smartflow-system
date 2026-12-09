import { View, Text, StyleSheet } from 'react-native';
import { TONOS, radio, espacio } from '../theme';

// Mensaje destacado (éxito, error o advertencia). El texto se muestra tal cual.
export default function Aviso({ children, tono = 'peligro' }) {
  const t = TONOS[tono] || TONOS.neutro;
  return (
    <View style={[s.aviso, { backgroundColor: t.fondo, borderLeftColor: t.punto }]}>
      <Text style={[s.texto, { color: t.texto }]}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  aviso: {
    borderLeftWidth: 4, borderRadius: radio.sm,
    paddingVertical: espacio.sm + 2, paddingHorizontal: espacio.md,
  },
  texto: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
});
