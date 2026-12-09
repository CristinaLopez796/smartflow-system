import { useState } from 'react';
import { TextInput, StyleSheet } from 'react-native';
import { colores, radio, sinContornoWeb } from '../theme';

// Campo de texto con foco visible. Pasa todas las props al TextInput sin cambiarlas;
// el estado "foco" solo se usa para el borde.
export default function Campo({ style, onFocus, onBlur, ...props }) {
  const [foco, setFoco] = useState(false);

  return (
    <TextInput
      placeholderTextColor={colores.textoTenue}
      {...props}
      onFocus={(e) => { setFoco(true); if (onFocus) onFocus(e); }}
      onBlur={(e) => { setFoco(false); if (onBlur) onBlur(e); }}
      style={[s.campo, foco && s.foco, style]}
    />
  );
}

const s = StyleSheet.create({
  campo: {
    backgroundColor: colores.superficie,
    borderWidth: 1.5,
    borderColor: colores.borde,
    borderRadius: radio.sm,
    paddingVertical: 11,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colores.texto,
    ...sinContornoWeb,
  },
  foco: {
    borderColor: colores.primario,
    boxShadow: '0px 0px 0px 3px rgba(11, 110, 121, 0.16)',
  },
});
