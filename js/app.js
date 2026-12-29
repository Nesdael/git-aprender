// Une todo: la terminal, la misión en curso, el editor y el progreso.

const $ = (id) => document.getElementById(id);

// ---------- Progreso guardado ----------

const CLAVE = 'metro-git';
const progresoNuevo = () => ({
  completadas: {},             // misión -> puntos
  quizzes: {},                 // quiz -> aciertos
  errores: 0,
  actual: MISIONES[0].id,
  nombre: '',
});

function cargarProgreso() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    return { ...progresoNuevo(), ...guardado };
  } catch {
    return progresoNuevo(); // sin permiso para guardar o datos dañados
  }
}

function guardarProgreso() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(progreso));
  } catch { /* se puede jugar igual, solo que no se guarda */ }
}

let progreso = cargarProgreso();

// ---------- Estado de la partida ----------

let mision;           // misión en curso
let git;              // su repositorio
let pistas;           // pistas pedidas en cada objetivo
let logrados;         // qué objetivos están hechos: [true, false...]
let terminada;
const historial = []; // comandos escritos, para la flecha ↑
let posicion = 0;

const dibujarRepositorio = crearDibujo($('dibujo'), $('lienzo'), $('nota-dibujo'));
const dibujarZonas = crearZonas($('zonas'), $('cajon'), abrirEditor);
const dibujarGithub = crearVistaGithub($('github'), {
  alCambiar: () => { comprobarMision(); actualizar(); bajarTerminal(); },
  alClonar: (comando) => {
    $('entrada').value = comando;
    $('entrada').focus();
  },
});

// ---------- Texto ----------

// Escribe texto convirtiendo `esto` en código, sin interpretar HTML.
function escribir(elemento, texto) {
  elemento.replaceChildren(...texto.split('`').map((parte, i) => {
    if (i % 2 === 0) return document.createTextNode(parte);
    const codigo = document.createElement('code');
    codigo.textContent = parte;
    return codigo;
  }));
  return elemento;
}

function crear(tipo, clase, texto = '') {
  const elemento = document.createElement(tipo);
  if (clase) elemento.className = clase;
  return escribir(elemento, texto);
}

function imprimir(texto, clase = '') {
  const linea = document.createElement('div');
  linea.className = clase;
  linea.textContent = texto || '\u00a0';
  $('salida').append(linea);
}

function imprimirNota(texto, clase) {
  $('salida').append(crear('p', `nota ${clase}`, texto));
}

const bajarTerminal = () => { $('salida').scrollTop = $('salida').scrollHeight; };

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
  imprimirNota('Escribe tus comandos aquí abajo y pulsa Enter. Con `help` ves los que hay.', 'ayuda');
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

function actualizar(animar = true) {
  dibujarRepositorio(git);
  dibujarZonas(git, animar);
  dibujarGithub(git);
  $('ver-github').hidden = !git.github;
  $('pestanas').classList.toggle('sin-github', !git.github);
  mostrarMision();
  mostrarAvance();
  $('indicador').textContent = textoIndicador();
  guardarLibre();
}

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
  // En las misiones largas solo se ven los pasos cercanos.
  const total = mision.objetivos.length;
  const larga = total > 4 && !terminada;
  const primero = larga ? Math.min(Math.max(0, actual - 1), total - 4) : 0;
  if (larga) $('mision-nivel').textContent += `. Paso ${actual + 1} de ${total}`;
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
  }).slice(primero, larga ? primero + 4 : total));

  const objetivo = mision.objetivos[actual];
  const solucion = objetivo?.hacer ? objetivo.solucion : `Escribe: \`${objetivo?.solucion}\``;
  const ayudas = objetivo ? [objetivo.pista, solucion].slice(0, pistas[actual]) : [];
  $('ver-github').classList.toggle('toca', Boolean(objetivo?.hacer) && !mision.flujos);
  $('pistas').replaceChildren(...ayudas.map((ayuda) => crear('p', 'pista', ayuda)));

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

function comprobarMision() {
  if (terminada || mision.libre) return;
  const antes = logrados.filter(Boolean).length;
  const vera = mision.companero?.(git); // la compañera responde a lo que hiciste
  if (vera) {
    imprimirNota(`Vera: ${vera}`, 'vera');
    if (matchMedia('(max-width: 899px)').matches) anunciar(`Vera: ${vera}`); // allí la terminal puede no verse
  }
  logrados = revisarObjetivos(mision, git, logrados);
  if (logrados.every(Boolean)) return completarMision();

  if (logrados.filter(Boolean).length > antes) {
    const { texto } = mision.objetivos[objetivoActual()];
    imprimirNota(`¡Bien! Ahora: ${texto[0].toLowerCase()}${texto.slice(1)}.`, 'logro');
  }
  const aviso = mision.aviso?.(git, logrados);
  if (aviso) imprimirNota(aviso, 'explicacion');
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
  requestAnimationFrame(() => $('mision').scrollIntoView({
    block: 'nearest', behavior: sinMovimiento.matches ? 'auto' : 'smooth',
  }));
}

