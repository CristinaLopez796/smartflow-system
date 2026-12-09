import { View, Text, StyleSheet } from 'react-native';
import { colores, espacio, tipo } from '../theme';

// Título de cada pantalla con un rótulo pequeño encima y espacio para acciones a la derecha.
export default function CabeceraPantalla({ titulo, rotulo, subtitulo, children }) {
  return (
    <View style={s.cabecera}>
      <View style={s.textos}>
        {rotulo ? (
          <View style={s.filaRotulo}>
            <View style={s.marca} />
            <Text style={s.rotulo}>{rotulo}</Text>
          </View>
        ) : null}
        <Text style={s.titulo}>{titulo}</Text>
        {subtitulo ? <Text style={s.subtitulo}>{subtitulo}</Text> : null}
      </View>
      {children ? <View style={s.acciones}>{children}</View> : null}
    </View>
  );
}

const s = StyleSheet.create({
  cabecera: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between',
    gap: espacio.md, marginBottom: espacio.xs,
  },
  textos: { flexShrink: 1, gap: 2 },
  filaRotulo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  marca: { width: 14, height: 4, borderRadius: 2, backgroundColor: colores.acento },
  rotulo: { ...tipo.rotulo, color: colores.primario },
  titulo: tipo.titulo,
  subtitulo: { ...tipo.secundario, marginTop: 2 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm, flexWrap: 'wrap' },
});
