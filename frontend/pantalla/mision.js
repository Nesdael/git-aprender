// La misión en curso: empezarla, comprobarla y mostrar la guía.

let mision;           // misión en curso
let git;              // su repositorio
let pistas;           // pistas pedidas en cada objetivo
let logrados;         // qué objetivos están hechos: [true, false...]
let terminada;
const historial = []; // comandos escritos, para la flecha ↑
let posicion = 0;

// ---------- Misión ----------

function empezarMision(id) {
  mision = MISIONES.find((m) => m.id === id) ?? MISIONES[0];
  if (id === MODO_LIBRE.id) mision = MODO_LIBRE;
  git = (mision.libre && cargarLibre()) || prepararMision(mision, progreso.nombre || undefined);
  if (mision.libre) {
    prepararFirma();
    if (!git.github) mision.github(git); // se guardó con una versión anterior del juego
  }
  mostrarVista('dibujo');
  pistas = mision.objetivos.map(() => 0);
  logrados = revisarObjetivos(mision, git);
  terminada = false;
  progreso.actual = mision.id;
  guardarProgreso();

  $('salida').replaceChildren();
  quitarError();
  marcarTerminal('listo');
  imprimirNota('Escribe tus comandos aquí abajo y pulsa Enter. Con `help` ves los que hay.', 'ayuda');
  mostrarCurso();
  actualizar(false);
}

// ---------- Modo libre ----------

const CLAVE_LIBRE = 'metro-git-libre';

function cargarLibre() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_LIBRE));
    return guardado && { ...crearGit(), ...guardado };
  } catch {
    return null;
  }
}

function guardarLibre() {
  if (!mision.libre) return;
  try {
    localStorage.setItem(CLAVE_LIBRE, JSON.stringify(git));
  } catch { /* se puede jugar igual, solo que no se guarda */ }
}

// En el modo libre no hace falta repetir git config.
function prepararFirma() {
  git.config.global['user.name'] ??= progreso.nombre || 'Alex';
  git.config.global['user.email'] ??= 'tu@villarama.dev';
}

$('abrir-libre').addEventListener('click', () => {
  empezarMision(MODO_LIBRE.id);
  $('mision-titulo').focus();
});

$('ejemplo').addEventListener('click', () => {
  git = prepararMision(EJEMPLO_LIBRE, progreso.nombre || undefined);
  guardarLibre();
  actualizar(false);
  $('entrada').focus({ preventScroll: true });
});

// "metro (main) $", o "metro (main|MERGE) $" si hay algo a medias
function textoIndicador() {
  if (!git.iniciado) return 'metro $';
  const lugar = git.HEAD.rama ?? git.HEAD.commit.slice(0, 7);
  return `metro (${lugar}${git.fusion ? `|${git.fusion.tipo.toUpperCase()}` : ''}) $`;
}

const objetivoActual = () => logrados.indexOf(false);

function mostrarMision() {
  const nivel = NIVELES.find((n) => n.numero === mision.nivel);
  $('mision-nivel').textContent = nivel ? `Nivel ${nivel.numero}: ${nivel.titulo}` : 'Sin puntos ni prisas';
  $('abrir-flujos').hidden = !mision.flujos;
  $('ideas').hidden = $('ejemplo').hidden = !mision.libre;
  $('ideas').replaceChildren(...(mision.ideas ?? []).map((idea) => crear('li', '', idea)));
  $('reiniciar').textContent = mision.libre ? 'Empezar vacío' : 'Reiniciar misión';
  $('mision-titulo').textContent = mision.titulo;
  escribir($('mision-historia'), mision.historia);

  const actual = terminada ? -1 : objetivoActual();
  $('paso').hidden = mision.libre;
  $('paso').textContent = terminada ? '¡Hecho!' : `Paso ${actual + 1} de ${mision.objetivos.length}`;
  $('objetivos').replaceChildren(...mision.objetivos.map((objetivo, i) => {
    const hecho = terminada || logrados[i];
    const fila = crear('li', hecho ? 'hecho' : i === actual ? 'actual' : '');
    fila.append(crear('strong', '', objetivo.texto));
    if (hecho) fila.append(crear('span', 'solo-lector', ' (hecho)'));
    if (i === actual) {
      fila.setAttribute('aria-current', 'step');
      fila.append(crear('p', 'idea', objetivo.idea));
    }
    return fila;
  }));

  const objetivo = mision.objetivos[actual];
  const solucion = objetivo?.hacer ? objetivo.solucion : `Escribe: \`${objetivo?.solucion}\``;
  const ayudas = objetivo ? [objetivo.pista, solucion].slice(0, pistas[actual]) : [];
  $('ver-github').classList.toggle('toca', Boolean(objetivo?.hacer) && !mision.flujos);
  $('pistas').replaceChildren(...ayudas.map((ayuda) => crear('p', 'pista', ayuda)));
  if (ayudas.length === 2 && !objetivo.hacer) {
    const poner = crear('button', 'poner', 'Ponerlo en la terminal');
    poner.type = 'button';
    poner.addEventListener('click', () => escribirEnTerminal(objetivo.solucion));
    $('pistas').append(poner);
  }

  const aviso = terminada ? '' : mision.aviso?.(git, logrados) ?? '';
  $('aviso').hidden = !aviso;
  escribir($('aviso'), aviso);

  $('mision').classList.toggle('completa', terminada);
  $('final').hidden = !terminada;
  $('pista').hidden = terminada || mision.libre;
  $('pista').disabled = actual === -1 || pistas[actual] >= 2;
  $('pista').textContent = pistas[actual] === 1 ? 'Ver la solución' : 'Pedir pista';

  const siguiente = pasoSiguiente();
  $('siguiente').hidden = !terminada || !siguiente;
  $('siguiente').textContent = siguiente?.quiz ? 'Hacer el quiz del nivel' : 'Siguiente misión';
}

