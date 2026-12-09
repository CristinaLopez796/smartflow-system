import { useState } from 'react';
import {
  View, Text, Pressable, ScrollView, StyleSheet, Platform, useWindowDimensions,
} from 'react-native';
import { colores, espacio, radio, tipo, ANCHO_MAXIMO, MODULO_VISUAL } from '../theme';
import Marca from '../components/Marca';
import FondoFlow from '../components/FondoFlow';
import EstadoVacio from '../components/EstadoVacio';
import { useAuth } from '../auth/AuthContext';
import { MODULOS, MODULOS_POR_ROL } from '../config/modulos';
import ClientesScreen from './ClientesScreen';
import ProductosScreen from './ProductosScreen';
import InventarioScreen from './InventarioScreen';
import PedidosScreen from './PedidosScreen';
import FacturasScreen from './FacturasScreen';
import UsuariosScreen from './UsuariosScreen';
import DashboardScreen from './DashboardScreen';

// Cada rol tiene su panel
const PANELES = {
  administrador: 'Panel de administración',
  vendedor: 'Panel de ventas',
  almacen: 'Panel de almacén',
  facturacion: 'Panel de facturación',
  cliente: 'Portal del cliente',
};

// Pantallas ya construidas. 
const PANTALLAS = {
  dashboard: DashboardScreen,
  clientes: ClientesScreen,
   productos: ProductosScreen,
   inventario: InventarioScreen,
   pedidos: PedidosScreen,
   facturas: FacturasScreen,
   usuarios: UsuariosScreen,
};

