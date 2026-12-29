// Los quizzes entre niveles.

let quiz;
let pregunta;  // número de la pregunta actual
let aciertos;

function abrirQuiz(elegido) {
  quiz = elegido;
  pregunta = 0;
  aciertos = 0;
  $('quiz-titulo').textContent = quiz.titulo;
  mostrarPregunta();
  $('quiz').showModal();
}

function mostrarPregunta() {
  const actual = quiz.preguntas[pregunta];
  const opciones = crear('div', 'quiz-opciones');
  const respuesta = crear('p', 'quiz-respuesta');
  respuesta.setAttribute('role', 'status');

  actual.opciones.forEach((texto, i) => {
    const boton = crear('button', '', texto);
    boton.type = 'button';
    boton.addEventListener('click', () => {
      const acierto = i === actual.correcta;
      if (acierto) aciertos++;
      [...opciones.children].forEach((b, j) => {
        b.disabled = true;
        if (j === actual.correcta) b.classList.add('correcta');
      });
      if (!acierto) boton.classList.add('incorrecta');
      escribir(respuesta, `${acierto ? '¡Correcto!' : 'No es esa.'} ${actual.porque}`);
      $('quiz-seguir').hidden = false;
      $('quiz-seguir').focus();
    });
    opciones.append(boton);
  });

  $('quiz-cuerpo').replaceChildren(
    crear('p', 'quiz-numero', `Pregunta ${pregunta + 1} de ${quiz.preguntas.length}`),
    crear('p', 'quiz-pregunta', actual.pregunta), opciones, respuesta
  );
  $('quiz-seguir').hidden = true;
  $('quiz-seguir').textContent = pregunta + 1 < quiz.preguntas.length ? 'Siguiente pregunta' : 'Ver resultado';
}

function terminarQuiz() {
  premiar(() => {
    progreso.quizzes[quiz.id] = Math.max(aciertos, progreso.quizzes[quiz.id] ?? 0);
  });
  mostrarAvance();
  mostrarCurso();
  const total = quiz.preguntas.length;
  const siguiente = MISIONES.find((m) => m.nivel === quiz.nivel + 1);
  $('quiz-cuerpo').replaceChildren(
    crear('p', 'quiz-pregunta', `${aciertos} de ${total} aciertos: ${aciertos * PUNTOS_PREGUNTA} puntos`),
    crear('p', '', aciertos === total ? '¡Pleno! Dominas este nivel.' : 'Puedes repetirlo cuando quieras desde «Misiones». Se guarda tu mejor resultado.'),
    ...(siguiente ? [] : [crear('p', '', 'Este es el final de la línea: ya conoces Git, GitHub y Gitflow. Para seguir practicando tienes el modo libre.')])
  );
  $('quiz-seguir').textContent = siguiente ? 'Ir al siguiente nivel' : 'Volver a la terminal';
}

$('quiz-seguir').addEventListener('click', () => {
  pregunta++;
  if (pregunta < quiz.preguntas.length) return mostrarPregunta();
  if (pregunta === quiz.preguntas.length) return terminarQuiz();
  $('quiz').close();
  const siguiente = MISIONES.find((m) => m.nivel === quiz.nivel + 1);
  if (siguiente) avanzar({ mision: siguiente });
});
