export interface Coordenada {
  latitud: number;
  longitud: number;
}

export interface Videojuego {
  id: string;
  titulo: string;
  descripcion: string;
  genero: string;
  plataforma: string;
  coordenada?: Coordenada;
  foto?: string | null;
}
