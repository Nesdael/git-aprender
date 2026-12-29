import { puntosTotales } from './puntos';
import type { Curso, Progreso } from './tipos';
import './avance.css';

// Cuántas misiones llevas y tus puntos.
export function Avance({ progreso, curso }: { progreso: Progreso; curso: Curso }) {
  const hechas = curso.misiones.filter((m) => m.id in progreso.completadas).length;
  const total = curso.misiones.length;
  return (
    <>
      <div className="avance">
        <span>{hechas} de {total} misiones</span>
        <div className="barra" aria-hidden="true"><div style={{ width: `${(hechas / total) * 100}%` }} /></div>
      </div>
      <p className="puntos"><strong>{puntosTotales(progreso)}</strong> puntos</p>
    </>
  );
}
