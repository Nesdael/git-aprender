import type { CSSProperties } from 'react';
import type { Progreso } from '../progress';
import { MISIONES, NIVELES, type Paso } from './datos';
import { QUIZZES } from './datos/quizzes';
import './temario.css';

interface Props {
  actual: string;
  progreso: Progreso;
  alElegir: (paso: Paso) => void;
}

// La lista de niveles, misiones y quizzes. Cada misión se abre al terminar la anterior.
export function Temario({ actual, progreso: { completadas, quizzes }, alElegir }: Props) {
  const nivelActual = MISIONES.find((m) => m.id === actual)?.nivel ?? 1;
  return NIVELES.map((nivel) => {
    const suyas = MISIONES.filter((m) => m.nivel === nivel.numero);
    const hechas = suyas.filter((m) => m.id in completadas).length;
    const quiz = QUIZZES.find((q) => q.nivel === nivel.numero);
    return (
      <details key={nivel.numero} className="nivel" style={{ '--color': nivel.color } as CSSProperties} open={nivel.numero === nivelActual}>
        <summary>
          <span>{nivel.numero}. {nivel.titulo}</span>
          <span className="cuenta">{hechas}/{suyas.length}</span>
        </summary>
        {suyas.map((mision) => {
          const anterior = MISIONES[MISIONES.indexOf(mision) - 1];
          return (
            <Fila key={mision.id} titulo={mision.titulo} puntos={completadas[mision.id]} abierta={!anterior || anterior.id in completadas}
              actual={mision.id === actual} alPulsar={() => alElegir({ tipo: 'mision', mision })} />
          );
        })}
        {quiz && (
          <Fila titulo={quiz.titulo} puntos={quizzes[quiz.id]} de={quiz.preguntas.length} abierta={hechas === suyas.length}
            alPulsar={() => alElegir({ tipo: 'quiz', quiz })} />
        )}
      </details>
    );
  });
}

interface PropsFila {
  titulo: string;
  puntos?: number;       // undefined: sin hacer
  de?: number;           // en los quizzes, el total de preguntas
  abierta: boolean;
  actual?: boolean;
  alPulsar: () => void;
}
function Fila({ titulo, puntos, de, abierta, actual, alPulsar }: PropsFila) {
  const hecha = puntos !== undefined;
  return (
    <button type="button" className={hecha ? 'hecha' : ''} disabled={!abierta} aria-current={actual || undefined} onClick={alPulsar}>
      <span>{titulo}</span>
      {hecha && <span className="fila-puntos">{de ? `${puntos}/${de}` : puntos}</span>}
    </button>
  );
}
