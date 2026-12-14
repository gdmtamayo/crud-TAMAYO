import { ActualizarVideojuego } from "./application/usecases/ActualizarVideojuego";
import { CrearVideojuego } from "./application/usecases/CrearVideojuego";
import { EliminarVideojuego } from "./application/usecases/EliminarVideojuego";
import { ObtenerVideojuegoPorId } from "./application/usecases/ObtenerVideojuegoPorId";
import { ObtenerVideojuegos } from "./application/usecases/ObtenerVideojuegos";
import { VideojuegoRepositoryDjango } from "./infrastructure/repositories/VideojuegoRepositoryDjango";

export const repositorioVideojuegos = new VideojuegoRepositoryDjango();

export const obtenerVideojuegosUseCase = new ObtenerVideojuegos(repositorioVideojuegos);
export const obtenerVideojuegoPorIdUseCase = new ObtenerVideojuegoPorId(repositorioVideojuegos);
export const crearVideojuegoUseCase = new CrearVideojuego(repositorioVideojuegos);
export const actualizarVideojuegoUseCase = new ActualizarVideojuego(repositorioVideojuegos);
export const eliminarVideojuegoUseCase = new EliminarVideojuego(repositorioVideojuegos);
