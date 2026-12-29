// La lista de niveles y misiones.

// La misma lista se ve a la izquierda en pantallas grandes y en una ventana en las demás.
function mostrarCurso() {
  for (const lista of [$('curso'), $('mapa-niveles')]) lista.replaceChildren(...crearCurso());
  const borrar = crear('button', 'borrar', 'Borrar mi progreso');
  borrar.type = 'button';
  borrar.addEventListener('click', borrarProgreso);
  $('curso').append(borrar);
}

function crearCurso() {
  return NIVELES.map((nivel) => {
    const bloque = crear('details', 'mapa-nivel');
    bloque.style.setProperty('--color', nivel.color);
    bloque.open = nivel.numero === (mision.nivel ?? 1);
    const suyas = MISIONES.filter((m) => m.nivel === nivel.numero);
    const resumen = crear('summary');
    resumen.append(crear('span', '', `${nivel.numero}. ${nivel.titulo}`),
      crear('span', 'cuenta', `${suyas.filter((m) => tiene(progreso.completadas, m.id)).length}/${suyas.length}`));
    bloque.append(resumen);
    const fila = (titulo, detalle, hecha, abierta, alPulsar, actual) => {
      const boton = crear('button', hecha ? 'hecha' : '');
      if (actual) boton.setAttribute('aria-current', 'true');
      boton.type = 'button';
      boton.disabled = !abierta;
      boton.append(crear('span', '', titulo), crear('span', '', detalle));
      boton.addEventListener('click', () => { $('mapa').close(); alPulsar(); });
      bloque.append(boton);
    };
    for (const m of suyas) {
      const anterior = MISIONES[MISIONES.indexOf(m) - 1];
      const abierta = !anterior || tiene(progreso.completadas, anterior.id);
      const puntos = progreso.completadas[m.id];
      fila(m.titulo, puntos ? `${puntos} puntos` : abierta ? 'Jugar' : 'Termina la anterior',
        puntos, abierta, () => avanzar({ mision: m }), m === mision);
    }
    const quiz = QUIZZES.find((q) => q.nivel === nivel.numero);
    if (quiz) {
      const aciertos = progreso.quizzes[quiz.id];
      const abierto = nivelCompleto(progreso, nivel.numero);
      fila(quiz.titulo, aciertos !== undefined ? `${aciertos} de ${quiz.preguntas.length} aciertos` : abierto ? 'Jugar' : 'Termina el nivel',
        aciertos !== undefined, abierto, () => abrirQuiz(quiz));
    }
    return bloque;
  });
}

$('abrir-mapa').addEventListener('click', () => $('mapa').showModal());
for (const boton of document.querySelectorAll('[data-cerrar]')) {
  boton.addEventListener('click', () => boton.closest('dialog').close());
}
function borrarProgreso() {
  if (!confirm('¿Borrar tus puntos y empezar desde la primera misión?')) return;
  progreso = progresoNuevo();
  $('mapa').close();
  empezarMision(progreso.actual);
}
$('borrar-progreso').addEventListener('click', borrarProgreso);
