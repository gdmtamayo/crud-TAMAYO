import type { Videojuego } from "../entities/Videojuego";

export interface VideojuegoRepository {
  obtenerTodos(busqueda?: string, genero?: string): Promise<Videojuego[]>;
  obtenerPorId(id: string): Promise<Videojuego | null>;
  guardar(videojuego: Omit<Videojuego, "id"> & { id?: string }, fotoUri?: string | null): Promise<Videojuego>;
  actualizar(videojuego: Videojuego, fotoUri?: string | null): Promise<Videojuego>;
  eliminar(id: string): Promise<void>;
}
