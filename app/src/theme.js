// Tema visual de SmartFlow ERP: paleta, espaciados, radios, sombras y tipografía.
// Solo contiene valores de estilo; no tiene lógica de negocio.
import { Platform } from 'react-native';

export const colores = {
  // Marca
  tinta: '#12203A',        // azul tinta profundo (cabeceras, barra lateral)
  tintaSuave: '#1C2E4F',
  tintaBorde: '#2A3D60',
  primario: '#0B6E79',     // verde azulado "flow"
  primarioOscuro: '#08535B',
  primarioSuave: '#E3F2F3',
  acento: '#F2A541',       // ámbar cálido para detalles
  acentoSuave: '#FDF1DE',

  // Estados
  exito: '#15803D',
  exitoSuave: '#DCFCE7',
  exitoTexto: '#14532D',
  advertencia: '#B45309',
  advertenciaSuave: '#FEF3C7',
  advertenciaTexto: '#78350F',
  peligro: '#C0262D',
  peligroOscuro: '#9B1C22',
  peligroSuave: '#FDE4E4',
  peligroTexto: '#7F1D1D',
  info: '#1D4ED8',
  infoSuave: '#DBEAFE',
  infoTexto: '#1E3A8A',
  morado: '#6D28D9',
  moradoSuave: '#EDE9FE',
  moradoTexto: '#4C1D95',
  neutro: '#64748B',
  neutroSuave: '#EEF1F5',
  neutroTexto: '#334155',

  // Fondos y superficies
  fondo: '#F3F5F8',
  superficie: '#FFFFFF',
  superficieAlterna: '#F7F9FB',
  borde: '#E2E7EE',
  bordeFuerte: '#C9D2DE',

  // Textos
  texto: '#0F1B2D',
  textoSecundario: '#4A5A70',
  textoTenue: '#6B7A90',
  textoInverso: '#FFFFFF',
  textoInversoTenue: '#B8C4D9',
};

export const espacio = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 };

export const radio = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };

// boxShadow funciona en web y en React Native con la nueva arquitectura (Expo actual)
export const sombra = {
  suave: { boxShadow: '0px 1px 2px rgba(18, 32, 58, 0.06), 0px 2px 8px rgba(18, 32, 58, 0.05)' },
  media: { boxShadow: '0px 2px 4px rgba(18, 32, 58, 0.06), 0px 8px 24px rgba(18, 32, 58, 0.08)' },
  fuerte: { boxShadow: '0px 12px 40px rgba(18, 32, 58, 0.18)' },
};

export const tipo = {
  display: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6, color: colores.texto },
  titulo: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4, color: colores.texto },
  subtitulo: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2, color: colores.texto },
  cuerpo: { fontSize: 15, color: colores.texto },
  secundario: { fontSize: 14, color: colores.textoSecundario },
  pequeno: { fontSize: 12, color: colores.textoTenue },
  etiqueta: { fontSize: 13, fontWeight: '600', color: colores.textoSecundario },
  // Rótulo pequeño en mayúsculas (encima de títulos o cifras)
  rotulo: { fontSize: 11, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase', color: colores.textoTenue },
  numero: { fontVariant: ['tabular-nums'] },
};

// Quita el contorno azul por defecto del navegador; el foco se marca con el borde.
export const sinContornoWeb = Platform.OS === 'web' ? { outlineStyle: 'none' } : {};

// Ancho máximo del contenido en pantallas grandes
export const ANCHO_MAXIMO = 1040;

// Tonos de las insignias de estado
export const TONOS = {
  exito: { fondo: colores.exitoSuave, texto: colores.exitoTexto, punto: colores.exito },
  advertencia: { fondo: colores.advertenciaSuave, texto: colores.advertenciaTexto, punto: colores.advertencia },
  peligro: { fondo: colores.peligroSuave, texto: colores.peligroTexto, punto: colores.peligro },
  info: { fondo: colores.infoSuave, texto: colores.infoTexto, punto: colores.info },
  morado: { fondo: colores.moradoSuave, texto: colores.moradoTexto, punto: colores.morado },
  neutro: { fondo: colores.neutroSuave, texto: colores.neutroTexto, punto: colores.neutro },
};

// Qué tono corresponde a cada estado del sistema
export const TONO_ESTADO = {
  pendiente: 'advertencia',
  confirmado: 'info',
  facturado: 'morado',
  entregado: 'exito',
  cancelado: 'peligro',
  pagada: 'exito',
  anulada: 'neutro',
  activo: 'exito',
  inactivo: 'neutro',
};

// Color e inicial de cada módulo para el menú
export const MODULO_VISUAL = {
  dashboard: { color: '#F2A541', letra: 'D' },
  clientes: { color: '#38B2AC', letra: 'C' },
  productos: { color: '#7C9CF5', letra: 'P' },
  inventario: { color: '#E07A5F', letra: 'I' },
  pedidos: { color: '#9F7AEA', letra: 'Pe' },
  facturas: { color: '#4FD1C5', letra: 'F' },
  usuarios: { color: '#F687B3', letra: 'U' },
};