function mostrarAvance() {
  const hechas = MISIONES.filter((m) => tiene(progreso.completadas, m.id));
  $('avance-texto').textContent = `${hechas.length} de ${MISIONES.length} misiones`;
  $('barra-relleno').style.width = `${(hechas.length / MISIONES.length) * 100}%`;
  const deMisiones = hechas.reduce((suma, m) => suma + progreso.completadas[m.id], 0);
  const deQuizzes = Object.values(progreso.quizzes).reduce((suma, aciertos) => suma + aciertos * PUNTOS_PREGUNTA, 0);
  $('puntos').textContent = deMisiones + deQuizzes;
}

// Cambia el progreso, lo guarda y anuncia las insignias que se acaban de ganar.
function premiar(cambiarProgreso) {
  const antes = INSIGNIAS.filter((i) => i.ganada(progreso));
  cambiarProgreso();
  guardarProgreso();
  const nuevas = INSIGNIAS.filter((i) => i.ganada(progreso) && !antes.includes(i));
  if (nuevas.length) anunciar(`Nueva insignia: ${nuevas.map((i) => i.titulo).join(', ')}`);
}

let relojAnuncio;
function anunciar(texto) {
  $('anuncio').textContent = texto;
  $('anuncio').classList.add('visible');
  clearTimeout(relojAnuncio);
  relojAnuncio = setTimeout(() => $('anuncio').classList.remove('visible'), 5000);
}

$('pista').addEventListener('click', () => {
  pistas[objetivoActual()]++;
  mostrarMision();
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

// ---------- Terminal ----------

$('formulario').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const linea = $('entrada').value.trim();
  $('entrada').value = '';
  if (!linea) return;

  if (historial[historial.length - 1] !== linea) historial.push(linea);
  posicion = historial.length;
  imprimir(`${$('indicador').textContent} ${linea}`, 'orden');

  const respuesta = ejecutarLinea(git, linea);
  if (respuesta.accion?.tipo === 'limpiar') $('salida').replaceChildren();
  for (const l of respuesta.lineas) {
    if (typeof l === 'string') imprimir(l, respuesta.error ? 'error' : '');
    else imprimir(l.texto, l.clase);
  }
  if (respuesta.explicacion) imprimirNota(respuesta.explicacion, 'explicacion');
  if (respuesta.error && !respuesta.conflicto) premiar(() => { progreso.errores++; });

  comprobarMision();
  actualizar();
  bajarTerminal();
  if (respuesta.accion?.tipo === 'editar') abrirEditor(respuesta.accion.archivo);
});

$('entrada').addEventListener('keydown', (evento) => {
  if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') {
    evento.preventDefault();
    posicion = Math.min(historial.length, Math.max(0, posicion + (evento.key === 'ArrowUp' ? -1 : 1)));
    $('entrada').value = historial[posicion] ?? '';
  } else if (evento.key === 'Tab' && !evento.shiftKey && autocompletar()) {
    evento.preventDefault();
  }
});

// Completa la última palabra con Tab. Devuelve false si no hay nada que completar.
function autocompletar() {
  const partes = $('entrada').value.split(' ');
  const palabra = partes[partes.length - 1];
  if (!palabra) return false;
  let opciones = [...Object.keys(git.archivos), 
    ...(partes[0] === 'git' ? Object.keys({ ...git.ramas, ...git.remotas, ...git.remotos }) : [])];
  if (partes.length === 1) opciones = ['git', ...Object.keys(COMANDOS_CONSOLA)];
  else if (partes.length === 2 && partes[0] === 'git') opciones = Object.keys(COMANDOS_GIT);
  const encontradas = opciones.filter((o) => o.startsWith(palabra));
  if (encontradas.length !== 1) return false;
  partes[partes.length - 1] = `${encontradas[0]} `;
  $('entrada').value = partes.join(' ');
  return true;
}

// Un toque en la terminal lleva a escribir, salvo que se esté seleccionando texto.
$('salida').addEventListener('click', () => {
  if (!String(getSelection())) $('entrada').focus({ preventScroll: true });
});

