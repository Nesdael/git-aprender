import { PUNTOS_MISION } from './puntos';
import type { Curso, Progreso } from './tipos';

interface Insignia {
  sello: string;       // la palabra que se lee en la insignia
  titulo: string;
  texto: string;       // cómo se gana
  ganada: (p: Progreso, curso: Curso) => boolean;
}

const nivelCompleto = (p: Progreso, curso: Curso, nivel: number) => curso.misiones.filter((m) => m.nivel === nivel).every((m) => m.id in p.completadas);

export const INSIGNIAS: Insignia[] = [
  { sello: 'COMMIT', titulo: 'Primera estación', texto: 'Haz tu primer commit.', ganada: (p) => 'primera-estacion' in p.completadas },
  { sello: 'BÁSICO', titulo: 'Maquinista', texto: 'Completa las misiones de Git básico.', ganada: (p, curso) => nivelCompleto(p, curso, 1) },
  { sello: 'UNDO', titulo: 'Marcha atrás', texto: 'Completa las misiones de Deshacer.', ganada: (p, curso) => nivelCompleto(p, curso, 2) },
  { sello: 'REFLOG', titulo: 'Rescatista', texto: 'Recupera el commit perdido.', ganada: (p) => 'commit-perdido' in p.completadas },
  { sello: 'RAMAS', titulo: 'Jefe de vías', texto: 'Completa las misiones de Ramas.', ganada: (p, curso) => nivelCompleto(p, curso, 3) },
  { sello: 'MERGE', titulo: 'Sin choques', texto: 'Resuelve tu primer conflicto.', ganada: (p) => 'choque' in p.completadas },
  { sello: 'PUSH', titulo: 'Conexión', texto: 'Sube tu primer repositorio a GitHub.', ganada: (p) => 'a-la-nube' in p.completadas },
  { sello: 'PR', titulo: 'Trabajo en equipo', texto: 'Fusiona tu primer pull request.', ganada: (p) => 'pull-request' in p.completadas },
  { sello: 'GITHUB', titulo: 'Red completa', texto: 'Completa las misiones de Remotos y GitHub.', ganada: (p, curso) => nivelCompleto(p, curso, 4) },
  { sello: 'GITFLOW', titulo: 'Jefe de estación', texto: 'Haz un ciclo completo de Gitflow.', ganada: (p) => 'gran-ciclo' in p.completadas },
  { sello: 'FINAL', titulo: 'Graduación', texto: 'Completa todas las misiones.', ganada: (p, curso) => curso.misiones.every((m) => m.id in p.completadas) },
  { sello: '5 × 100', titulo: 'Sin ayuda', texto: 'Completa cinco misiones sin pedir pistas.', ganada: (p) => Object.values(p.completadas).filter((n) => n === PUNTOS_MISION).length >= 5 },
  { sello: 'QUIZ', titulo: 'Pleno', texto: 'Acierta todas las preguntas de un quiz.', ganada: (p, curso) => curso.quizzes.some((q) => p.quizzes[q.id] === q.preguntas.length) },
  { sello: 'ERROR', titulo: 'Sin miedo', texto: 'Equivócate 10 veces. Así se aprende.', ganada: (p) => p.errores >= 10 },
];
