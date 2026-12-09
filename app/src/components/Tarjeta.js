import { View, Pressable, StyleSheet } from 'react-native';
import { colores, radio, espacio, sombra } from '../theme';

// Contenedor con fondo blanco, borde suave y sombra.
// Si recibe onPress se vuelve presionable (el onPress se pasa tal cual).
export default function Tarjeta({ children, estilo, onPress, acento }) {
  const borde = acento ? { borderLeftWidth: 4, borderLeftColor: acento } : null;

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ hovered, pressed }) => [s.tarjeta, borde, (hovered || pressed) && s.encima, estilo]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[s.tarjeta, borde, estilo]}>{children}</View>;
}

const s = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radio.md,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: espacio.lg,
    gap: espacio.sm,
    ...sombra.suave,
  },
  encima: { borderColor: colores.bordeFuerte, ...sombra.media },
});
