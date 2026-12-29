// Las insignias y cuándo se ganan.

// "sello" es la palabra que se lee en la insignia. "ganada" recibe el progreso guardado.
const INSIGNIAS = [
  { sello: 'COMMIT', titulo: 'Primera estación', texto: 'Haz tu primer commit.', ganada: (p) => tiene(p.completadas, 'primera-estacion') },
  { sello: 'BÁSICO', titulo: 'Maquinista', texto: 'Completa las misiones de Git básico.', ganada: (p) => nivelCompleto(p, 1) },
  { sello: 'UNDO', titulo: 'Marcha atrás', texto: 'Completa las misiones de Deshacer.', ganada: (p) => nivelCompleto(p, 2) },
  { sello: 'REFLOG', titulo: 'Rescatista', texto: 'Recupera el commit perdido.', ganada: (p) => tiene(p.completadas, 'commit-perdido') },
  { sello: 'RAMAS', titulo: 'Jefe de vías', texto: 'Completa las misiones de Ramas.', ganada: (p) => nivelCompleto(p, 3) },
  { sello: 'MERGE', titulo: 'Sin choques', texto: 'Resuelve tu primer conflicto.', ganada: (p) => tiene(p.completadas, 'choque') },
  { sello: 'PUSH', titulo: 'Conexión', texto: 'Sube tu primer repositorio a GitHub.', ganada: (p) => tiene(p.completadas, 'a-la-nube') },
  { sello: 'PR', titulo: 'Trabajo en equipo', texto: 'Fusiona tu primer pull request.', ganada: (p) => tiene(p.completadas, 'pull-request') },
  { sello: 'GITHUB', titulo: 'Red completa', texto: 'Completa las misiones de Remotos y GitHub.', ganada: (p) => nivelCompleto(p, 4) },
  { sello: 'GITFLOW', titulo: 'Jefe de estación', texto: 'Haz un ciclo completo de Gitflow.', ganada: (p) => tiene(p.completadas, 'gran-ciclo') },
  { sello: 'FINAL', titulo: 'Graduación', texto: 'Completa todas las misiones.', ganada: (p) => NIVELES.every((n) => nivelCompleto(p, n.numero)) },
  { sello: '5 × 100', titulo: 'Sin ayuda', texto: 'Completa cinco misiones sin pedir pistas.', ganada: (p) => Object.values(p.completadas).filter((n) => n === PUNTOS_MISION).length >= 5 },
  { sello: 'QUIZ', titulo: 'Pleno', texto: 'Acierta todas las preguntas de un quiz.', ganada: (p) => QUIZZES.some((q) => p.quizzes[q.id] === q.preguntas.length) },
  { sello: 'ERROR', titulo: 'Sin miedo', texto: 'Equivócate 10 veces. Así se aprende.', ganada: (p) => p.errores >= 10 },
];
