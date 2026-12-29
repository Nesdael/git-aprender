import type { Archivos, Git } from '../git-engine';

export interface Objetivo {
  texto: string;                          // lo que hay que hacer
  idea: string;                           // la explicación corta
  pista: string;                          // una ayuda que no da la respuesta completa
  solucion: string;                       // el comando exacto: es la última pista, y las pruebas lo usan
  cumplido: (git: Git) => boolean;        // mira el estado de git y dice si ya está hecho
  permanente?: boolean;                   // una vez hecho, sigue hecho aunque el estado cambie después
  hacer?: (git: Git) => unknown;          // solo si se hace con botones: la acción equivalente, para las pruebas.
                                          // En ese caso "solucion" es una explicación, no un comando
}

export interface Mision {
  id: string;
  nivel: number;
  titulo: string;
  historia: string;
  archivos: Archivos;                     // lo que hay en la carpeta al empezar
  github?: (git: Git) => unknown;         // prepara el GitHub simulado, antes de los comandos
  comandos: string[];                     // se ejecutan antes de empezar
  despues?: (git: Git) => unknown;        // cambia algo tras los comandos (por ejemplo, Vera sube un commit)
  companero?: (git: Git) => string;       // tras cada acción, Vera responde: cambia el repositorio y devuelve lo que dice
  objetivos: Objetivo[];
  aviso?: (git: Git, logrados: boolean[]) => string; // si te desvías, dice cómo volver
  final: string;
  flujos?: boolean;                       // muestra el botón para comparar flujos de trabajo
  libre?: boolean;                        // el modo libre: sin objetivos ni puntos
  ideas?: string[];                       // qué probar en el modo libre
}

export interface Nivel {
  numero: number;
  titulo: string;
  color: string;
}

export interface Quiz {
  id: string;
  nivel: number;
  titulo: string;
  preguntas: { pregunta: string; opciones: string[]; correcta: number; porque: string }[];
}
