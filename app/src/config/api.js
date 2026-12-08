import { Platform } from 'react-native';

// En la web, el backend está en la misma PC que abre la página:
// se usa el mismo host del navegador (localhost o la IP), con el puerto 3000.
// Así no hay que cambiar el .env cada vez que cambia la IP de la red.
// En el celular (Expo Go) se usa EXPO_PUBLIC_API_URL del .env.
export const API_URL =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:3000/api/v1`
    : process.env.EXPO_PUBLIC_API_URL;