// Botones para escribir menos en el celular. La barra | marca dónde queda el cursor.
for (const atajo of ['git ', 'status', 'add ', 'commit -m "|"', 'log', 'diff', 'switch ', 'push ', 'pull ', '-u origin ', 'merge ', 'restore ', 'reset ', 'stash', '--', 'HEAD~1', '"|"', '↑']) {
  const boton = crear('button', '', atajo.replace('|', '').trim());
  boton.type = 'button';
  if (atajo === '↑') boton.setAttribute('aria-label', 'Comando anterior');
  boton.addEventListener('click', () => {
    const entrada = $('entrada');
    entrada.focus({ preventScroll: true });
    if (atajo === '↑') {
      posicion = Math.max(0, posicion - 1);
      entrada.value = historial[posicion] ?? '';
      return;
    }
    const inicio = entrada.selectionStart;
    const cursor = atajo.includes('|') ? atajo.indexOf('|') : atajo.length;
    entrada.setRangeText(atajo.replace('|', ''), inicio, entrada.selectionEnd);
    entrada.setSelectionRange(inicio + cursor, inicio + cursor);
  });
  $('atajos').append(boton);
}

// ---------- Editor ----------

let archivoAbierto = '';

function abrirEditor(nombre) {
  archivoAbierto = nombre;
  $('editor-titulo').textContent = nombre;
  $('editor-texto').value = git.archivos[nombre] ?? '';
  $('editor').returnValue = '';
  mostrarConflicto();
  $('editor').showModal();
  $('editor-texto').focus();
}

// Busca el primer conflicto que quede en el texto y ofrece botones para resolverlo.
const CONFLICTO = /^<<<<<<< .*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> (.*)\n?/m;

function mostrarConflicto() {
  const texto = $('editor-texto').value;
  const encontrado = CONFLICTO.exec(texto);
  $('conflicto').hidden = !encontrado;
  if (!encontrado) return;
  const quedan = texto.match(/^<<<<<<< /gm).length;
  $('conflicto-titulo').textContent = quedan > 1 ? `Quedan ${quedan} conflictos. Este es el primero:` : 'Los dos lados cambiaron lo mismo. ¿Qué se queda?';
  $('conflicto-nuestro').textContent = encontrado[1] || '(nada)';
  $('conflicto-suyo').textContent = encontrado[2] || '(nada)';
  $('conflicto-otro').textContent = `Lo que llega (${encontrado[3]})`;
}

for (const boton of document.querySelectorAll('[data-lado]')) {
  boton.addEventListener('click', () => {
    $('editor-texto').value = $('editor-texto').value.replace(CONFLICTO, (_, nuestro, suyo) =>
      ({ nuestro, suyo, ambos: nuestro + suyo })[boton.dataset.lado]);
    mostrarConflicto();
    if ($('conflicto').hidden) $('editor-texto').focus();
  });
}
$('editor-texto').addEventListener('input', mostrarConflicto);

