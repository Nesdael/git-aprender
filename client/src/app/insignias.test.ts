import { expect, it } from 'vitest';
import { CURSO } from '../modules/missions';
import { INSIGNIAS, PROGRESO_NUEVO } from '../modules/progress';

// Va aquí porque une dos módulos: las insignias son de progress y las misiones de missions.
it('todas las insignias se ganan jugando, y ninguna viene de regalo', () => {
  const todo = {
    ...PROGRESO_NUEVO,
    completadas: Object.fromEntries(CURSO.misiones.map((m) => [m.id, 100])),
    quizzes: Object.fromEntries(CURSO.quizzes.map((q) => [q.id, q.preguntas.length])),
    errores: 99,
  };
  for (const { titulo, ganada } of INSIGNIAS) {
    expect(ganada(PROGRESO_NUEVO, CURSO), titulo).toBe(false);
    expect(ganada(todo, CURSO), titulo).toBe(true);
  }
});
