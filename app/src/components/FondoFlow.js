import { View, StyleSheet } from 'react-native';
import { colores } from '../theme';

// Decoración de fondo: círculos translúcidos que evocan el "flujo" de la marca.
// No recibe toques (pointerEvents: none) para no interferir con nada.
export default function FondoFlow({ escala = 1 }) {
  const c = (tam, extra) => ({ width: tam * escala, height: tam * escala, borderRadius: tam * escala, ...extra });
  return (
    <View style={s.capa}>
      <View style={[s.circulo, c(260, { right: -90 * escala, top: -120 * escala, backgroundColor: colores.primario, opacity: 0.55 })]} />
      <View style={[s.circulo, c(180, { right: 60 * escala, top: -110 * escala, borderWidth: 2, borderColor: colores.acento, opacity: 0.45 })]} />
      <View style={[s.circulo, c(120, { right: -30 * escala, bottom: -70 * escala, backgroundColor: colores.acento, opacity: 0.22 })]} />
    </View>
  );
}

const s = StyleSheet.create({
  capa: { ...StyleSheet.absoluteFillObject, overflow: 'hidden', pointerEvents: 'none' },
  circulo: { position: 'absolute' },
});
