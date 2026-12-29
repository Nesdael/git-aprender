// Lo que pasa cuando te equivocas: se ve en la terminal, se explica en la guía
// y queda apuntado en «Errores» para repasarlo.

const MAXIMO_FALLOS = 20;
const TEXTO_ESTADO = { listo: 'listo', bien: '✓ correcto', error: '✗ error', atencion: '! atención' };

// Pinta la terminal según el último comando: listo, bien, error o atencion.
function marcarTerminal(estado) {
  const terminal = $('terminal');
  terminal.dataset.estado = estado;
  $('estado').textContent = TEXTO_ESTADO[estado];
  terminal.classList.remove('sacudida');
  if (estado !== 'error') return;
  void terminal.offsetWidth; // reinicia la animación
  terminal.classList.add('sacudida');
}

// Conflictos y rechazos de GitHub son situaciones normales de Git, no equivocaciones.
const esEquivocacion = (respuesta) => respuesta.error && !respuesta.conflicto && !respuesta.rechazado;

function tituloDelFallo(respuesta) {
  if (respuesta.conflicto) return '! Hay un conflicto: Git necesita que decidas tú';
  if (respuesta.rechazado) return '! GitHub rechazó el envío';
  return '✗ Ese comando no funcionó';
}

// En la terminal: lo que dijo Git y, debajo, qué significa.
function imprimirFallo(respuesta) {
  const bloque = crear('div', `fallo ${esEquivocacion(respuesta) ? '' : 'atencion'}`);
  bloque.append(crear('div', 'fallo-titulo', tituloDelFallo(respuesta)));
  for (const linea of respuesta.lineas) {
    const fila = document.createElement('div');
    fila.className = typeof linea === 'string' ? 'error' : linea.clase;
    fila.textContent = (typeof linea === 'string' ? linea : linea.texto) || '\u00a0';
    bloque.append(fila);
  }
  if (respuesta.explicacion) bloque.append(crear('p', '', respuesta.explicacion));
  $('salida').append(bloque);
}

// En la guía: qué escribiste, qué pasó y cómo seguir.
function mostrarError(comando, respuesta) {
  const objetivo = terminada ? null : mision.objetivos[objetivoActual()];
  const escrito = document.createElement('code');
  escrito.textContent = comando;

  const botones = crear('div', 'botones');
  const boton = (texto, alPulsar) => {
    const b = crear('button', '', texto);
    b.type = 'button';
    b.addEventListener('click', alPulsar);
    botones.append(b);
  };
  boton('Corregir el comando', () => {
    $('entrada').value = comando;
    $('entrada').focus();
  });
  if (objetivo && !$('pista').hidden && !$('pista').disabled) boton('Necesito una pista', () => $('pista').click());

  $('error').replaceChildren(
    crear('h3', '', '✗ Ese comando no funcionó'), escrito,
    crear('p', '', motivoDe(respuesta)),
    botones
  );
  $('error').hidden = false;
  $('mision').classList.add('con-error');
  $('error').scrollIntoView({ block: 'nearest' });
}

function quitarError() {
  $('error').hidden = true;
  $('mision').classList.remove('con-error');
}

const motivoDe = ({ explicacion, lineas }) => explicacion ||
  lineas.map((l) => (typeof l === 'string' ? l : l.texto)).find(Boolean) || 'Revisa cómo está escrito.';

function apuntarFallo(comando, respuesta) {
  const fallo = { comando: comando.slice(0, 200), motivo: motivoDe(respuesta).slice(0, 400), mision: mision.id };
  premiar(() => {
    progreso.errores++;
    progreso.fallos = [fallo, ...progreso.fallos.filter((f) => f.comando !== fallo.comando)].slice(0, MAXIMO_FALLOS);
  });
}

// El comando estaba bien escrito, pero no era lo que pedía el paso.
function avisarPendiente(comando) {
  const objetivo = mision.objetivos[objetivoActual()];
  const inicio = comando.split(' ').slice(0, 2).join(' ');
  const partes = objetivo.hacer ? [] : objetivo.solucion.split(' && ');
  if (partes.length > 1 && partes.some((p) => p.startsWith(inicio))) return; // va por buen camino
  imprimirNota(`El comando funcionó, pero este paso sigue pendiente: ${objetivo.texto[0].toLowerCase()}${objetivo.texto.slice(1)}.`, 'pendiente');
  marcarTerminal('atencion');
}

// ---------- Ventana para repasar ----------

function contarErrores() {
  $('errores-cuenta').textContent = progreso.fallos.length;
  $('errores-cuenta').hidden = !progreso.fallos.length;
}

$('abrir-errores').addEventListener('click', () => {
  const { fallos } = progreso;
  $('errores-resumen').textContent = fallos.length
    ? 'Los últimos comandos que no funcionaron y por qué. Equivocarse no quita puntos.'
    : 'Todavía no tienes errores. Cuando un comando no funcione, aparecerá aquí con su explicación.';
  $('errores-lista').replaceChildren(...fallos.map((fallo) => {
    const fila = crear('li');
    const comando = document.createElement('code');
    comando.className = 'comando';
    comando.textContent = fallo.comando;
    const donde = MISIONES.find((m) => m.id === fallo.mision)?.titulo ?? MODO_LIBRE.titulo;
    fila.append(comando, crear('p', '', fallo.motivo), crear('p', 'donde', `En «${donde}»`));
    return fila;
  }));
  $('errores-limpiar').hidden = !fallos.length;
  $('errores').showModal();
});

$('errores-limpiar').addEventListener('click', () => {
  progreso.fallos = [];
  guardarProgreso();
  contarErrores();
  $('errores').close();
});
