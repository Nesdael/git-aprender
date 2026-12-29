import { useState } from 'react';
import { Texto, Ventana } from '../../shared';
import { PUNTOS_PREGUNTA } from '../progress';
import type { Quiz } from './tipos';
import './quiz.css';

interface Props {
  quiz: Quiz;
  esUltimo: boolean;                       // no hay más niveles después
  alTerminar: (aciertos: number) => void;  // al ver el resultado
  alSeguir: () => void;
  alCerrar: () => void;
}

export function VentanaQuiz({ quiz, esUltimo, alTerminar, alSeguir, alCerrar }: Props) {
  const [numero, setNumero] = useState(0);
  const [elegida, setElegida] = useState<number | null>(null);   // null: todavía no se ha respondido
  const [aciertos, setAciertos] = useState(0);
  const total = quiz.preguntas.length;
  const actual = quiz.preguntas[numero];

  function responder(opcion: number) {
    setElegida(opcion);
    if (opcion === actual.correcta) setAciertos(aciertos + 1);
  }
  function avanzar() {
    if (numero + 1 === total) alTerminar(aciertos);
    setNumero(numero + 1);
    setElegida(null);
  }

  if (!actual) {
    return (
      <Ventana titulo={quiz.titulo} alCerrar={alCerrar}>
        <p className="quiz-pregunta">{aciertos} de {total} aciertos: {aciertos * PUNTOS_PREGUNTA} puntos</p>
        <p>{aciertos === total ? '¡Pleno! Dominas este nivel.' : 'Puedes repetirlo cuando quieras desde «Misiones». Se guarda tu mejor resultado.'}</p>
        {esUltimo && <p>Ya conoces Git, GitHub y Gitflow. Para seguir practicando tienes el modo libre.</p>}
        <div className="botones">
          <button type="button" className="principal" autoFocus onClick={alSeguir}>{esUltimo ? 'Volver a la terminal' : 'Ir al siguiente nivel'}</button>
        </div>
      </Ventana>
    );
  }

  const claseDe = (i: number) => (elegida === null ? '' : i === actual.correcta ? 'correcta' : i === elegida ? 'incorrecta' : '');
  return (
    <Ventana titulo={quiz.titulo} alCerrar={alCerrar}>
      <p className="quiz-numero">Pregunta {numero + 1} de {total}</p>
      <p className="quiz-pregunta"><Texto>{actual.pregunta}</Texto></p>
      <div className="quiz-opciones">
        {actual.opciones.map((opcion, i) => (
          <button key={opcion} type="button" className={claseDe(i)} disabled={elegida !== null} onClick={() => responder(i)}><Texto>{opcion}</Texto></button>
        ))}
      </div>
      <p className="quiz-respuesta" role="status">
        {elegida !== null && <Texto>{`${elegida === actual.correcta ? '¡Correcto!' : 'Incorrecto.'} ${actual.porque}`}</Texto>}
      </p>
      <div className="botones">
        {elegida !== null && (
          <button type="button" className="principal" autoFocus onClick={avanzar}>{numero + 1 < total ? 'Siguiente pregunta' : 'Ver resultado'}</button>
        )}
        <button type="button" onClick={alCerrar}>Salir del quiz</button>
      </div>
    </Ventana>
  );
}