export default function InicioScreen() {
  const { usuario, logout } = useAuth();
  const modulos = MODULOS_POR_ROL[usuario.rol] || [];
  const [activo, setActivo] = useState(modulos[0]);
  const Pantalla = PANTALLAS[activo];

  // Solo para el diseño: barra lateral en pantallas anchas, menú horizontal en el celular
  const { width } = useWindowDimensions();
  const ancha = width >= 900;
  const iniciales = String(usuario.nombre || '?')
    .split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

  // Cuadro con la inicial del módulo; "relleno" en fondos claros para buen contraste
  const icono = (m, relleno) => {
    const v = MODULO_VISUAL[m] || { color: colores.acento, letra: (MODULOS[m]?.titulo || '?')[0] };
    return (
      <View style={[estilos.icono, { backgroundColor: relleno ? v.color : 'transparent', borderColor: v.color }]}>
        <Text style={[estilos.iconoLetra, { color: relleno ? colores.tinta : v.color }]}>{v.letra}</Text>
      </View>
    );
  };

  const contenido = (
    <View style={estilos.contenido}>
      {Pantalla ? (
        <Pantalla />
      ) : (
        <View style={estilos.proximamente}>
          <EstadoVacio detalle="Este módulo estará disponible próximamente.">
            {activo ? MODULOS[activo].titulo : 'Sin módulos'}
          </EstadoVacio>
        </View>
      )}
    </View>
  );

  // ---------- Escritorio: barra lateral ----------
  if (ancha) {
    return (
      <View style={[estilos.pantalla, estilos.pantallaAncha]}>
        <View style={estilos.lateral}>
          <FondoFlow escala={0.8} />
          <Marca tamano={38} />

          <View style={estilos.panelCaja}>
            <Text style={estilos.rotuloLateral}>Espacio de trabajo</Text>
            <Text style={estilos.panel}>{PANELES[usuario.rol] || 'Inicio'}</Text>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={estilos.listaLateral}>
            <Text style={estilos.rotuloLateral}>Módulos</Text>
            {modulos.map((m) => (
              <Pressable
                key={m}
                style={({ hovered }) => [
                  estilos.itemLateral,
                  hovered && activo !== m && estilos.itemLateralEncima,
                  activo === m && estilos.itemLateralActivo,
                ]}
                onPress={() => setActivo(m)}
              >
                {activo === m ? <View style={estilos.indicador} /> : null}
                {icono(m, activo === m)}
                <Text style={[estilos.itemLateralTexto, activo === m && estilos.itemLateralTextoActivo]}>
                  {MODULOS[m].titulo}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={estilos.tarjetaUsuario}>
            <View style={estilos.avatar}><Text style={estilos.avatarTexto}>{iniciales}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.usuarioNombre} numberOfLines={1}>{usuario.nombre}</Text>
              <Text style={estilos.usuarioRol}>{usuario.rol}</Text>
            </View>
          </View>
          <Pressable
            style={({ hovered }) => [estilos.salir, hovered && estilos.salirEncima]}
            onPress={logout}
          >
            <Text style={estilos.salirTexto}>Cerrar sesión</Text>
          </Pressable>
        </View>

        <View style={estilos.principal}>{contenido}</View>
      </View>
    );
  }

  // ---------- Celular: cabecera + menú horizontal ----------
  return (
    <View style={estilos.pantalla}>
      <View style={estilos.cabecera}>
        <FondoFlow escala={0.7} />
        <View style={estilos.cabeceraFila}>
          <Marca tamano={30} />
          <Pressable style={estilos.salirMovil} onPress={logout}>
            <Text style={estilos.salirTexto}>Cerrar sesión</Text>
          </Pressable>
        </View>
        <View style={estilos.cabeceraFila}>
          <View style={{ flexShrink: 1 }}>
            <Text style={estilos.panel}>{PANELES[usuario.rol] || 'Inicio'}</Text>
            <Text style={estilos.usuario}>{usuario.nombre} · {usuario.rol}</Text>
          </View>
          <View style={estilos.avatar}><Text style={estilos.avatarTexto}>{iniciales}</Text></View>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={estilos.menu}
        contentContainerStyle={estilos.menuContenido}
      >
        {modulos.map((m) => (
          <Pressable
            key={m}
            style={[estilos.opcion, activo === m && estilos.opcionActiva]}
            onPress={() => setActivo(m)}
          >
            {icono(m, true)}
            <Text style={[estilos.opcionTexto, activo === m && estilos.opcionTextoActivo]}>
              {MODULOS[m].titulo}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {contenido}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo, paddingTop: Platform.OS === 'web' ? 0 : 40 },
  pantallaAncha: { flexDirection: 'row', paddingTop: 0 },

  // Barra lateral (escritorio)
  lateral: {
    width: 256, backgroundColor: colores.tinta, paddingVertical: espacio.xxl, paddingHorizontal: espacio.lg,
    gap: espacio.lg, overflow: 'hidden',
  },
  panelCaja: {
    backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: radio.md, padding: espacio.md,
    borderWidth: 1, borderColor: colores.tintaBorde, gap: 2,
  },
  rotuloLateral: { ...tipo.rotulo, color: colores.textoInversoTenue, opacity: 0.8, marginBottom: 2 },
  listaLateral: { gap: 4 },
  itemLateral: {
    flexDirection: 'row', alignItems: 'center', gap: espacio.md,
    paddingVertical: 9, paddingHorizontal: espacio.md, borderRadius: radio.sm,
  },
  itemLateralEncima: { backgroundColor: 'rgba(255,255,255,0.05)' },
  itemLateralActivo: { backgroundColor: colores.tintaSuave },
  indicador: {
    position: 'absolute', left: -espacio.lg, top: 8, bottom: 8, width: 4,
    borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: colores.acento,
  },
  itemLateralTexto: { color: colores.textoInversoTenue, fontSize: 15, fontWeight: '600' },
  itemLateralTextoActivo: { color: colores.textoInverso },
  tarjetaUsuario: {
    flexDirection: 'row', alignItems: 'center', gap: espacio.md, paddingTop: espacio.lg,
    borderTopWidth: 1, borderTopColor: colores.tintaBorde,
  },
  usuarioNombre: { color: colores.textoInverso, fontWeight: '700', fontSize: 14 },
  usuarioRol: { color: colores.textoInversoTenue, fontSize: 12 },
  principal: { flex: 1 },

  // Icono de módulo (inicial dentro de un cuadro de color)
  icono: {
    width: 26, height: 26, borderRadius: 8, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  iconoLetra: { fontSize: 11, fontWeight: '800' },

  avatar: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: colores.acento,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarTexto: { color: colores.tinta, fontWeight: '800', fontSize: 14 },

  // Cabecera (celular)
  cabecera: {
    backgroundColor: colores.tinta, paddingHorizontal: espacio.lg, paddingTop: espacio.lg, paddingBottom: espacio.xl,
    gap: espacio.lg, overflow: 'hidden',
  },
  cabeceraFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.sm },
  panel: { color: colores.textoInverso, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  usuario: { color: colores.textoInversoTenue, fontSize: 13, marginTop: 2 },

  salir: {
    borderWidth: 1, borderColor: colores.tintaBorde, borderRadius: radio.sm,
    paddingVertical: 10, alignItems: 'center',
  },
  salirEncima: { backgroundColor: colores.peligro, borderColor: colores.peligro },
  salirMovil: {
    backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: radio.pill, paddingVertical: 7, paddingHorizontal: 14,
  },
  salirTexto: { color: colores.textoInverso, fontWeight: '700', fontSize: 13 },

  // Menú horizontal (celular)
  menu: {
    flexGrow: 0, backgroundColor: colores.superficie,
    borderBottomWidth: 1, borderBottomColor: colores.borde,
  },
  menuContenido: { paddingVertical: 10, paddingHorizontal: espacio.md, gap: espacio.sm },
  opcion: {
    flexDirection: 'row', alignItems: 'center', gap: espacio.sm,
    paddingVertical: 6, paddingLeft: 6, paddingRight: 14, borderRadius: radio.pill,
    backgroundColor: colores.neutroSuave,
  },
  opcionActiva: { backgroundColor: colores.tinta },
  opcionTexto: { color: colores.neutroTexto, fontWeight: '700', fontSize: 14 },
  opcionTextoActivo: { color: colores.textoInverso },

  contenido: { flex: 1, width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center' },
  proximamente: { flex: 1, justifyContent: 'center', padding: espacio.xxl },
});
