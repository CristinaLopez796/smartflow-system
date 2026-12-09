import { Pressable, Text, ActivityIndicator, View, StyleSheet } from 'react-native';
import { colores, radio, espacio } from '../theme';

// Botón con variantes visuales. Solo cambia el aspecto: onPress y disabled se pasan tal cual.
const VARIANTES = {
  primario: { fondo: colores.primario, fondoActivo: colores.primarioOscuro, texto: colores.textoInverso },
  oscuro: { fondo: colores.tinta, fondoActivo: colores.tintaSuave, texto: colores.textoInverso },
  secundario: { fondo: colores.superficie, fondoActivo: colores.superficieAlterna, texto: colores.texto, borde: colores.bordeFuerte },
  suave: { fondo: colores.neutroSuave, fondoActivo: '#E2E7EE', texto: colores.neutroTexto },
  peligro: { fondo: colores.peligro, fondoActivo: colores.peligroOscuro, texto: colores.textoInverso },
  peligroSuave: { fondo: colores.peligroSuave, fondoActivo: '#FBD0D0', texto: colores.peligroTexto },
  exito: { fondo: colores.exito, fondoActivo: '#116932', texto: colores.textoInverso },
};

const TAMANOS = {
  sm: { py: 7, px: 12, letra: 13 },
  md: { py: 10, px: 16, letra: 14 },
  lg: { py: 14, px: 20, letra: 16 },
};

export default function Boton({
  titulo, children, onPress, disabled, cargando = false,
  variante = 'primario', tamano = 'md', bloque = false, estilo,
}) {
  const v = VARIANTES[variante] || VARIANTES.primario;
  const t = TAMANOS[tamano] || TAMANOS.md;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed, hovered }) => [
        s.base,
        {
          backgroundColor: pressed || hovered ? v.fondoActivo : v.fondo,
          paddingVertical: t.py,
          paddingHorizontal: t.px,
          borderColor: v.borde || 'transparent',
        },
        bloque ? s.bloque : s.ajustado,
        pressed && s.presionado,
        (disabled || cargando) && s.apagado,
        estilo,
      ]}
    >
      <View style={s.contenido}>
        {cargando ? <ActivityIndicator size="small" color={v.texto} /> : null}
        <Text style={[s.texto, { color: v.texto, fontSize: t.letra }]}>{titulo ?? children}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: { borderRadius: radio.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bloque: { alignSelf: 'stretch' },
  ajustado: { alignSelf: 'flex-start' },
  contenido: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm },
  texto: { fontWeight: '700', letterSpacing: 0.1 },
  presionado: { transform: [{ scale: 0.98 }] },
  apagado: { opacity: 0.6 },
});
