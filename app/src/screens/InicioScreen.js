import { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Platform } from 'react-native';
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

  return (
    <View style={estilos.pantalla}>
      <View style={estilos.cabecera}>
        <View style={{ flexShrink: 1 }}>
          <Text style={estilos.panel}>{PANELES[usuario.rol] || 'Inicio'}</Text>
          <Text style={estilos.usuario}>{usuario.nombre} · {usuario.rol}</Text>
        </View>
        <Pressable style={estilos.salir} onPress={logout}>
          <Text style={estilos.salirTexto}>Cerrar sesión</Text>
        </Pressable>
      </View>

      <ScrollView horizontal style={estilos.menu} contentContainerStyle={estilos.menuContenido}>
        {modulos.map((m) => (
          <Pressable
            key={m}
            style={[estilos.opcion, activo === m && estilos.opcionActiva]}
            onPress={() => setActivo(m)}
          >
            <Text style={[estilos.opcionTexto, activo === m && estilos.opcionTextoActivo]}>
              {MODULOS[m].titulo}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={estilos.contenido}>
        {Pantalla ? (
          <Pantalla />
        ) : (
          <View style={estilos.proximamente}>
            <Text style={estilos.proximamenteTitulo}>{activo ? MODULOS[activo].titulo : 'Sin módulos'}</Text>
            <Text style={estilos.proximamenteTexto}>Este módulo estará disponible próximamente.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#f1f5f9', paddingTop: Platform.OS === 'web' ? 0 : 40 },
  cabecera: {
    backgroundColor: '#1e3a8a', padding: 16, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center', gap: 8,
  },
  panel: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  usuario: { color: '#bfdbfe', fontSize: 13 },
  salir: { backgroundColor: '#dc2626', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  salirTexto: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  menu: { flexGrow: 0, backgroundColor: '#fff' },
  menuContenido: { padding: 8, gap: 8 },
  opcion: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#e2e8f0' },
  opcionActiva: { backgroundColor: '#1e3a8a' },
  opcionTexto: { color: '#334155', fontWeight: '600' },
  opcionTextoActivo: { color: '#fff' },
  contenido: { flex: 1, width: '100%', maxWidth: 900, alignSelf: 'center' },
  proximamente: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 8 },
  proximamenteTitulo: { fontSize: 22, fontWeight: 'bold', color: '#1e3a8a' },
  proximamenteTexto: { fontSize: 16, color: '#64748b', textAlign: 'center' },
});