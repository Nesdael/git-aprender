// Las reglas del juego: preparar una misión, saber si está hecha y contar los puntos.

// Dice qué objetivos están hechos. "logrados" es el resultado de la vez anterior:
// sirve para recordar los permanentes, que solo cuentan si los de antes ya están.
function revisarObjetivos(mision, git, logrados = []) {
  const resultado = [];
  mision.objetivos.forEach((objetivo, i) => {
    if (!objetivo.permanente) resultado[i] = objetivo.cumplido(git);
    else resultado[i] = Boolean(logrados[i]) || (resultado.every(Boolean) && objetivo.cumplido(git));
  });
  return resultado;
}

// Deja un repositorio listo para empezar la misión.
function prepararMision(mision, nombre = 'Alex') {
  const git = crearGit();
  git.archivos = { ...mision.archivos };
  if (mision.comandos.length || mision.nivel > 1) {
    git.config.global = { 'user.name': nombre, 'user.email': 'tu@villarama.dev' };
  }
  mision.github?.(git);
  for (const comando of mision.comandos) ejecutarLinea(git, comando);
  mision.despues?.(git);
  git.registro = [];
  git.vistos = [];
  return git;
}

const PUNTOS_MISION = 100;
const COSTE_PISTA = 10;
const calcularPuntos = (pistas) => Math.max(40, PUNTOS_MISION - pistas * COSTE_PISTA);

const PUNTOS_PREGUNTA = 20;

const nivelCompleto = (p, nivel) => MISIONES.filter((m) => m.nivel === nivel).every((m) => tiene(p.completadas, m.id));

// Une el progreso de este navegador con el del servidor, quedándose con lo mejor de cada uno.
function combinarProgreso(uno, otro) {
  const mejores = (a = {}, b = {}) => {
    const juntos = { ...a };
    for (const [clave, valor] of Object.entries(b)) juntos[clave] = Math.max(valor, a[clave] ?? 0);
    return juntos;
  };
  return {
    ...uno,
    completadas: mejores(uno.completadas, otro.completadas),
    quizzes: mejores(uno.quizzes, otro.quizzes),
    errores: Math.max(uno.errores, otro.errores ?? 0),
    fallos: [...uno.fallos, ...(otro.fallos ?? []).filter((f) => !uno.fallos.some((g) => g.comando === f.comando))].slice(0, 20),
    nombre: uno.nombre || otro.nombre || '',
    // Si aquí no se ha jugado, se sigue por donde iba el otro.
    actual: (!Object.keys(uno.completadas).length && otro.actual) || uno.actual,
  };
}