$('editor').addEventListener('close', () => {
  if ($('editor').returnValue !== 'guardar') return;
  let texto = $('editor-texto').value;
  if (texto && !texto.endsWith('\n')) texto += '\n';
  git.archivos[archivoAbierto] = texto;
  const falta = git.fusion?.conflictos.includes(archivoAbierto) && !tieneMarcas(texto);
  imprimirNota(`Guardaste \`${archivoAbierto}\` en tu directorio de trabajo.${falta ? ` Para marcarlo como resuelto: \`git add ${archivoAbierto}\`.` : ''}`, 'ayuda');
  comprobarMision();
  actualizar();
  bajarTerminal();
});

// ---------- Lista de misiones ----------

function mostrarMapa() {
  $('mapa-niveles').replaceChildren(...NIVELES.map((nivel) => {
    const bloque = crear('section', 'mapa-nivel');
    bloque.append(crear('h3', '', `${nivel.numero}. ${nivel.titulo}`));
    const suyas = MISIONES.filter((m) => m.nivel === nivel.numero);
    const fila = (titulo, detalle, hecha, abierta, alPulsar) => {
      const boton = crear('button', hecha ? 'hecha' : '');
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
        puntos, abierta, () => avanzar({ mision: m }));
    }
    const quiz = QUIZZES.find((q) => q.nivel === nivel.numero);
    if (quiz) {
      const aciertos = progreso.quizzes[quiz.id];
      const abierto = nivelCompleto(progreso, nivel.numero);
      fila(quiz.titulo, aciertos !== undefined ? `${aciertos} de ${quiz.preguntas.length} aciertos` : abierto ? 'Jugar' : 'Termina el nivel',
        aciertos !== undefined, abierto, () => abrirQuiz(quiz));
    }
    return bloque;
  }));
}

$('abrir-mapa').addEventListener('click', () => { mostrarMapa(); $('mapa').showModal(); });
for (const boton of document.querySelectorAll('[data-cerrar]')) {
  boton.addEventListener('click', () => boton.closest('dialog').close());
}
$('borrar-progreso').addEventListener('click', () => {
  if (!confirm('¿Borrar tus puntos y empezar desde la primera misión?')) return;
  progreso = progresoNuevo();
  $('mapa').close();
  empezarMision(progreso.actual);
});

// ---------- Quiz ----------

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

// ---------- Insignias ----------

$('abrir-insignias').addEventListener('click', () => {
  $('insignias-lista').replaceChildren(...INSIGNIAS.map((insignia) => {
    const ganada = insignia.ganada(progreso);
    const fila = crear('li', ganada ? 'ganada' : '');
    const sello = crear('div', 'sello');
    sello.append(crear('span', '', insignia.sello));
    const texto = crear('div');
    texto.append(crear('strong', '', insignia.titulo), crear('p', '', insignia.texto), crear('p', 'estado', ganada ? 'Conseguida' : 'Pendiente'));
    fila.append(sello, texto);
    return fila;
  }));
  $('insignias').showModal();
});

// ---------- Chuleta ----------

// Quita mayúsculas y tildes para que «area» encuentre «Área».
const simplificar = (texto) => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function mostrarChuleta() {
  const palabras = simplificar($('buscar').value).split(/\s+/).filter(Boolean);
  const bloques = [];
  for (const { grupo, comandos } of CHULETA) {
    const visibles = comandos.filter(({ comando, explica }) => {
      const texto = simplificar(`${grupo} ${comando} ${explica}`);
      return palabras.every((p) => texto.includes(p));
    });
    if (!visibles.length) continue;
    const bloque = crear('section');
    bloque.append(crear('h3', '', grupo));
    for (const { comando, explica } of visibles) {
      const boton = crear('button', 'receta');
      boton.type = 'button';
      boton.append(crear('code', '', comando), crear('span', '', explica));
      boton.addEventListener('click', () => usarComando(comando));
      bloque.append(boton);
    }
    bloques.push(bloque);
  }
  if (!bloques.length) bloques.push(crear('p', '', 'No hay nada con esas palabras. Prueba con otra, como «commit» o «historial».'));
  $('chuleta-lista').replaceChildren(...bloques);
}

// Lleva el comando a la terminal y deja seleccionado lo primero que hay que cambiar.
function usarComando(comando) {
  $('chuleta').close();
  const hueco = /<[^>]+>/.exec(comando);
  $('entrada').value = comando;
  $('entrada').focus();
  if (hueco) $('entrada').setSelectionRange(hueco.index, hueco.index + hueco[0].length);
}

$('buscar').addEventListener('input', mostrarChuleta);
$('abrir-chuleta').addEventListener('click', () => {
  $('buscar').value = '';
  mostrarChuleta();
  $('chuleta').showModal();
});

// ---------- Comparación de flujos ----------

function abrirFlujos() {
  $('flujos-lista').replaceChildren(...FLUJOS.map((flujo) => {
    const bloque = crear('section');
    bloque.append(crear('h3', '', flujo.nombre), crear('p', '', flujo.como),
      crear('p', 'conviene', `Conviene si ${flujo.conviene}`), crear('p', 'no-conviene', `No conviene si ${flujo.evita}`));
    return bloque;
  }));
  $('flujos').showModal();
}
$('abrir-flujos').addEventListener('click', () => {
  abrirFlujos();
  if (!usado(git, 'ver-flujos')) git.registro.push('ver-flujos');
  comprobarMision();
  actualizar();
  bajarTerminal();
});
$('chuleta-flujos').addEventListener('click', () => { $('chuleta').close(); abrirFlujos(); });

// ---------- Pestañas: dibujo, zonas y GitHub ----------

function mostrarVista(vista) {
  $('taller').dataset.vista = vista;
  for (const b of document.querySelectorAll('[data-ver]')) b.setAttribute('aria-pressed', b.dataset.ver === vista);
}
for (const boton of document.querySelectorAll('[data-ver]')) {
  boton.addEventListener('click', () => mostrarVista(boton.dataset.ver));
}

// ---------- Empezar ----------

empezarMision(progreso.actual);
if (matchMedia('(min-width: 900px)').matches) $('entrada').focus({ preventScroll: true });
