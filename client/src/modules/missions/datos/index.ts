// Todo el contenido del curso. Para añadir una misión, copia una de su nivel y cambia sus datos:
// en ../tipos.ts está explicado cada campo. El texto entre `acentos graves` se muestra como código.

import type { Mision, Nivel } from '../tipos';
import { NIVEL_1 } from './nivel-1-basico';
import { NIVEL_2 } from './nivel-2-deshacer';
import { NIVEL_3 } from './nivel-3-ramas';
import { NIVEL_4 } from './nivel-4-github';
import { NIVEL_5 } from './nivel-5-gitflow';
import { NIVEL_6 } from './nivel-6-practicas';
import { QUIZZES } from './quizzes';

export const NIVELES: Nivel[] = [
  { numero: 1, titulo: 'Git básico', color: '#f4633a' },
  { numero: 2, titulo: 'Deshacer', color: '#e3b341' },
  { numero: 3, titulo: 'Ramas', color: '#3fb950' },
  { numero: 4, titulo: 'Remotos y GitHub', color: '#b48cf2' },
  { numero: 5, titulo: 'Gitflow', color: '#58a6ff' },
  { numero: 6, titulo: 'Buenas prácticas', color: '#39c5cf' },
];

// En el orden en que se juegan.
export const MISIONES: Mision[] = [...NIVEL_1, ...NIVEL_2, ...NIVEL_3, ...NIVEL_4, ...NIVEL_5, ...NIVEL_6];

// Lo que se puede ganar. Lo usa el progreso para contar puntos e insignias.
export const CURSO = { misiones: MISIONES, quizzes: QUIZZES };

export type Paso = { tipo: 'mision'; mision: Mision } | { tipo: 'quiz'; quiz: (typeof QUIZZES)[number] };

// Después de la última misión de un nivel viene su quiz; si no, la próxima misión.
export function pasoSiguiente(mision: Mision): Paso | null {
  const siguiente = MISIONES[MISIONES.indexOf(mision) + 1];
  const quiz = QUIZZES.find((q) => q.nivel === mision.nivel);
  if (quiz && siguiente?.nivel !== mision.nivel) return { tipo: 'quiz', quiz };
  return siguiente && !mision.libre ? { tipo: 'mision', mision: siguiente } : null;
}
