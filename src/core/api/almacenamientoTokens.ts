import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const CLAVE_ACCESS = "jwt_access_token";
const CLAVE_REFRESH = "jwt_refresh_token";
const CLAVE_USUARIO = "jwt_usuario_actual";

async function guardarItem(clave: string, valor: string) {
  if (Platform.OS === "web") {
    localStorage.setItem(clave, valor);
    return;
  }
  await SecureStore.setItemAsync(clave, valor);
}

async function leerItem(clave: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return localStorage.getItem(clave);
  }
  return SecureStore.getItemAsync(clave);
}

async function borrarItem(clave: string) {
  if (Platform.OS === "web") {
    localStorage.removeItem(clave);
    return;
  }
  await SecureStore.deleteItemAsync(clave);
}

export const almacenamientoTokens = {
  async guardarSesion(access: string, refresh: string, username: string) {
    await Promise.all([
      guardarItem(CLAVE_ACCESS, access),
      guardarItem(CLAVE_REFRESH, refresh),
      guardarItem(CLAVE_USUARIO, username),
    ]);
  },
  async actualizarTokens(access: string, refresh?: string) {
    await guardarItem(CLAVE_ACCESS, access);
    if (refresh) {
      await guardarItem(CLAVE_REFRESH, refresh);
    }
  },
  async obtenerAccess() {
    return leerItem(CLAVE_ACCESS);
  },
  async obtenerRefresh() {
    return leerItem(CLAVE_REFRESH);
  },
  async obtenerUsuario() {
    return leerItem(CLAVE_USUARIO);
  },
  async limpiarSesion() {
    await Promise.all([
      borrarItem(CLAVE_ACCESS),
      borrarItem(CLAVE_REFRESH),
      borrarItem(CLAVE_USUARIO),
    ]);
  },
};
