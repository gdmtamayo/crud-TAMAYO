import * as FileSystem from "expo-file-system/legacy";
import { almacenamientoTokens } from "../../../../core/api/almacenamientoTokens";
import { ErrorHttp, obtenerBaseHost, peticionApi } from "../../../../core/api/clienteHttp";
import type { Videojuego } from "../../domain/entities/Videojuego";
import type { VideojuegoRepository } from "../../domain/ports/VideojuegoRepository";

interface RespuestaPaginada<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

function normalizarFoto(foto?: string | null): string | null {
  if (!foto) return null;
  if (foto.startsWith("http://") || foto.startsWith("https://")) return foto;
  return `${obtenerBaseHost()}${foto.startsWith("/") ? "" : "/"}${foto}`;
}

function mapearVideojuego(raw: any): Videojuego {
  return {
    id: raw.id,
    titulo: raw.titulo,
    descripcion: raw.descripcion,
    genero: raw.genero,
    plataforma: raw.plataforma,
    coordenada: raw.coordenada || { latitud: -0.22, longitud: -78.51 },
    foto: normalizarFoto(raw.foto),
  };
}

export class VideojuegoRepositoryDjango implements VideojuegoRepository {
  async obtenerTodos(busqueda?: string, genero?: string): Promise<Videojuego[]> {
    const params = new URLSearchParams();
    if (busqueda?.trim()) params.append("search", busqueda.trim());
    if (genero?.trim()) params.append("genero", genero.trim());
    const qs = params.toString() ? `?${params.toString()}` : "";

    const data = await peticionApi<RespuestaPaginada<any> | any[]>(`/videojuegos/${qs}`);
    const lista = Array.isArray(data) ? data : data.results || [];
    return lista.map(mapearVideojuego);
  }

  async obtenerPorId(id: string): Promise<Videojuego | null> {
    try {
      const data = await peticionApi<any>(`/videojuegos/${id}/`);
      return mapearVideojuego(data);
    } catch (e: any) {
      if (e.status === 404) return null;
      throw e;
    }
  }

  async guardar(videojuego: Omit<Videojuego, "id"> & { id?: string }, fotoUri?: string | null): Promise<Videojuego> {
    const payload = {
      titulo: videojuego.titulo,
      descripcion: videojuego.descripcion,
      genero: videojuego.genero || "accion",
      plataforma: videojuego.plataforma,
      coordenada: videojuego.coordenada || { latitud: -0.22, longitud: -78.51 },
    };
    const creado = await peticionApi<any>("/videojuegos/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (fotoUri && !fotoUri.startsWith("http")) {
      return this.subirFoto(creado.id, fotoUri);
    }
    return mapearVideojuego(creado);
  }

  async actualizar(videojuego: Videojuego, fotoUri?: string | null): Promise<Videojuego> {
    const payload = {
      titulo: videojuego.titulo,
      descripcion: videojuego.descripcion,
      genero: videojuego.genero || "accion",
      plataforma: videojuego.plataforma,
      coordenada: videojuego.coordenada || { latitud: -0.22, longitud: -78.51 },
    };
    const actualizado = await peticionApi<any>(`/videojuegos/${videojuego.id}/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    if (fotoUri && !fotoUri.startsWith("http")) {
      return this.subirFoto(videojuego.id, fotoUri);
    }
    return mapearVideojuego(actualizado);
  }

  async eliminar(id: string): Promise<void> {
    await peticionApi<void>(`/videojuegos/${id}/`, { method: "DELETE" });
  }

  private async subirFoto(juegoId: string, uri: string): Promise<Videojuego> {
    const token = await almacenamientoTokens.obtenerAccess();
    const url = `${obtenerBaseHost()}/api/videojuegos/${juegoId}/foto/`;
    const mimeType = uri.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";

    const respuesta = await FileSystem.uploadAsync(url, uri, {
      httpMethod: "POST",
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: "foto",
      mimeType,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    const json = respuesta.body ? JSON.parse(respuesta.body) : {};
    if (respuesta.status < 200 || respuesta.status >= 300) {
      throw new ErrorHttp(respuesta.status, json.detail || "No se pudo subir la imagen.", json);
    }

    return mapearVideojuego(json);
  }
}
