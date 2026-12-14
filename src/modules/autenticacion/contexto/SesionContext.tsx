import React, { createContext, useContext, useEffect, useState } from "react";
import { almacenamientoTokens } from "../../../core/api/almacenamientoTokens";
import { peticionApi, registrarListenerSesionExpirada } from "../../../core/api/clienteHttp";

interface SesionContextType {
  cargando: boolean;
  estaAutenticado: boolean;
  usuario: string | null;
  iniciarSesion: (username: string, password: string) => Promise<void>;
  registrarUsuario: (username: string, email: string, password: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const SesionContext = createContext<SesionContextType>({
  cargando: true,
  estaAutenticado: false,
  usuario: null,
  iniciarSesion: async () => {},
  registrarUsuario: async () => {},
  cerrarSesion: async () => {},
});

export function ProveedorSesion({ children }: { children: React.ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [usuario, setUsuario] = useState<string | null>(null);

  useEffect(() => {
    registrarListenerSesionExpirada(() => setUsuario(null));
    (async () => {
      const token = await almacenamientoTokens.obtenerAccess();
      const userGuardado = await almacenamientoTokens.obtenerUsuario();
      if (token && userGuardado) {
        setUsuario(userGuardado);
      }
      setCargando(false);
    })();
    return () => registrarListenerSesionExpirada(null);
  }, []);

  const iniciarSesion = async (username: string, password: string) => {
    const res = await peticionApi<{ access: string; refresh: string }>("/auth/token/", {
      method: "POST",
      autenticado: false,
      body: JSON.stringify({ username: username.trim(), password }),
    });
    await almacenamientoTokens.guardarSesion(res.access, res.refresh, username.trim());
    setUsuario(username.trim());
  };

  const registrarUsuario = async (username: string, email: string, password: string) => {
    await peticionApi("/auth/registro/", {
      method: "POST",
      autenticado: false,
      body: JSON.stringify({
        username: username.trim(),
        email: email.trim(),
        password,
      }),
    });
    await iniciarSesion(username, password);
  };

  const cerrarSesion = async () => {
    await almacenamientoTokens.limpiarSesion();
    setUsuario(null);
  };

  return (
    <SesionContext.Provider
      value={{
        cargando,
        estaAutenticado: Boolean(usuario),
        usuario,
        iniciarSesion,
        registrarUsuario,
        cerrarSesion,
      }}
    >
      {children}
    </SesionContext.Provider>
  );
}

export const useSesion = () => useContext(SesionContext);
