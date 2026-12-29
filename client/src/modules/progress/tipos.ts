export interface Fallo {
  comando: string;
  motivo: string;
  mision: string;
}

export interface Progreso {
  completadas: Record<string, number>; // misión -> puntos
  quizzes: Record<string, number>;     // quiz -> aciertos
  errores: number;                     // cuántas veces, en total
  fallos: Fallo[];                     // los últimos, para repasarlos
  actual: string;                      // la última misión abierta
  nombre: string;                      // el que se puso con git config
}

export const PROGRESO_NUEVO: Progreso = { completadas: {}, quizzes: {}, errores: 0, fallos: [], actual: '', nombre: '' };

// Lo que hace falta saber del curso para contar puntos e insignias. Lo da el módulo missions.
export interface Curso {
  misiones: { id: string; nivel: number }[];
  quizzes: { id: string; preguntas: unknown[] }[];
}

export interface Usuario {
  id: number;
  nombre: string;
}

// Una fila del ranking.
export interface Puesto {
  nombre: string; // no se repite: sirve para reconocer la fila propia
  puesto: number;
  puntos: number;
  misiones: number;
}
