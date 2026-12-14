import { almacenamientoTokens } from "./almacenamientoTokens";

const API_URL = (process.env.EXPO_PUBLIC_API_URL || "http://192.168.0.105:8000/api").replace(/\/$/, "");

type ListenerSesionExpirada = () => void;
let onSesionExpirada: ListenerSesionExpirada | null = null;

export function registrarListenerSesionExpirada(listener: ListenerSesionExpirada | null) {
  onSesionExpirada = listener;
}

export function obtenerBaseHost(): string {
  return API_URL.replace(/\/api$/, "");
}

async function intentarRefrescarToken(): Promise<string | null> {
  const refresh = await almacenamientoTokens.obtenerRefresh();
  if (!refresh) return null;

  try {
    const resp = await fetch(`${API_URL}/auth/token/refrescar/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    if (data.access) {
      await almacenamientoTokens.actualizarTokens(data.access, data.refresh);
      return data.access;
    }
    return null;
  } catch {
    return null;
  }
}

export class ErrorHttp extends Error {
  status: number;
  datos: any;
  constructor(status: number, mensaje: string, datos?: any) {
    super(mensaje);
    this.status = status;
    this.datos = datos;
  }
}

function extraerMensajeError(datos: any): string {
  if (!datos) return "Error de comunicación con el servidor.";
  if (typeof datos === "string") return datos;
  if (datos.detail) return String(datos.detail);
  const primeraClave = Object.keys(datos)[0];
  if (primeraClave) {
    const val = datos[primeraClave];
    return Array.isArray(val) ? `${primeraClave}: ${val[0]}` : `${primeraClave}: ${val}`;
  }
  return "Ocurrió un error inesperado.";
}

export async function peticionApi<T>(
  ruta: string,
  opciones: RequestInit & { autenticado?: boolean } = {}
): Promise<T> {
  const { autenticado = true, headers, ...resto } = opciones;
  const url = `${API_URL}${ruta.startsWith("/") ? ruta : `/${ruta}`}`;

  const ejecutar = async (token: string | null) => {
    const cabeceras: Record<string, string> = {
      ...(headers as Record<string, string>),
    };
    if (!(resto.body instanceof FormData) && !cabeceras["Content-Type"]) {
      cabeceras["Content-Type"] = "application/json";
    }
    if (autenticado && token) {
      cabeceras["Authorization"] = `Bearer ${token}`;
    }
    return fetch(url, { ...resto, headers: cabeceras });
  };

  let token = autenticado ? await almacenamientoTokens.obtenerAccess() : null;
  let respuesta = await ejecutar(token);

  if (respuesta.status === 401 && autenticado) {
    const nuevoToken = await intentarRefrescarToken();
    if (nuevoToken) {
      respuesta = await ejecutar(nuevoToken);
    } else {
      await almacenamientoTokens.limpiarSesion();
      onSesionExpirada?.();
      throw new ErrorHttp(401, "Tu sesión ha expirado. Inicia sesión nuevamente.");
    }
  }

  if (respuesta.status === 204) {
    return undefined as T;
  }

  const texto = await respuesta.text();
  let datos: any = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = texto;
  }

  if (!respuesta.ok) {
    throw new ErrorHttp(respuesta.status, extraerMensajeError(datos), datos);
  }

  return datos as T;
}
