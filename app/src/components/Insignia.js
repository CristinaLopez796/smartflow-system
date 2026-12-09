import { View, Text, StyleSheet } from 'react-native';
import { TONOS, TONO_ESTADO, radio } from '../theme';

// Insignia de estado. El texto se muestra exactamente como llega en children.
// "estado" elige el color según el estado (pendiente, pagada, activo...); "tono" lo fuerza.
export default function Insignia({ children, estado, tono }) {
  const clave = tono || TONO_ESTADO[String(estado || '').toLowerCase()] || 'neutro';
  const t = TONOS[clave] || TONOS.neutro;

  return (
    <View style={[s.insignia, { backgroundColor: t.fondo }]}>
      <View style={[s.punto, { backgroundColor: t.punto }]} />
      <Text style={[s.texto, { color: t.texto }]}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  insignia: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
    paddingVertical: 4, paddingHorizontal: 10, borderRadius: radio.pill,
  },
  punto: { width: 7, height: 7, borderRadius: 4 },
  texto: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
});