// Después de la última misión de un nivel viene su quiz; si no, la próxima misión.
function pasoSiguiente() {
  const siguiente = MISIONES[MISIONES.indexOf(mision) + 1];
  const quiz = QUIZZES.find((q) => q.nivel === mision.nivel);
  if (quiz && siguiente?.nivel !== mision.nivel) return { quiz };
  return siguiente ? { mision: siguiente } : null;
}

// Mira si el último cambio completó algo. Devuelve el aviso, si te desviaste.
function comprobarMision() {
  if (terminada || mision.libre) return '';
  const antes = logrados.filter(Boolean).length;
  const vera = mision.companero?.(git); // la compañera responde a lo que hiciste
  if (vera) {
    imprimirNota(`Vera: ${vera}`, 'vera');
    if (matchMedia('(max-width: 899px)').matches) anunciar(`Vera: ${vera}`); // allí la terminal puede no verse
  }
  logrados = revisarObjetivos(mision, git, logrados);
  if (logrados.every(Boolean)) {
    completarMision();
    return '';
  }

  if (logrados.filter(Boolean).length > antes) {
    const { texto } = mision.objetivos[objetivoActual()];
    imprimirNota(`¡Bien! Ahora: ${texto[0].toLowerCase()}${texto.slice(1)}.`, 'logro');
  }
  const aviso = mision.aviso?.(git, logrados) ?? '';
  if (aviso) imprimirNota(aviso, 'explicacion');
  return aviso;
}

function completarMision() {
  terminada = true;
  const pedidas = pistas.reduce((a, b) => a + b, 0);
  const puntos = calcularPuntos(pedidas);
  premiar(() => {
    progreso.completadas[mision.id] = Math.max(puntos, progreso.completadas[mision.id] ?? 0);
    progreso.nombre = leerConfig(git, 'user.name') ?? progreso.nombre;
  });

  const detalle = pedidas ? ` (con ${pedidas} ${pedidas === 1 ? 'pista' : 'pistas'})` : ', sin pistas';
  $('final').replaceChildren(
    crear('p', 'final-puntos', `Misión completada: ${puntos} puntos${detalle}`),
    crear('p', '', mision.final)
  );
  imprimirNota(`¡Misión completada! +${puntos} puntos.`, 'logro');
  mostrarCurso();
  celebrar();
  requestAnimationFrame(() => $('final').scrollIntoView({
    block: 'nearest', behavior: sinMovimiento.matches ? 'auto' : 'smooth',
  }));
}

// Unos papelitos de colores que caen sobre la escena.
function celebrar() {
  if (sinMovimiento.matches) return;
  const zona = $('taller').querySelector('.escenario').getBoundingClientRect();
  for (let i = 0; i < 26; i++) {
    const papel = crear('div', 'confeti');
    papel.style.background = NIVELES[i % NIVELES.length].color;
    papel.style.left = `${zona.left + Math.random() * zona.width}px`;
    papel.style.top = `${Math.max(0, zona.top)}px`;
    document.body.append(papel);
    papel.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${Math.random() * 80 - 40}px, ${zona.height * (0.5 + Math.random() / 2)}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], { duration: 1500 + Math.random() * 900, easing: 'ease-out' }).onfinish = () => papel.remove();
  }
}

$('pista').addEventListener('click', () => {
  pistas[objetivoActual()]++;
  mostrarMision();
  $('pistas').lastElementChild.scrollIntoView({ block: 'nearest' });
});

$('reiniciar').addEventListener('click', () => {
  if (mision.libre) {
    if (!confirm('¿Borrar el repositorio del modo libre y empezar de cero?')) return;
    localStorage.removeItem(CLAVE_LIBRE);
  }
  empezarMision(mision.id);
  $('entrada').focus({ preventScroll: true });
});

function avanzar(paso) {
  if (paso.quiz) return abrirQuiz(paso.quiz);
  empezarMision(paso.mision.id);
  $('mision-titulo').focus();
}
$('siguiente').addEventListener('click', () => avanzar(pasoSiguiente()));
